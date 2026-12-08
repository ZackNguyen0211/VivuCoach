create or replace function public.submit_partner_application(
  p_brand_name text,
  p_phone text,
  p_email text,
  p_fleet_size text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_email text;
  v_user_role text;
  v_operator_id uuid;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in with a verified account before submitting an application';
  end if;

  if p_brand_name is null or length(trim(p_brand_name)) < 2 then
    raise exception 'Brand name is required';
  end if;
  if p_phone is null or length(trim(p_phone)) < 8 then
    raise exception 'Valid phone number is required';
  end if;
  if p_email is null or p_email !~ '^[^@]+@[^@]+\.[^@]+$' then
    raise exception 'Valid email is required';
  end if;
  if p_fleet_size is null or p_fleet_size not in ('1-5','6-15','gt15') then
    raise exception 'Invalid fleet size';
  end if;

  select u.email, u.role, u.operator_id
  into v_user_email, v_user_role, v_operator_id
  from public.users u
  where u.id = auth.uid();

  if not found then
    raise exception 'User profile not found';
  end if;
  if v_user_role <> 'USER' or v_operator_id is not null then
    raise exception 'This account cannot submit a partner application';
  end if;
  if lower(trim(v_user_email)) <> lower(trim(p_email)) then
    raise exception 'Application email must match the signed-in account';
  end if;
  if not exists (
    select 1
    from auth.users au
    where au.id = auth.uid()
      and au.email_confirmed_at is not null
  ) then
    raise exception 'Confirm your email before submitting an application';
  end if;
  if exists (
    select 1
    from public.partner_applications pa
    where pa.user_id = auth.uid()
      and pa.status = 'PENDING'
  ) then
    raise exception 'You already have a partner application awaiting review';
  end if;

  insert into public.partner_applications (
    user_id, brand_name, phone, email, fleet_size
  )
  values (
    auth.uid(),
    trim(p_brand_name),
    trim(p_phone),
    lower(trim(p_email)),
    p_fleet_size
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.submit_partner_application(text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.submit_partner_application(text, text, text, text)
  to authenticated;

create or replace function public.get_admin_pending_partner_applications()
returns table (
  application_id uuid,
  user_id uuid,
  brand_name text,
  phone text,
  email text,
  fleet_size text,
  created_at timestamptz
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
    pa.id,
    pa.user_id,
    pa.brand_name,
    pa.phone,
    pa.email,
    pa.fleet_size,
    pa.created_at
  from public.partner_applications pa
  where pa.status = 'PENDING'
  order by pa.created_at asc;
end;
$$;

revoke all on function public.get_admin_pending_partner_applications()
  from public, anon, authenticated;
grant execute on function public.get_admin_pending_partner_applications()
  to authenticated;

create or replace function public.review_admin_partner_application(
  p_application_id uuid,
  p_decision text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_application public.partner_applications%rowtype;
  v_user_id uuid;
  v_user_email text;
  v_email_confirmed boolean;
  v_user_role text;
  v_existing_operator_id uuid;
  v_operator_id uuid;
begin
  if not exists (
    select 1
    from public.users u
    where u.id = auth.uid()
      and u.role = 'ADMIN'
  ) then
    raise exception 'Administrator authorization required';
  end if;

  if p_decision is null or p_decision not in ('APPROVED', 'REJECTED') then
    raise exception 'Invalid application decision';
  end if;

  select pa.*
  into v_application
  from public.partner_applications pa
  where pa.id = p_application_id
  for update;

  if not found then
    raise exception 'Partner application not found';
  end if;
  if v_application.status <> 'PENDING' then
    raise exception 'Partner application is no longer pending';
  end if;

  if p_decision = 'REJECTED' then
    update public.partner_applications
    set status = 'REJECTED'
    where id = v_application.id;
    return v_application.id;
  end if;

  v_user_id := v_application.user_id;
  if v_user_id is null then
    select au.id
    into v_user_id
    from auth.users au
    where lower(au.email) = lower(v_application.email)
      and au.email_confirmed_at is not null;
  end if;

  select lower(au.email), au.email_confirmed_at is not null
  into v_user_email, v_email_confirmed
  from auth.users au
  where au.id = v_user_id;

  if not found or not coalesce(v_email_confirmed, false) then
    raise exception 'Applicant must confirm the email address before approval';
  end if;
  if v_user_email <> lower(trim(v_application.email)) then
    raise exception 'Application email does not match the account email';
  end if;

  select u.role, u.operator_id
  into v_user_role, v_existing_operator_id
  from public.users u
  where u.id = v_user_id
  for update;

  if not found then
    raise exception 'Applicant user profile not found';
  end if;
  if v_user_role <> 'USER' or v_existing_operator_id is not null then
    raise exception 'Applicant account is already assigned to an operator';
  end if;

  insert into public.operators (name, hotline, status)
  values (v_application.brand_name, v_application.phone, 'ACTIVE')
  returning id into v_operator_id;

  update public.users
  set role = 'OPERATOR',
      operator_id = v_operator_id,
      full_name = v_application.brand_name,
      phone = v_application.phone
  where id = v_user_id;

  update public.partner_applications
  set status = 'APPROVED',
      user_id = v_user_id
  where id = v_application.id;

  return v_application.id;
end;
$$;

revoke all on function public.review_admin_partner_application(uuid, text)
  from public, anon, authenticated;
grant execute on function public.review_admin_partner_application(uuid, text)
  to authenticated;
