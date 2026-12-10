-- MATCHA 3.0 DATABASE UPDATE. Paste into Supabase -> SQL Editor -> Run. Safe to re-run.

-- 0. IMPORTANT: if you ran PART 2 of the earlier scheduling.sql, remove it. Your booking form does not
--    save an end time yet, so that rule would block bookings. (Harmless if it was never added.)
alter table public.bookings drop constraint if exists bookings_no_overlap;

-- 1. Columns (the ones your app already has are skipped)
alter table public.profiles
  add column if not exists deactivated boolean default false,
  add column if not exists referral_code text,
  add column if not exists referred_by uuid,
  add column if not exists paused_at timestamptz,
  add column if not exists resume_on date,
  add column if not exists referral_rewarded_at timestamptz;

-- 2. Every member gets a referral code (existing members now, new members automatically)
create or replace function public.gen_referral_code() returns text language sql volatile as $$
  select upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)); $$;
update public.profiles set referral_code = public.gen_referral_code() where referral_code is null;

create or replace function public.set_referral_code() returns trigger language plpgsql as $$
begin
  if new.referral_code is null then new.referral_code := public.gen_referral_code(); end if;
  return new;
end $$;
drop trigger if exists trg_set_referral_code on public.profiles;
create trigger trg_set_referral_code before insert on public.profiles
  for each row execute function public.set_referral_code();

-- 3. Referral reward: when a referred family or Pro finishes their first booking, the person who
--    referred them gets +30 days of Plus (added to trial_ends_at, the field your Pro page already checks).
--    Assumes finished bookings use status 'completed'. Change it below if yours is different.
create or replace function public.reward_referral() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if new.status = 'completed' and old.status is distinct from 'completed' then
    for r in select id, referred_by from profiles
             where id in (new.client_id, new.pro_id) and referred_by is not null and referral_rewarded_at is null loop
      update profiles set referral_rewarded_at = now() where id = r.id;
      update profiles set trial_ends_at = greatest(coalesce(trial_ends_at, now()), now()) + interval '30 days'
        where id = r.referred_by;
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists trg_reward_referral on public.bookings;
create trigger trg_reward_referral after update on public.bookings
  for each row execute function public.reward_referral();

-- 4. Pause account (blocked while there are upcoming bookings, so nobody is stranded)
create or replace function public.set_pause(p_paused boolean, p_resume_on date default null) returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return 'auth'; end if;
  if p_paused and exists (
    select 1 from bookings
    where (pro_id = auth.uid() or client_id = auth.uid())
      and status in ('pending', 'confirmed')
      and coalesce(end_time, start_time + interval '2 hours') > now()
  ) then return 'has_bookings'; end if;
  update profiles set paused_at = case when p_paused then now() else null end,
                      resume_on = case when p_paused then p_resume_on else null end
  where id = auth.uid();
  return 'ok';
end $$;
revoke all on function public.set_pause(boolean, date) from public;
grant execute on function public.set_pause(boolean, date) to authenticated;

-- 5. Booked times only (no names or notes), for the calendar, search and Circle.
--    Bookings without an end time are treated as 2 hours.
create or replace function public.get_pro_busy_times(p_pro_id uuid, p_from timestamptz, p_to timestamptz)
returns table (start_time timestamptz, end_time timestamptz)
language sql stable security definer set search_path = public as $$
  select b.start_time::timestamptz, coalesce(b.end_time::timestamptz, b.start_time::timestamptz + interval '2 hours')
  from bookings b
  where b.pro_id = p_pro_id and b.status in ('pending', 'confirmed')
    and coalesce(b.end_time::timestamptz, b.start_time::timestamptz + interval '2 hours') > p_from
    and b.start_time < p_to;
$$;
revoke all on function public.get_pro_busy_times(uuid, timestamptz, timestamptz) from public;
grant execute on function public.get_pro_busy_times(uuid, timestamptz, timestamptz) to authenticated;

create or replace function public.get_busy_times_for_pros(p_pro_ids uuid[], p_from timestamptz, p_to timestamptz)
returns table (pro_id uuid, start_time timestamptz, end_time timestamptz)
language sql stable security definer set search_path = public as $$
  select b.pro_id, b.start_time::timestamptz, coalesce(b.end_time::timestamptz, b.start_time::timestamptz + interval '2 hours')
  from bookings b
  where b.pro_id = any(p_pro_ids) and b.status in ('pending', 'confirmed')
    and coalesce(b.end_time::timestamptz, b.start_time::timestamptz + interval '2 hours') > p_from
    and b.start_time < p_to;
$$;
revoke all on function public.get_busy_times_for_pros(uuid[], timestamptz, timestamptz) from public;
grant execute on function public.get_busy_times_for_pros(uuid[], timestamptz, timestamptz) to authenticated;
