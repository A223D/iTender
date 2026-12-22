/** Runs the paywall migration on an in-memory Postgres. */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const migration = readFileSync("supabase/migrations/20261221150000_coupon_paywall.sql", "utf8");
const BIZ = "00000000-0000-4000-8000-000000000001";
const FIELDS = { title: "Spring", description: "d", content_types: ["Post"], compensation_type: "paid", deadline: "2027-06-01", creators_needed: 2 };

let db: PGlite;
const as = (role: "service_role" | "authenticated") => db.exec(`select set_config('request.jwt.claim.role', '${role}', false)`);
const publish = (coupon: string | null, required = true) =>
  db.query<{ id: string }>("select publish_campaign($1, $2, $3, $4) as id", [BIZ, JSON.stringify(FIELDS), coupon, required]);
const uses = async (code: string) => (await db.query<{ n: number }>("select uses_count as n from coupons where code = $1", [code])).rows[0].n;
const campaigns = async () => (await db.query<Record<string, unknown>>("select title, status, coupon_code, creators_needed, content_types from campaigns")).rows;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create function auth.role() returns text language sql as $$ select current_setting('request.jwt.claim.role', true) $$;
    create table coupons (code text primary key, discount int not null, max_uses int, uses_count int not null default 0, expires_at timestamptz);
    create function increment_coupon_uses(p_code text) returns void language sql as $$ update coupons set uses_count = uses_count + 1 where code = p_code $$;
    create table campaigns (
      id uuid primary key default gen_random_uuid(), business_id uuid not null, title text not null, description text not null,
      content_types text[] not null, compensation_type text not null, compensation_details text, creators_needed int,
      deadline date not null, photo_urls text[], reference_doc_url text, reference_doc_name text, coupon_code text,
      status text default 'live'
    );
  `);
  await db.exec(migration);
  await db.exec(migration); // safe to re-run
}, 60_000);

beforeEach(async () => {
  await as("service_role");
  await db.exec(`truncate coupons, campaigns;
    insert into coupons values ('LAUNCH100', 100, 2, 0, null), ('HALF', 50, null, 0, null), ('OLD', 100, null, 0, now() - interval '1 day')`);
});

describe("publish_campaign", () => {
  it("publishes with a valid 100% coupon and spends one use", async () => {
    await publish(" launch100 ");
    expect(await campaigns()).toEqual([{ title: "Spring", status: "live", coupon_code: "LAUNCH100", creators_needed: 2, content_types: ["Post"] }]);
    expect(await uses("LAUNCH100")).toBe(1);
  });

  it.each([["no code", null], ["unknown", "NOPE"], ["partial discount", "HALF"], ["expired", "OLD"]])("refuses %s", async (_, code) => {
    await expect(publish(code)).rejects.toThrow(/coupon_invalid/);
    expect(await campaigns()).toEqual([]);
  });

  it("stops at the coupon's use limit", async () => {
    await publish("LAUNCH100");
    await publish("LAUNCH100");
    await expect(publish("LAUNCH100")).rejects.toThrow(/coupon_invalid/);
    expect(await uses("LAUNCH100")).toBe(2);
  });

  it("doesn't spend the coupon when the campaign can't be saved", async () => {
    await expect(db.query("select publish_campaign($1, $2, 'LAUNCH100', true)", [BIZ, JSON.stringify({ ...FIELDS, title: null })])).rejects.toThrow();
    expect(await uses("LAUNCH100")).toBe(0);
  });

  it("publishes for free when no coupon is required, without spending one", async () => {
    await publish("LAUNCH100", false);
    expect((await campaigns())[0]).toMatchObject({ status: "live", coupon_code: null });
    expect(await uses("LAUNCH100")).toBe(0);
  });
});

describe("what signed-in users can do directly", () => {
  it("can't create a campaign", async () => {
    await as("authenticated");
    await expect(db.query("insert into campaigns (business_id, title, description, content_types, compensation_type, deadline) values ($1, 'x', 'd', '{}', 'paid', '2027-01-01')", [BIZ])).rejects.toThrow(/Publish campaigns through Scout/);
  });

  it("can edit and close their campaign, but not reopen it or change its coupon", async () => {
    await publish("LAUNCH100");
    await as("authenticated");
    await db.exec("update campaigns set title = 'Spring menu'");
    await db.exec("update campaigns set status = 'closed'");
    await expect(db.exec("update campaigns set status = 'live'")).rejects.toThrow(/Publish campaigns through Scout/);
    await expect(db.exec("update campaigns set coupon_code = 'X'")).rejects.toThrow(/cannot be changed/);
    expect((await campaigns())[0]).toMatchObject({ title: "Spring menu", status: "closed" });
  });

  it("can't read coupons or call the coupon functions", async () => {
    const grants = await db.query<{ ok: boolean }>(`select
      has_table_privilege('authenticated', 'coupons', 'select') or has_table_privilege('anon', 'coupons', 'select')
      or has_function_privilege('authenticated', 'increment_coupon_uses(text)', 'execute')
      or has_function_privilege('authenticated', 'publish_campaign(uuid, jsonb, text, boolean)', 'execute') as ok`);
    expect(grants.rows[0].ok).toBe(false);
  });
});
