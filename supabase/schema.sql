-- GenXCode Recruitment 2026 — Supabase Postgres Schema & Security Setup
-- Paste and execute this script once in Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

-- 1. Applicants table
create table if not exists public.applicants (
  id uuid primary key default gen_random_uuid(),
  application_id text not null unique,
  full_name text not null check (char_length(full_name) <= 100),
  email text not null,
  email_normalized text not null unique,
  phone text not null,
  roll_number text not null,
  roll_number_normalized text not null unique,
  branch text not null,
  year text not null check (year in ('FE', 'SE', 'TE', 'BE', 'FY', 'SY', 'TY', 'Final')),
  primary_domain text not null default 'General',
  secondary_domain text not null default '',
  skills text[] not null default '{}',
  github_url text not null default '',
  linkedin_url text not null default '',
  portfolio_url text not null default '',
  resume_url text not null default '',
  why_join text not null check (char_length(why_join) <= 1500),
  project_highlight text not null default '' check (char_length(project_highlight) <= 1500),
  status text not null default 'new' check (status in ('new', 'under_review', 'shortlisted', 'rejected')),
  rating integer not null default 0 check (rating >= 0 and rating <= 5),
  reviewer_notes text not null default '' check (char_length(reviewer_notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_applicants_created_at_desc
  on public.applicants (created_at desc);

create index if not exists idx_applicants_status_year_domain
  on public.applicants (status, year, primary_domain);

-- Keep updated_at current automatically on review updates
create or replace function public.set_applicants_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_applicants_updated_at on public.applicants;
create trigger trg_applicants_updated_at
  before update on public.applicants
  for each row
  execute function public.set_applicants_updated_at();

-- 2. Distributed Rate-Limit Buckets table (server-only)
create table if not exists public.rate_limit_buckets (
  key text primary key,
  count integer not null default 1,
  expires_at timestamptz not null
);

create index if not exists idx_rate_limit_buckets_expires_at
  on public.rate_limit_buckets (expires_at);

-- Atomic window counter helper (restricted strictly to service_role)
create or replace function public.consume_rate_limit(
  p_key text,
  p_expires_at timestamptz
)
returns integer
language plpgsql
security invoker
as $$
declare
  new_count integer;
begin
  delete from public.rate_limit_buckets
  where expires_at < now() - interval '15 minutes';

  insert into public.rate_limit_buckets (key, count, expires_at)
  values (p_key, 1, p_expires_at)
  on conflict (key) do update
    set count = case
      when public.rate_limit_buckets.expires_at < now() then 1
      else public.rate_limit_buckets.count + 1
    end,
    expires_at = case
      when public.rate_limit_buckets.expires_at < now() then p_expires_at
      else public.rate_limit_buckets.expires_at
    end
  returning count into new_count;

  return new_count;
end;
$$;

-- 3. Strict Row Level Security & role lockdown (zero anonymous/client access)
alter table public.applicants enable row level security;
alter table public.rate_limit_buckets enable row level security;

revoke all on table public.applicants from public, anon, authenticated;
revoke all on table public.rate_limit_buckets from public, anon, authenticated;
revoke all on function public.consume_rate_limit(text, timestamptz) from public, anon, authenticated;

grant select, insert, update, delete on table public.applicants to service_role;
grant select, insert, update, delete on table public.rate_limit_buckets to service_role;
grant execute on function public.consume_rate_limit(text, timestamptz) to service_role;
