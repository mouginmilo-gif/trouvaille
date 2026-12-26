-- The app talks to Postgres from the server only. Every table has RLS enabled
-- with no policies, so Supabase's public REST API can read nothing.

create table profiles (
  user_id uuid primary key,
  email text not null,
  plan text not null default 'free' check (plan in ('free','pro','premium')),
  preferences jsonb not null default '{}',
  stripe_customer_id text,
  stripe_subscription_id text,
  created_at timestamptz not null default now()
);

-- Used only when Supabase Auth is not configured.
create table local_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);
create table local_sessions (
  token_hash text primary key,
  user_id uuid not null references local_users(id) on delete cascade,
  expires_at timestamptz not null
);

create table research_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  kind text not null check (kind in ('discovery','direct','followup')),
  status text not null default 'queued' check (status in ('queued','running','completed','failed','cancelled')),
  title text not null,
  input jsonb not null,
  depth text not null,
  currency text not null,
  stage text,
  error text,
  attempts int not null default 0,
  available_at timestamptz not null default now(),
  lease_until timestamptz,
  worker_id text,
  cost_usd double precision not null default 0,
  usage jsonb not null default '{}',
  parent_product_id uuid,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index on research_runs (user_id, created_at desc);
create index on research_runs (status, available_at);

-- Output of each finished step, so a retried run resumes where it stopped.
create table research_checkpoints (
  run_id uuid not null references research_runs(id) on delete cascade,
  key text not null,
  value jsonb not null,
  primary key (run_id, key)
);

create table research_events (
  id bigint generated always as identity primary key,
  run_id uuid not null references research_runs(id) on delete cascade,
  stage text not null,
  type text not null,
  message text not null,
  created_at timestamptz not null default now()
);
create index on research_events (run_id, id);

create table sources (
  run_id uuid not null references research_runs(id) on delete cascade,
  key text not null,
  data jsonb not null,
  primary key (run_id, key)
);
create table facts (
  run_id uuid not null references research_runs(id) on delete cascade,
  key text not null,
  data jsonb not null,
  primary key (run_id, key)
);

create table products (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references research_runs(id) on delete cascade,
  user_id uuid not null,
  rank int not null,
  name text not null,
  report jsonb not null,
  saved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (run_id, rank)
);
create index on products (user_id, created_at desc);

create table followups (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  run_id uuid not null unique references research_runs(id) on delete cascade,
  question text not null,
  answer jsonb not null,
  created_at timestamptz not null default now()
);

create table cache (
  key text primary key,
  value jsonb not null,
  expires_at timestamptz not null
);
create table rate_limits (
  key text primary key,
  count int not null,
  reset_at timestamptz not null
);

do $$ declare t text; begin
  foreach t in array array['profiles','local_users','local_sessions','research_runs','research_checkpoints',
    'research_events','sources','facts','products','followups','cache','rate_limits'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
