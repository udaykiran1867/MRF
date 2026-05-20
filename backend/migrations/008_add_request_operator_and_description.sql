-- Migration: Add operator assignment and description to waste requests
-- This enables GP-side operator selection and operator-targeted request routing.

alter table if exists public.waste_requests
  add column if not exists mrf_operator_id text,
  add column if not exists mrf_operator_name text,
  add column if not exists description text;

create index if not exists idx_waste_requests_mrf_operator_id
  on public.waste_requests (mrf_operator_id);
