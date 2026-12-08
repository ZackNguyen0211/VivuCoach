create or replace function public.expire_pending_bookings()
returns void
language sql
security definer
set search_path = public
as $$
  update public.bookings
  set status = 'EXPIRED'
  where status = 'PENDING'
    and expired_at is not null
    and expired_at <= now();
$$;

create or replace function public.is_seat_occupied(
  p_trip_id uuid,
  p_seat_code text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.booking_seats bs
    join public.bookings b on b.id = bs.booking_id
    where bs.trip_id = p_trip_id
      and bs.seat_code = p_seat_code
      and (
        b.status in ('PAID','CHECKED_IN','CANCELLED_PENDING_REFUND')
        or (b.status = 'PENDING' and b.expired_at is not null and b.expired_at > now())
      )
  );
$$;

create or replace function public.create_pending_booking(
  p_trip_id uuid,
  p_seat_codes text[],
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_pickup_stop_id uuid default null,
  p_dropoff_stop_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_trip public.trips%rowtype;
  v_seat text;
  v_booking_id uuid;
  v_booking_code text;
  v_total numeric(12,2);
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_seat_codes is null or cardinality(p_seat_codes) = 0 then
    raise exception 'At least one seat is required';
  end if;
  if cardinality(p_seat_codes) > 5 then
    raise exception 'Maximum five seats per booking';
  end if;
  if length(trim(coalesce(p_customer_name, ''))) < 2 then
    raise exception 'Customer name is required';
  end if;
  if length(trim(coalesce(p_customer_phone, ''))) < 8 then
    raise exception 'Valid phone number is required';
  end if;
  if p_customer_email !~ '^[^@]+@[^@]+\.[^@]+$' then
    raise exception 'Valid email is required';
  end if;

  select *
  into v_trip
  from public.trips
  where id = p_trip_id
    and status in ('SCHEDULED', 'BOARDING')
  for update;

  if v_trip.id is null then
    raise exception 'Trip is unavailable';
  end if;

  foreach v_seat in array p_seat_codes loop
    if public.is_seat_occupied(p_trip_id, v_seat) then
      raise exception 'Seat % is no longer available', v_seat;
    end if;
  end loop;

  v_total := v_trip.ticket_price * cardinality(p_seat_codes);
  v_booking_code := 'VVC-' || to_char(now(), 'YYMMDD') || '-' ||
                    upper(substr(md5(random()::text), 1, 6));

  insert into public.bookings (
    booking_code, trip_id, user_id, customer_name, customer_phone,
    customer_email, pickup_stop_id, dropoff_stop_id, total_amount,
    status, expired_at
  )
  values (
    v_booking_code, p_trip_id, v_user_id, trim(p_customer_name),
    trim(p_customer_phone), lower(trim(p_customer_email)),
    p_pickup_stop_id, p_dropoff_stop_id, v_total, 'PENDING', null
  )
  returning id into v_booking_id;

  foreach v_seat in array p_seat_codes loop
    insert into public.booking_seats (booking_id, trip_id, seat_code, price)
    values (v_booking_id, p_trip_id, v_seat, v_trip.ticket_price);
  end loop;

  insert into public.payments (booking_id, provider, amount, status)
  values (v_booking_id, 'CASH', v_total, 'PENDING');

  return jsonb_build_object(
    'booking_id', v_booking_id,
    'booking_code', v_booking_code,
    'total_amount', v_total,
    'expires_at', null
  );
end;
$$;

grant execute on function public.create_pending_booking(
  uuid, text[], text, text, text, uuid, uuid
) to authenticated;

create or replace function public.confirm_cash_booking(p_booking_code text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_operator_id uuid;
  v_trip_status text;
begin
  select u.operator_id
  into v_operator_id
  from public.users u
  where u.id = auth.uid()
    and u.role = 'OPERATOR';

  if v_operator_id is null then
    raise exception 'Operator authorization required';
  end if;

  select b.*
  into v_booking
  from public.bookings b
  join public.trips t on t.id = b.trip_id
  join public.routes r on r.id = t.route_id
  where b.booking_code = p_booking_code
    and r.operator_id = v_operator_id
  for update of b, t;

  if v_booking.id is null then
    raise exception 'Booking not found';
  end if;
  if v_booking.status <> 'PENDING' then
    raise exception 'Only unpaid pending bookings can be confirmed';
  end if;

  select t.status
  into v_trip_status
  from public.trips t
  where t.id = v_booking.trip_id;

  if v_trip_status = 'CANCELLED' then
    raise exception 'Trip is cancelled';
  end if;

  update public.bookings
  set status = 'PAID',
      qr_token = coalesce(qr_token, gen_random_uuid()::text),
      expired_at = null
  where id = v_booking.id;

  update public.payments
  set status = 'PAID',
      transaction_id = 'CASH-' ||
        upper(substr(md5(v_booking.id::text || now()::text), 1, 10)),
      paid_at = now()
  where booking_id = v_booking.id and provider = 'CASH';

  return 'confirmed';
end;
$$;

create or replace function public.reject_cash_booking(p_booking_code text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_operator_id uuid;
begin
  select u.operator_id
  into v_operator_id
  from public.users u
  where u.id = auth.uid() and u.role = 'OPERATOR';

  if v_operator_id is null then
    raise exception 'Operator authorization required';
  end if;

  select b.*
  into v_booking
  from public.bookings b
  join public.trips t on t.id = b.trip_id
  join public.routes r on r.id = t.route_id
  where b.booking_code = p_booking_code
    and r.operator_id = v_operator_id
  for update of b;

  if v_booking.id is null then
    raise exception 'Booking not found';
  end if;
  if v_booking.status <> 'PENDING' then
    raise exception 'Only unpaid pending bookings can be rejected';
  end if;

  update public.bookings
  set status = 'CANCELLED_UNPAID',
      qr_token = null,
      expired_at = null
  where id = v_booking.id;

  update public.payments
  set status = 'CANCELLED', paid_at = null
  where booking_id = v_booking.id and provider = 'CASH';

  delete from public.booking_seats
  where booking_id = v_booking.id;

  return 'rejected';
end;
$$;

revoke all on function public.confirm_cash_booking(text)
  from public, anon;
grant execute on function public.confirm_cash_booking(text)
  to authenticated;
grant execute on function public.reject_cash_booking(text) to authenticated;

create or replace function public.get_operator_booking_confirmations(
  p_trip_id uuid default null
)
returns table (
  booking_id uuid,
  booking_code text,
  trip_code text,
  route_name text,
  departure_time timestamptz,
  seat_codes text[],
  customer_name text,
  customer_phone text,
  pickup_point text,
  dropoff_point text,
  total_amount numeric,
  status text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_operator_id uuid;
begin
  select u.operator_id
  into v_operator_id
  from public.users u
  where u.id = auth.uid()
    and u.role = 'OPERATOR';

  if v_operator_id is null then
    raise exception 'Operator authorization required';
  end if;

  return query
  select
    b.id,
    b.booking_code,
    coalesce(t.trip_code, upper(substr(t.id::text, 1, 8))),
    r.departure_province || ' ➔ ' || r.destination_province,
    t.departure_time,
    coalesce(seats.seat_codes, array[]::text[]),
    b.customer_name,
    b.customer_phone,
    coalesce(pickup.station_name, 'Chưa cập nhật'),
    coalesce(dropoff.station_name, 'Chưa cập nhật'),
    b.total_amount,
    b.status
  from public.bookings b
  join public.trips t on t.id = b.trip_id
  join public.routes r on r.id = t.route_id
  left join public.route_stops pickup on pickup.id = b.pickup_stop_id
  left join public.route_stops dropoff on dropoff.id = b.dropoff_stop_id
  left join lateral (
    select array_agg(bs.seat_code order by bs.seat_code) as seat_codes
    from public.booking_seats bs
    where bs.booking_id = b.id
  ) seats on true
  where r.operator_id = v_operator_id
    and (p_trip_id is null or t.id = p_trip_id)
  order by b.created_at desc
  limit 200;
end;
$$;

revoke all on function public.get_operator_booking_confirmations(uuid) from public;
grant execute on function public.get_operator_booking_confirmations(uuid) to authenticated;

create or replace function public.get_operator_dashboard_stats()
returns table (
  today_trip_count bigint,
  boarding_trip_count bigint,
  booked_seats bigint,
  total_seats bigint,
  checked_in_seats bigint,
  valid_ticket_seats bigint,
  cash_revenue numeric
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_operator_id uuid;
  v_today_start timestamptz;
  v_tomorrow_start timestamptz;
begin
  select u.operator_id
  into v_operator_id
  from public.users u
  where u.id = auth.uid()
    and u.role = 'OPERATOR';

  if v_operator_id is null then
    raise exception 'Operator authorization required';
  end if;

  v_today_start :=
    date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh')
    at time zone 'Asia/Ho_Chi_Minh';
  v_tomorrow_start := v_today_start + interval '1 day';

  return query
  with today_trips as (
    select
      t.id,
      t.status,
      case c.coach_type
        when 'LIMOUSINE_22' then 22
        when 'SLEEPER_36' then 36
        when 'SEATER_45' then 45
        else 0
      end as seat_capacity
    from public.trips t
    join public.routes r on r.id = t.route_id
    join public.coaches c on c.id = t.coach_id
    where r.operator_id = v_operator_id
      and t.status <> 'CANCELLED'
      and t.departure_time >= v_today_start
      and t.departure_time < v_tomorrow_start
  ),
  seat_totals as (
    select
      count(bs.id) filter (
        where b.status in (
          'PENDING',
          'PAID',
          'CHECKED_IN',
          'CANCELLED_PENDING_REFUND'
        )
      ) as booked_seats,
      count(bs.id) filter (where b.status = 'CHECKED_IN') as checked_in_seats,
      count(bs.id) filter (
        where b.status in ('PAID', 'CHECKED_IN')
      ) as valid_ticket_seats
    from today_trips tt
    left join public.bookings b on b.trip_id = tt.id
    left join public.booking_seats bs on bs.booking_id = b.id
  )
  select
    (select count(*) from today_trips),
    (select count(*) from today_trips where status = 'BOARDING'),
    seat_totals.booked_seats,
    coalesce(
      (select sum(seat_capacity) from today_trips),
      0
    )::bigint,
    seat_totals.checked_in_seats,
    seat_totals.valid_ticket_seats,
    (
      select coalesce(sum(p.amount), 0)
      from public.payments p
      join public.bookings b on b.id = p.booking_id
      join public.trips t on t.id = b.trip_id
      join public.routes r on r.id = t.route_id
      where r.operator_id = v_operator_id
        and p.provider = 'CASH'
        and p.status = 'PAID'
        and p.paid_at >= v_today_start
        and p.paid_at < v_tomorrow_start
    )
  from seat_totals;
end;
$$;

revoke all on function public.get_operator_dashboard_stats() from public;
grant execute on function public.get_operator_dashboard_stats() to authenticated;

create or replace function public.update_operator_trip_status(
  p_trip_id uuid,
  p_new_status text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_operator_id uuid;
  v_trip public.trips%rowtype;
begin
  select u.operator_id
  into v_operator_id
  from public.users u
  where u.id = auth.uid()
    and u.role = 'OPERATOR';

  if v_operator_id is null then
    raise exception 'Operator authorization required';
  end if;

  if p_new_status is null or p_new_status not in (
    'SCHEDULED',
    'BOARDING',
    'ON_ROUTE',
    'COMPLETED',
    'CANCELLED'
  ) then
    raise exception 'Invalid trip status';
  end if;

  select t.*
  into v_trip
  from public.trips t
  join public.routes r on r.id = t.route_id
  where t.id = p_trip_id
    and r.operator_id = v_operator_id
  for update of t;

  if v_trip.id is null then
    raise exception 'Trip not found';
  end if;

  if v_trip.status = p_new_status then
    return v_trip.status;
  end if;

  if not (
    (v_trip.status = 'SCHEDULED' and p_new_status in ('BOARDING', 'CANCELLED'))
    or (v_trip.status = 'BOARDING' and p_new_status in ('ON_ROUTE', 'CANCELLED'))
    or (v_trip.status = 'ON_ROUTE' and p_new_status = 'COMPLETED')
  ) then
    raise exception 'Invalid trip status transition';
  end if;

  update public.trips
  set status = p_new_status
  where id = p_trip_id;

  return p_new_status;
end;
$$;

revoke all on function public.update_operator_trip_status(uuid, text)
  from public, anon;
grant execute on function public.update_operator_trip_status(uuid, text)
  to authenticated;

create or replace function public.get_admin_dashboard_metrics()
returns table (
  operator_id uuid,
  operator_code text,
  operator_name text,
  hotline text,
  operator_status text,
  routes_count bigint,
  active_coaches_count bigint,
  monthly_tickets bigint,
  monthly_gmv numeric,
  monthly_bookings bigint,
  confirmed_bookings bigint
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.users u
    where u.id = auth.uid()
      and u.role = 'ADMIN'
  ) then
    raise exception 'Administrator authorization required';
  end if;

  return query
  with booking_rows as (
    select
      r.operator_id,
      b.id as booking_id,
      b.status,
      b.total_amount
    from public.bookings b
    join public.trips t on t.id = b.trip_id
    join public.routes r on r.id = t.route_id
  ),
  booking_totals as (
    select
      br.operator_id,
      count(*)::bigint as monthly_bookings,
      count(*) filter (
        where br.status in ('PAID', 'CHECKED_IN')
      )::bigint as confirmed_bookings,
      coalesce(
        sum(br.total_amount) filter (
          where br.status in ('PAID', 'CHECKED_IN')
        ),
        0
      ) as monthly_gmv
    from booking_rows br
    group by br.operator_id
  ),
  ticket_totals as (
    select
      br.operator_id,
      count(bs.id)::bigint as monthly_tickets
    from booking_rows br
    join public.booking_seats bs on bs.booking_id = br.booking_id
    where br.status in ('PAID', 'CHECKED_IN')
    group by br.operator_id
  ),
  route_totals as (
    select r.operator_id, count(*)::bigint as routes_count
    from public.routes r
    group by r.operator_id
  ),
  active_coach_totals as (
    select c.operator_id, count(*)::bigint as active_coaches_count
    from public.coaches c
    where c.status = 'ACTIVE'
    group by c.operator_id
  )
  select
    o.id,
    o.code,
    o.name,
    o.hotline,
    o.status,
    coalesce(rt.routes_count, 0),
    coalesce(act.active_coaches_count, 0),
    coalesce(tt.monthly_tickets, 0),
    coalesce(bt.monthly_gmv, 0),
    coalesce(bt.monthly_bookings, 0),
    coalesce(bt.confirmed_bookings, 0)
  from public.operators o
  left join route_totals rt on rt.operator_id = o.id
  left join active_coach_totals act on act.operator_id = o.id
  left join ticket_totals tt on tt.operator_id = o.id
  left join booking_totals bt on bt.operator_id = o.id
  order by o.name;
end;
$$;

revoke all on function public.get_admin_dashboard_metrics()
  from public, anon, authenticated;
grant execute on function public.get_admin_dashboard_metrics()
  to authenticated;

create or replace function public.get_admin_dashboard_upcoming_trips()
returns table (
  operator_id uuid,
  upcoming_trips_count bigint
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.users u
    where u.id = auth.uid()
      and u.role = 'ADMIN'
  ) then
    raise exception 'Administrator authorization required';
  end if;

  return query
  select
    o.id,
    count(t.id)::bigint
  from public.operators o
  left join public.routes r on r.operator_id = o.id
  left join public.trips t
    on t.route_id = r.id
    and t.departure_time >= now()
    and t.status <> 'CANCELLED'
  group by o.id
  order by o.id;
end;
$$;

revoke all on function public.get_admin_dashboard_upcoming_trips()
  from public, anon, authenticated;
grant execute on function public.get_admin_dashboard_upcoming_trips()
  to authenticated;
