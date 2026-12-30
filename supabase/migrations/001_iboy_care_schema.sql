-- iBOY Care — Fresh Database Schema & Row-Level Security
-- Uganda Child Support, Hunger Relief & Disabled Persons Aid Platform

create extension if not exists "pgcrypto";

-- 1. Uganda Districts (Coverage & Food-Security Priority)
create table if not exists public.uganda_districts (
  code text primary key,
  name text not null unique,
  region text not null check (region in ('Central', 'Eastern', 'Northern', 'Western')),
  sub_region text not null,
  food_security_status text not null default 'normal' check (food_security_status in ('normal', 'stressed', 'crisis', 'emergency')),
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

-- 2. User Profiles (Admin & Field Contractors only; visitors do not need accounts)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('contractor', 'admin')),
  full_name text not null,
  email text not null,
  phone text,
  district_code text references public.uganda_districts(code),
  sub_county text,
  organization_name text,
  verification_status text not null default 'pending' check (verification_status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now()
);

-- 3. Beneficiaries (Registered by Field Contractors or Admin; no login required for beneficiaries)
create table if not exists public.beneficiaries (
  id uuid primary key default gen_random_uuid(),
  registered_by uuid references public.profiles(id) on delete set null,
  full_name text not null,
  category text not null check (category in ('child_support', 'hunger_relief', 'disability_aid')),
  district_code text not null references public.uganda_districts(code),
  sub_county_parish text not null,
  household_size integer not null default 1 check (household_size >= 1),
  children_count integer not null default 0 check (children_count >= 0),
  disability_details text,
  assistive_device_needed text,
  urgency_level text not null default 'medium' check (urgency_level in ('low', 'medium', 'high', 'critical')),
  support_status text not null default 'registered' check (support_status in ('registered', 'verified', 'receiving_aid', 'supported')),
  guardian_contact text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Impact Stories (Showcase feed managed by Admin)
create table if not exists public.impact_stories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  beneficiary_display_name text not null,
  category text not null check (category in ('child_support', 'hunger_relief', 'disability_aid', 'community')),
  district_code text references public.uganda_districts(code),
  story_text text not null,
  photo_urls text[] not null default '{}',
  video_url text,
  consent_confirmed boolean not null default false,
  is_published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 5. Notifications & Public Updates (Admin broadcasts to visitors or contractors)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid references public.profiles(id) on delete cascade,
  target_role text not null default 'all' check (target_role in ('all', 'contractor', 'admin')),
  sender_id uuid references public.profiles(id) on delete set null,
  category text not null default 'update' check (category in ('urgent', 'relief_update', 'story', 'policy', 'update')),
  title text not null,
  body text not null,
  read_by uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 6. Financial Donations (PayPal / Card Contributions from Public Visitors)
create table if not exists public.financial_donations (
  id uuid primary key default gen_random_uuid(),
  donor_name text not null default 'Anonymous Supporter',
  donor_email text,
  cause text not null default 'general_relief' check (cause in ('general_relief', 'child_support', 'hunger_relief', 'disability_aid')),
  district_code text references public.uganda_districts(code),
  amount_usd numeric not null check (amount_usd >= 1),
  message text,
  payment_reference text,
  status text not null default 'pending' check (status in ('pending', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- 7. Visitor Contact & Support Messages (Public -> Admin)
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null,
  sender_email text not null,
  sender_phone text,
  subject text not null,
  category text not null default 'general' check (category in ('general', 'donation', 'volunteer', 'partnership', 'urgent_need')),
  district_code text references public.uganda_districts(code),
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 8. Team Members (Managed by Admin)
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  role_title text not null,
  bio text not null,
  photo_url text,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 9. Partners & Supporters (Managed by Admin)
create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('ministry', 'ngo', 'community', 'supporter')),
  district_code text references public.uganda_districts(code),
  description text,
  logo_url text,
  website_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 10. Audit Logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Helper functions for RLS
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.is_verified_contractor()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role = 'contractor'
      and verification_status = 'verified'
  );
$$;

-- Enable RLS on all tables
alter table public.uganda_districts enable row level security;
alter table public.profiles enable row level security;
alter table public.beneficiaries enable row level security;
alter table public.impact_stories enable row level security;
alter table public.notifications enable row level security;
alter table public.financial_donations enable row level security;
alter table public.contact_messages enable row level security;
alter table public.team_members enable row level security;
alter table public.partners enable row level security;
alter table public.audit_logs enable row level security;

-- RLS: uganda_districts
create policy "Anyone can read uganda districts"
  on public.uganda_districts for select
  to anon, authenticated
  using (true);

create policy "Admins can manage uganda districts"
  on public.uganda_districts for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- RLS: profiles
create policy "Users can view own profile and admins can view all"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or public.is_admin());

create policy "Contractors can insert own pending profile"
  on public.profiles for insert
  to authenticated
  with check (
    id = (select auth.uid())
    and role = 'contractor'
    and verification_status = 'pending'
  );

create policy "Users can update own details without self-verifying or changing role"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (
    public.is_admin()
    or (
      id = (select auth.uid())
      and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
      and verification_status = (select p.verification_status from public.profiles p where p.id = (select auth.uid()))
    )
  );

-- RLS: beneficiaries
create policy "Admins and verified contractors can view beneficiaries"
  on public.beneficiaries for select
  to authenticated
  using (public.is_admin() or public.is_verified_contractor() or registered_by = (select auth.uid()));

create policy "Verified contractors and admins can register beneficiaries"
  on public.beneficiaries for insert
  to authenticated
  with check (
    public.is_admin()
    or (public.is_verified_contractor() and registered_by = (select auth.uid()))
  );

create policy "Admins and registering contractors can update beneficiaries"
  on public.beneficiaries for update
  to authenticated
  using (public.is_admin() or (public.is_verified_contractor() and registered_by = (select auth.uid())))
  with check (public.is_admin() or (public.is_verified_contractor() and registered_by = (select auth.uid())));

create policy "Admins can delete beneficiaries"
  on public.beneficiaries for delete
  to authenticated
  using (public.is_admin());

-- RLS: impact_stories
create policy "Anyone can view published impact stories"
  on public.impact_stories for select
  to anon, authenticated
  using (is_published = true or public.is_admin());

create policy "Admins can manage impact stories"
  on public.impact_stories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- RLS: notifications
create policy "Public can read general updates; authenticated can read role updates"
  on public.notifications for select
  to anon, authenticated
  using (
    target_role = 'all'
    or public.is_admin()
    or recipient_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = notifications.target_role
    )
  );

create policy "Admins can manage notifications"
  on public.notifications for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- RLS: financial_donations
create policy "Admins can view all financial donations"
  on public.financial_donations for select
  to authenticated
  using (public.is_admin());

create policy "Public can read completed donation totals via aggregate or admin"
  on public.financial_donations for select
  to anon
  using (status = 'completed');

-- RLS: contact_messages
create policy "Anyone can submit a contact message"
  on public.contact_messages for insert
  to anon, authenticated
  with check (true);

create policy "Admins can view, update, and delete contact messages"
  on public.contact_messages for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- RLS: team_members
create policy "Anyone can view active team members"
  on public.team_members for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

create policy "Admins can manage team members"
  on public.team_members for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- RLS: partners
create policy "Anyone can view active partners"
  on public.partners for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

create policy "Admins can manage partners"
  on public.partners for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- RLS: audit_logs
create policy "Authenticated users can insert own audit logs"
  on public.audit_logs for insert
  to authenticated
  with check (actor_id = (select auth.uid()));

create policy "Admins can read audit logs"
  on public.audit_logs for select
  to authenticated
  using (public.is_admin());

-- Grants
grant usage on schema public to anon, authenticated;
grant select on public.uganda_districts, public.impact_stories, public.notifications, public.team_members, public.partners, public.financial_donations to anon, authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.beneficiaries, public.impact_stories, public.notifications, public.team_members, public.partners, public.contact_messages, public.uganda_districts to authenticated;
grant insert, select on public.audit_logs to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- Public media storage bucket for story photos/videos, team photos, and partner logos
insert into storage.buckets (id, name, public)
values ('public-media', 'public-media', true)
on conflict (id) do nothing;

create policy "Public read access for public-media"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'public-media');

create policy "Admins can upload to public-media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'public-media' and public.is_admin());

create policy "Admins can update public-media"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'public-media' and public.is_admin())
  with check (bucket_id = 'public-media' and public.is_admin());

create policy "Admins can delete from public-media"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'public-media' and public.is_admin());
