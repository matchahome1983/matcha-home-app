-- Matcha Home: run this once in Supabase -> SQL Editor.
-- Run the CHECK first, then PART 1 (required), then PART 2 (recommended).

-- CHECK: start_time and end_time should say "timestamp with time zone".
select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'bookings'
  and column_name in ('start_time', 'end_time');

-- PART 1 (required): lets the calendar see WHEN a Pro is booked, and nothing else.
-- No client names, notes, or addresses are returned.
create or replace function public.get_pro_busy_times(
  p_pro_id uuid, p_from timestamptz, p_to timestamptz
)
returns table (start_time timestamptz, end_time timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select b.start_time::timestamptz, b.end_time::timestamptz
  from public.bookings b
  where b.pro_id = p_pro_id
    and b.status in ('pending', 'confirmed')
    and b.end_time > p_from
    and b.start_time < p_to;
$$;

revoke all on function public.get_pro_busy_times(uuid, timestamptz, timestamptz) from public;
grant execute on function public.get_pro_busy_times(uuid, timestamptz, timestamptz) to authenticated;

-- PART 2 (recommended): the database itself refuses double bookings, even if two
-- families tap the same time at the same moment.
-- If this errors with "could not create exclusion constraint", some existing
-- bookings already overlap. Send me the error and I'll give you a cleanup query.
create extension if not exists btree_gist;

alter table public.bookings
  add constraint bookings_no_overlap
  exclude using gist (pro_id with =, tstzrange(start_time, end_time) with &&)
  where (status in ('pending', 'confirmed'));
