-- KAI-LEMS: department activity and finance workspaces
-- Applied to the linked Supabase project on 2026-12-30.
-- Restricted data: all access is controlled by RLS.

create table if not exists public.department_activity_records (
  id uuid primary key default gen_random_uuid(),
  module_type text not null check (module_type in ('education_programme','learning_support','pupil_participation')),
  school_id uuid references public.schools(id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 3 and 180),
  category text not null check (char_length(btrim(category)) between 2 and 100),
  academic_year text not null check (academic_year ~ '^[0-9]{4}/[0-9]{4}$'),
  reporting_period text not null check (reporting_period in ('term_1','term_2','term_3','annual')),
  start_date date,
  end_date date,
  description text not null check (char_length(btrim(description)) between 10 and 5000),
  participants_boys integer not null default 0 check (participants_boys >= 0),
  participants_girls integer not null default 0 check (participants_girls >= 0),
  action_taken text check (action_taken is null or char_length(action_taken) <= 3000),
  status text not null default 'draft' check (status in ('draft','submitted','under_review','returned','approved','completed','rejected')),
  review_note text check (review_note is null or char_length(review_note) <= 2000),
  created_by uuid not null default auth.uid() references auth.users(id),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint department_activity_dates_valid check (end_date is null or start_date is null or end_date >= start_date)
);

create table if not exists public.finance_records (
  id uuid primary key default gen_random_uuid(),
  record_type text not null check (record_type in ('budget_allocation','expenditure')),
  fiscal_year text not null check (fiscal_year ~ '^[0-9]{4}/[0-9]{4}$'),
  title text not null check (char_length(btrim(title)) between 3 and 180),
  amount_ngn numeric(14,2) not null check (amount_ngn > 0),
  funding_source text,
  reference_number text,
  school_id uuid references public.schools(id) on delete restrict,
  description text not null check (char_length(btrim(description)) between 10 and 5000),
  status text not null default 'draft' check (status in ('draft','submitted','approved','rejected')),
  review_note text check (review_note is null or char_length(review_note) <= 2000),
  created_by uuid not null default auth.uid() references auth.users(id),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.department_activity_records enable row level security;
alter table public.finance_records enable row level security;
grant select, insert, update on public.department_activity_records to authenticated;
grant select, insert, update on public.finance_records to authenticated;

drop policy if exists "Authority roles read department activity records" on public.department_activity_records;
create policy "Authority roles read department activity records" on public.department_activity_records for select to authenticated
using (kai_lem_has_role(array['super_admin','lgea_administrator','education_officer','data_reporting_officer','auditor']::kai_lem_role[]));

drop policy if exists "Assigned school heads read own activity records" on public.department_activity_records;
create policy "Assigned school heads read own activity records" on public.department_activity_records for select to authenticated
using (created_by = (select auth.uid()) and exists (select 1 from public.school_head_assignments a where a.school_id = department_activity_records.school_id and a.user_id = (select auth.uid()) and a.is_active = true));

drop policy if exists "Authority roles create department activity records" on public.department_activity_records;
create policy "Authority roles create department activity records" on public.department_activity_records for insert to authenticated
with check (created_by = (select auth.uid()) and kai_lem_has_role(array['super_admin','lgea_administrator','education_officer']::kai_lem_role[]));

drop policy if exists "Assigned school heads submit own activity records" on public.department_activity_records;
create policy "Assigned school heads submit own activity records" on public.department_activity_records for insert to authenticated
with check (created_by = (select auth.uid()) and status in ('draft','submitted') and exists (select 1 from public.school_head_assignments a where a.school_id = department_activity_records.school_id and a.user_id = (select auth.uid()) and a.is_active = true));

drop policy if exists "Authority roles update department activity records" on public.department_activity_records;
create policy "Authority roles update department activity records" on public.department_activity_records for update to authenticated
using (kai_lem_has_role(array['super_admin','lgea_administrator','education_officer']::kai_lem_role[]))
with check (kai_lem_has_role(array['super_admin','lgea_administrator','education_officer']::kai_lem_role[]));

drop policy if exists "Assigned school heads update own draft activity records" on public.department_activity_records;
create policy "Assigned school heads update own draft activity records" on public.department_activity_records for update to authenticated
using (created_by = (select auth.uid()) and status in ('draft','returned') and exists (select 1 from public.school_head_assignments a where a.school_id = department_activity_records.school_id and a.user_id = (select auth.uid()) and a.is_active = true))
with check (created_by = (select auth.uid()) and status in ('draft','submitted','returned') and exists (select 1 from public.school_head_assignments a where a.school_id = department_activity_records.school_id and a.user_id = (select auth.uid()) and a.is_active = true));

drop policy if exists "Authorised officers read finance records" on public.finance_records;
create policy "Authorised officers read finance records" on public.finance_records for select to authenticated
using (kai_lem_has_role(array['super_admin','lgea_administrator','education_officer','data_reporting_officer','auditor']::kai_lem_role[]));

drop policy if exists "Administrators create finance records" on public.finance_records;
create policy "Administrators create finance records" on public.finance_records for insert to authenticated
with check (created_by = (select auth.uid()) and kai_lem_has_role(array['super_admin','lgea_administrator']::kai_lem_role[]));

drop policy if exists "Administrators update finance records" on public.finance_records;
create policy "Administrators update finance records" on public.finance_records for update to authenticated
using (kai_lem_has_role(array['super_admin','lgea_administrator']::kai_lem_role[]))
with check (kai_lem_has_role(array['super_admin','lgea_administrator']::kai_lem_role[]));
