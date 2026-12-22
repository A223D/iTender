-- Coupon paywall, enforced by the database.
--
-- Before this, the coupon rule only lived in the browser: any signed-in user
-- could read every coupon code, use up anyone's coupon, or save a live campaign
-- directly. Now:
--   1. Coupon codes can't be read or redeemed by users, only by the server.
--   2. Campaigns can only be created (or set live again) by the server, through
--      publish_campaign(), which checks and uses up a coupon in the same
--      transaction when the website requires one
--      (NEXT_PUBLIC_PUBLISH_REQUIRES_COUPON=true, src/app/api/campaigns/publish).
-- Owners can still edit and close their own campaigns. Safe to re-run.

revoke all on table public.coupons from anon, authenticated;
grant all on table public.coupons to service_role;
revoke all on function public.increment_coupon_uses(text) from public, anon, authenticated;

create or replace function public.campaigns_server_publishes()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    raise exception 'Publish campaigns through Scout.' using errcode = '42501';
  end if;
  if new.status = 'live' and old.status is distinct from 'live' then
    raise exception 'Publish campaigns through Scout.' using errcode = '42501';
  end if;
  if new.coupon_code is distinct from old.coupon_code then
    raise exception 'Coupon codes cannot be changed.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists campaigns_server_publishes on public.campaigns;
create trigger campaigns_server_publishes
  before insert or update on public.campaigns
  for each row execute function public.campaigns_server_publishes();

-- Creates a live campaign for p_business. With p_require_coupon, p_coupon must
-- be a 100% coupon that is unexpired and under its use limit; one use is taken
-- in the same transaction, so a failed insert never spends it.
create or replace function public.publish_campaign(
  p_business uuid,
  p_fields jsonb,
  p_coupon text,
  p_require_coupon boolean
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_code text := nullif(upper(trim(coalesce(p_coupon, ''))), '');
  v_id uuid;
begin
  if p_require_coupon then
    update coupons
       set uses_count = uses_count + 1
     where code = v_code
       and discount = 100
       and (expires_at is null or expires_at > now())
       and (max_uses is null or uses_count < max_uses)
    returning code into v_code;
    if v_code is null then
      raise exception 'coupon_invalid' using errcode = 'P0001';
    end if;
  else
    v_code := null; -- publishing is free: don't spend anyone's coupon
  end if;

  insert into campaigns (
    business_id, title, description, content_types, compensation_type,
    compensation_details, creators_needed, deadline, photo_urls,
    reference_doc_url, reference_doc_name, coupon_code, status
  ) values (
    p_business,
    p_fields->>'title',
    p_fields->>'description',
    array(select jsonb_array_elements_text(coalesce(p_fields->'content_types', '[]'))),
    p_fields->>'compensation_type',
    nullif(p_fields->>'compensation_details', ''),
    greatest(1, coalesce((p_fields->>'creators_needed')::int, 1)),
    (p_fields->>'deadline')::date,
    array(select jsonb_array_elements_text(coalesce(p_fields->'photo_urls', '[]'))),
    nullif(p_fields->>'reference_doc_url', ''),
    nullif(p_fields->>'reference_doc_name', ''),
    v_code,
    'live'
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.publish_campaign(uuid, jsonb, text, boolean) from public, anon, authenticated;
grant execute on function public.publish_campaign(uuid, jsonb, text, boolean) to service_role;
