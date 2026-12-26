-- MarketFlow persistent state (run once in Supabase SQL Editor).
-- Whole app state is stored as one JSONB row, accessed server-side only
-- with the service-role key. RLS is enabled with NO anon/authenticated
-- policies, so the public anon key cannot read or write this table.

create table if not exists public.marketflow_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.marketflow_state enable row level security;

-- No policies on purpose: only the service role (server env
-- SUPABASE_SERVICE_ROLE_KEY) can access this table. Never expose that
-- key to the browser or commit it to git.
