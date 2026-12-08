create table if not exists public.partner_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id),
  brand_name text not null,
  phone text not null,
  email text not null,
  fleet_size text not null check (fleet_size in ('1-5','6-15','gt15')),
  status text not null default 'PENDING'
    check (status in ('PENDING','APPROVED','REJECTED')),
  created_at timestamptz not null default now()
);

alter table public.partner_applications enable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (
    id, email, full_name, phone, avatar_url, role, operator_id
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', null),
    'USER',
    null
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = case
      when public.users.full_name is null or public.users.full_name = ''
      then excluded.full_name
      else public.users.full_name
    end;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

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
  v_id uuid;
begin
  if length(trim(p_brand_name)) < 2 then
    raise exception 'Brand name is required';
  end if;
  if length(trim(p_phone)) < 8 then
    raise exception 'Valid phone number is required';
  end if;
  if p_email !~ '^[^@]+@[^@]+\.[^@]+$' then
    raise exception 'Valid email is required';
  end if;
  if p_fleet_size not in ('1-5','6-15','gt15') then
    raise exception 'Invalid fleet size';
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

grant execute on function public.submit_partner_application(text, text, text, text)
  to anon, authenticated;

-- Optional demo accounts for local and presentation environments.
-- Remove this block before creating a public or production database.
create extension if not exists pgcrypto;

update auth.users set phone = null where phone = '';

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, confirmation_token, recovery_token, email_change,
  email_change_token_new, phone, phone_change, phone_change_token,
  email_change_token_current, reauthentication_token,
  raw_app_meta_data, raw_user_meta_data, is_super_admin,
  created_at, updated_at, banned_until, deleted_at, is_sso_user, is_anonymous
)
values
  (
    'b0000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'admin@vivucoach.vn',
    crypt('ViVuCoach@2026', gen_salt('bf')), now(),
    '', '', '', '', null, null, null, null, null,
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"ViVuCoach Admin"}'::jsonb,
    false, now(), now(), null, null, false, false
  ),
  (
    'b0000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'shop@vivucoach.vn',
    crypt('ViVuCoach@2026', gen_salt('bf')), now(),
    '', '', '', '', null, null, null, null, null,
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Phuong Trang Shop Manager"}'::jsonb,
    false, now(), now(), null, null, false, false
  ),
  (
    'b0000000-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'user@vivucoach.vn',
    crypt('ViVuCoach@2026', gen_salt('bf')), now(),
    '', '', '', '', null, null, null, null, null,
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"ViVuCoach User"}'::jsonb,
    false, now(), now(), null, null, false, false
  )
on conflict (id) do update
set email = excluded.email,
    encrypted_password = excluded.encrypted_password,
    email_confirmed_at = excluded.email_confirmed_at,
    raw_app_meta_data = excluded.raw_app_meta_data,
    raw_user_meta_data = excluded.raw_user_meta_data,
    updated_at = now();

insert into auth.identities (
  id, user_id, provider_id, identity_data, provider,
  last_sign_in_at, created_at, updated_at
)
values
  (
    'c0000000-0000-0000-0000-000000000001',
    'b0000000-0000-0000-0000-000000000001',
    'b0000000-0000-0000-0000-000000000001',
    '{"sub":"b0000000-0000-0000-0000-000000000001","email":"admin@vivucoach.vn"}'::jsonb,
    'email', now(), now(), now()
  ),
  (
    'c0000000-0000-0000-0000-000000000002',
    'b0000000-0000-0000-0000-000000000002',
    'b0000000-0000-0000-0000-000000000002',
    '{"sub":"b0000000-0000-0000-0000-000000000002","email":"shop@vivucoach.vn"}'::jsonb,
    'email', now(), now(), now()
  ),
  (
    'c0000000-0000-0000-0000-000000000003',
    'b0000000-0000-0000-0000-000000000003',
    'b0000000-0000-0000-0000-000000000003',
    '{"sub":"b0000000-0000-0000-0000-000000000003","email":"user@vivucoach.vn"}'::jsonb,
    'email', now(), now(), now()
  )
on conflict (provider, provider_id) do update
set identity_data = excluded.identity_data,
    last_sign_in_at = excluded.last_sign_in_at,
    updated_at = now();

insert into public.users (id, email, full_name, phone, role, operator_id)
values
  (
    'b0000000-0000-0000-0000-000000000001',
    'admin@vivucoach.vn', 'ViVuCoach Admin', '0900000001', 'ADMIN', null
  ),
  (
    'b0000000-0000-0000-0000-000000000002',
    'shop@vivucoach.vn', 'Phuong Trang Shop Manager',
    '0900000002', 'OPERATOR',
    '10000000-0000-0000-0000-000000000001'
  ),
  (
    'b0000000-0000-0000-0000-000000000003',
    'user@vivucoach.vn', 'ViVuCoach User',
    '0900000003', 'USER', null
  )
on conflict (id) do update
set email = excluded.email,
    full_name = excluded.full_name,
    phone = excluded.phone,
    role = excluded.role,
    operator_id = excluded.operator_id;
