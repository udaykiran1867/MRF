-- Migration: Add mrf_name to waste_requests
-- This enables displaying MRF name in the MRF operator's request list

alter table if exists public.waste_requests
  add column if not exists mrf_name text;
