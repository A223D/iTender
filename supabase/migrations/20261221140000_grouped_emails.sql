-- Grouped email notifications.
--
-- Chat messages: 15 minutes after a message arrives, and only if it is still
-- unread, the recipient gets ONE email for that chat. Nothing more is sent
-- about the chat until they open it (match_reads) and a new message arrives.
--
-- Applications: 15 minutes after a creator applies, the business gets one email
-- listing every new applicant, then at most one per day. Creators who have
-- already been accepted are left out.
--
-- A job every 5 minutes calls /api/cron/email-notices, which asks the two
-- due_* functions what to send and records it in email_notices.
--
-- Before running: store the website's SUPABASE_WEBHOOK_SECRET once, with
--   select vault.create_secret('<the secret>', 'scout_webhook_secret');
-- Safe to re-run.

create table if not exists public.email_notices (
  user_id uuid not null references public.users(id) on delete cascade,
  kind text not null check (kind in ('messages', 'applications')),
  ref_id uuid not null,               -- match id, or the business's user id
  covered_until timestamptz not null, -- everything up to here has been emailed
  sent_at timestamptz,
  primary key (user_id, kind, ref_id)
);
alter table public.email_notices enable row level security; -- no policies: server only
revoke all on table public.email_notices from anon, authenticated;
grant all on table public.email_notices to service_role;

-- Everything that already exists was handled by the old instant emails.
insert into public.email_notices (user_id, kind, ref_id, covered_until)
select p.user_id, 'messages', m.id, now()
from public.matches m
cross join lateral (values (m.creator_id), (m.business_id)) as p(user_id)
on conflict do nothing;

insert into public.email_notices (user_id, kind, ref_id, covered_until)
select distinct c.business_id, 'applications', c.business_id, now()
from public.campaigns c
on conflict do nothing;

-- Applying after having passed updates the old row: date it as a new application.
create or replace function public.date_new_application()
returns trigger
language plpgsql
as $$
begin
  if new.direction = 'right' and old.direction is distinct from 'right' then
    new.created_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists swipes_date_new_application on public.swipes;
create trigger swipes_date_new_application
  before update of direction on public.swipes
  for each row execute function public.date_new_application();

create or replace function public.due_message_emails(p_wait interval default '15 minutes')
returns table (
  match_id uuid, recipient_id uuid, recipient_email text, recipient_role text,
  sender_name text, sender_email text, sender_brand text,
  unread_count bigint, latest_content text, first_unread_at timestamptz, latest_unread_at timestamptz
)
language sql
stable
set search_path = public
as $$
  with sides as (
    select id, created_at, creator_id as recipient_id, business_id as sender_id, 'creator' as recipient_role from matches
    union all
    select id, created_at, business_id, creator_id, 'business' from matches
  ),
  unread as (
    select s.id, s.recipient_id, s.sender_id, s.recipient_role,
           count(*) as n,
           (array_agg(m.content order by m.created_at desc))[1] as latest_content,
           min(m.created_at) as first_at, max(m.created_at) as latest_at
    from sides s
    left join match_reads r on r.match_id = s.id and r.user_id = s.recipient_id
    -- Before the first visit, only messages after the auto-posted pitch count
    -- (it carries the same timestamp as the match).
    join messages m on m.match_id = s.id and m.sender_id = s.sender_id
                   and m.created_at > coalesce(r.last_read_at, s.created_at)
    group by s.id, s.recipient_id, s.sender_id, s.recipient_role
  )
  select u.id, u.recipient_id, ru.email, u.recipient_role,
         su.name, su.email, bp.brand_name,
         u.n, u.latest_content, u.first_at, u.latest_at
  from unread u
  join users ru on ru.id = u.recipient_id
  join users su on su.id = u.sender_id
  left join business_profiles bp on bp.user_id = u.sender_id and u.recipient_role = 'creator'
  left join email_notices n on n.user_id = u.recipient_id and n.kind = 'messages' and n.ref_id = u.id
  where u.first_at <= now() - p_wait
    and u.first_at > now() - interval '1 day' -- stop retrying a refused email after a day
    and (n.covered_until is null or u.first_at > n.covered_until)
  order by u.first_at;
$$;

create or replace function public.due_application_emails(
  p_wait interval default '15 minutes',
  p_gap interval default '1 day'
)
returns table (business_id uuid, business_email text, applicants jsonb, first_at timestamptz, latest_at timestamptz)
language sql
stable
set search_path = public
as $$
  select c.business_id, bu.email,
         jsonb_agg(jsonb_build_object(
           'name', cu.name, 'email', cu.email, 'campaign_id', c.id, 'campaign_title', c.title
         ) order by s.created_at),
         min(s.created_at), max(s.created_at)
  from swipes s
  join campaigns c on c.id = s.campaign_id
  join users bu on bu.id = c.business_id
  join users cu on cu.id = s.creator_id
  left join email_notices n on n.user_id = c.business_id and n.kind = 'applications' and n.ref_id = c.business_id
  where s.direction = 'right'
    and s.created_at > coalesce(n.covered_until, '-infinity')
    and s.created_at > now() - p_gap - interval '1 day'
    and (n.sent_at is null or n.sent_at <= now() - p_gap)
    and not exists (select 1 from matches m where m.campaign_id = s.campaign_id and m.creator_id = s.creator_id)
  group by c.business_id, bu.email
  having min(s.created_at) <= now() - p_wait
  order by min(s.created_at);
$$;

revoke all on function public.due_message_emails(interval) from public, anon, authenticated;
revoke all on function public.due_application_emails(interval, interval) from public, anon, authenticated;
grant execute on function public.due_message_emails(interval) to service_role;
grant execute on function public.due_application_emails(interval, interval) to service_role;

-- == Schedule ==
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'scout-email-notices',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://www.getscout.now/api/cron/email-notices',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'scout_webhook_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
  $$
);
