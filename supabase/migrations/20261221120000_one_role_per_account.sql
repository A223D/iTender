-- One role per account (creator OR business), enforced in the database.
--
-- 1. Once users.role is 'creator' or 'business' it cannot change. ('pending',
--    left behind by the retired mobile app mid sign-up, may still be set.)
--    To switch roles a person deletes their account (delete_user_data) and
--    signs up again. The service role (admin tools) is exempt.
-- 2. A creator_profiles row can only be created for a creator, and a
--    business_profiles row only for a business.
--
-- Existing rows are not modified. Safe to re-run.

create or replace function public.prevent_role_change()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role
     and old.role in ('creator', 'business')
     and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Account role cannot be changed. Delete the account to switch roles.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists users_role_locked on public.users;
create trigger users_role_locked
  before update of role on public.users
  for each row execute function public.prevent_role_change();

create or replace function public.profile_matches_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  expected text := tg_argv[0];
begin
  if not exists (select 1 from public.users u where u.id = new.user_id and u.role = expected) then
    raise exception 'Only % accounts can have a % profile.', expected, expected
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists creator_profiles_role_check on public.creator_profiles;
create trigger creator_profiles_role_check
  before insert on public.creator_profiles
  for each row execute function public.profile_matches_role('creator');

drop trigger if exists business_profiles_role_check on public.business_profiles;
create trigger business_profiles_role_check
  before insert on public.business_profiles
  for each row execute function public.profile_matches_role('business');
