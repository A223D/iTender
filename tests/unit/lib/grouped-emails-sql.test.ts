/** Runs the real migration on an in-memory Postgres, to test when emails are due. */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const file = readFileSync("supabase/migrations/20261221140000_grouped_emails.sql", "utf8");
const migration = file.split("-- == Schedule ==")[0]; // pg_cron and pg_net only exist on Supabase

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [CREATOR, CREATOR2, BIZ, MATCH, CAMPAIGN, CAMPAIGN2] = [1, 2, 3, 4, 5, 6].map(id);

let db: PGlite;
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const HOUR = 60;
const DAY = 24 * HOUR;

const say = (from: string, minutes: number, content = "hi") =>
  db.query("insert into messages (match_id, sender_id, content, created_at) values ($1, $2, $3, $4)", [MATCH, from, content, ago(minutes)]);
const read = (user: string, minutes: number) =>
  db.query("insert into match_reads values ($1, $2, $3) on conflict (match_id, user_id) do update set last_read_at = excluded.last_read_at", [MATCH, user, ago(minutes)]);
const apply = (creator: string, minutes: number, campaign = CAMPAIGN, direction = "right") =>
  db.query("insert into swipes (creator_id, campaign_id, direction, created_at) values ($1, $2, $3, $4)", [creator, campaign, direction, ago(minutes)]);
const emailed = (user: string, kind: string, ref: string, covered: number, sent = covered) =>
  db.query("insert into email_notices values ($1, $2, $3, $4, $5)", [user, kind, ref, ago(covered), ago(sent)]);
const dueMessages = async () => (await db.query<Record<string, unknown>>("select * from due_message_emails()")).rows;
const dueApplications = async () => (await db.query<Record<string, unknown>>("select * from due_application_emails()")).rows;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create table users (id uuid primary key, name text, email text);
    create table business_profiles (user_id uuid primary key, brand_name text);
    create table campaigns (id uuid primary key, business_id uuid, title text);
    create table matches (id uuid primary key, campaign_id uuid, creator_id uuid, business_id uuid, created_at timestamptz);
    create table messages (id uuid primary key default gen_random_uuid(), match_id uuid, sender_id uuid, content text, created_at timestamptz);
    create table match_reads (match_id uuid, user_id uuid, last_read_at timestamptz, primary key (match_id, user_id));
    create table swipes (id uuid primary key default gen_random_uuid(), creator_id uuid, campaign_id uuid, direction text, created_at timestamptz);
  `);
  await db.exec(migration);
  await db.exec(migration); // safe to re-run
}, 60_000);

beforeEach(async () => {
  await db.exec("truncate users, business_profiles, campaigns, matches, messages, match_reads, swipes, email_notices cascade");
  await db.query("insert into users values ($1, 'Maya', 'maya@x.co'), ($2, 'Sam', 'sam@x.co'), ($3, 'Owner', 'owner@x.co')", [CREATOR, CREATOR2, BIZ]);
  await db.query("insert into business_profiles values ($1, 'Bloom Cafe')", [BIZ]);
  await db.query("insert into campaigns values ($1, $3, 'Spring'), ($2, $3, 'Summer')", [CAMPAIGN, CAMPAIGN2, BIZ]);
});

describe("due_message_emails", () => {
  beforeEach(() => db.query("insert into matches values ($1, $2, $3, $4, $5)", [MATCH, CAMPAIGN, CREATOR, BIZ, ago(5 * HOUR)]));

  it("waits 15 minutes", async () => {
    await say(BIZ, 14);
    expect(await dueMessages()).toEqual([]);
    await say(BIZ, 16);
    expect(await dueMessages()).toHaveLength(1);
  });

  it("sends one email for a burst, with the count and the latest message", async () => {
    await say(BIZ, 20, "first");
    await say(BIZ, 10, "second");
    await say(BIZ, 1, "third");
    expect(await dueMessages()).toMatchObject([
      { match_id: MATCH, recipient_id: CREATOR, recipient_email: "maya@x.co", recipient_role: "creator", sender_brand: "Bloom Cafe", unread_count: 3, latest_content: "third" },
    ]);
  });

  it("sends nothing once the message has been read", async () => {
    await say(BIZ, 20);
    await read(CREATOR, 20);
    await read(CREATOR, 5);
    expect(await dueMessages()).toEqual([]);
  });

  it("treats reading up to exactly the newest message as read", async () => {
    await db.query("insert into messages (match_id, sender_id, content, created_at) values ($1, $2, 'hi', now() - interval '20 minutes')", [MATCH, BIZ]);
    await db.query("insert into match_reads select match_id, $1, max(created_at) from messages group by match_id", [CREATOR]);
    expect(await dueMessages()).toEqual([]);
  });

  it("stays silent after an email until the chat is opened, then can email again", async () => {
    await say(BIZ, 60);
    await emailed(CREATOR, "messages", MATCH, 60, 45);
    await say(BIZ, 30);
    expect(await dueMessages()).toEqual([]);
    await read(CREATOR, 25);
    expect(await dueMessages()).toEqual([]);
    await say(BIZ, 20);
    expect(await dueMessages()).toMatchObject([{ recipient_id: CREATOR, unread_count: 1 }]);
  });

  it("does not email about the pitch posted automatically on acceptance", async () => {
    await db.query("insert into messages (match_id, sender_id, content, created_at) select id, creator_id, 'pitch', created_at from matches");
    expect(await dueMessages()).toEqual([]);
    await say(CREATOR, 20, "hello?");
    expect(await dueMessages()).toMatchObject([{ recipient_id: BIZ, recipient_role: "business", sender_name: "Maya", sender_brand: null, unread_count: 1 }]);
  });

  it("gives up after a day, so a refused address isn't retried forever", async () => {
    await say(BIZ, DAY + 5);
    expect(await dueMessages()).toEqual([]);
  });
});

describe("due_application_emails", () => {
  const names = (rows: Record<string, unknown>[]) => rows.map((r) => (r.applicants as { name: string }[]).map((a) => a.name));

  it("waits 15 minutes, then groups applicants across campaigns", async () => {
    await apply(CREATOR, 10);
    expect(await dueApplications()).toEqual([]);
    await apply(CREATOR2, 20, CAMPAIGN2);
    const rows = await dueApplications();
    expect(names(rows)).toEqual([["Sam", "Maya"]]);
    expect(rows[0]).toMatchObject({ business_id: BIZ, business_email: "owner@x.co" });
  });

  it("emails at most once a day, and only about new applicants", async () => {
    await apply(CREATOR, 23 * HOUR + 30);
    await emailed(BIZ, "applications", BIZ, 23 * HOUR + 30, 23 * HOUR);
    await apply(CREATOR2, 60);
    expect(await dueApplications()).toEqual([]);
    await db.query("update email_notices set sent_at = now() - interval '25 hours'");
    expect(names(await dueApplications())).toEqual([["Sam"]]);
  });

  it("ignores passes and creators who were already accepted", async () => {
    await apply(CREATOR, 60, CAMPAIGN, "left");
    await apply(CREATOR2, 60);
    await db.query("insert into matches values ($1, $2, $3, $4, now())", [MATCH, CAMPAIGN, CREATOR2, BIZ]);
    expect(await dueApplications()).toEqual([]);
  });

  it("counts applying after an earlier pass as a new application", async () => {
    await apply(CREATOR, 10 * DAY, CAMPAIGN, "left");
    await db.query("update swipes set direction = 'right'");
    const { rows } = await db.query<{ fresh: boolean }>("select created_at > now() - interval '1 minute' as fresh from swipes");
    expect(rows).toEqual([{ fresh: true }]);
  });
});
