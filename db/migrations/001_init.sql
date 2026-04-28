create extension if not exists pgcrypto;

create schema if not exists api;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'priority_level') then
    create type priority_level as enum ('low', 'medium', 'high');
  end if;
  if not exists (select 1 from pg_type where typname = 'goal_horizon') then
    create type goal_horizon as enum ('weekly', 'monthly', 'quarterly', 'custom');
  end if;
  if not exists (select 1 from pg_type where typname = 'goal_status') then
    create type goal_status as enum ('active', 'completed', 'paused');
  end if;
end $$;

create or replace function auth_user_id() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

create table if not exists profiles (
  user_id uuid primary key default auth_user_id(),
  display_name text not null,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now()
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth_user_id(),
  title text not null,
  notes text,
  due_at timestamptz,
  completed_at timestamptz,
  priority priority_level not null default 'medium',
  created_at timestamptz not null default now()
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth_user_id(),
  name text not null,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth_user_id(),
  category_id uuid references categories(id) on delete set null,
  amount_cents bigint not null check (amount_cents >= 0),
  occurred_on date not null,
  payee text,
  memo text,
  created_at timestamptz not null default now()
);

create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth_user_id(),
  title text not null,
  horizon goal_horizon not null default 'weekly',
  target_date date,
  status goal_status not null default 'active',
  target_metric text,
  created_at timestamptz not null default now()
);

create table if not exists goal_check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth_user_id(),
  goal_id uuid not null references goals(id) on delete cascade,
  check_in_date date not null,
  progress_percent int not null check (progress_percent between 0 and 100),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists holdings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth_user_id(),
  symbol text not null,
  name text,
  quantity numeric(20, 6) not null check (quantity >= 0),
  cost_basis_cents bigint not null check (cost_basis_cents >= 0),
  as_of_date date not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_tasks_user_due on tasks(user_id, due_at);
create index if not exists idx_transactions_user_date on transactions(user_id, occurred_on);
create index if not exists idx_goals_user_horizon on goals(user_id, horizon);
create index if not exists idx_holdings_user_date on holdings(user_id, as_of_date);

alter table profiles enable row level security;
alter table tasks enable row level security;
alter table categories enable row level security;
alter table transactions enable row level security;
alter table goals enable row level security;
alter table goal_check_ins enable row level security;
alter table holdings enable row level security;

create policy if not exists profiles_policy on profiles
  for all using (user_id = auth_user_id()) with check (user_id = auth_user_id());
create policy if not exists tasks_policy on tasks
  for all using (user_id = auth_user_id()) with check (user_id = auth_user_id());
create policy if not exists categories_policy on categories
  for all using (user_id = auth_user_id()) with check (user_id = auth_user_id());
create policy if not exists transactions_policy on transactions
  for all using (user_id = auth_user_id()) with check (user_id = auth_user_id());
create policy if not exists goals_policy on goals
  for all using (user_id = auth_user_id()) with check (user_id = auth_user_id());
create policy if not exists goal_check_ins_policy on goal_check_ins
  for all using (user_id = auth_user_id()) with check (user_id = auth_user_id());
create policy if not exists holdings_policy on holdings
  for all using (user_id = auth_user_id()) with check (user_id = auth_user_id());

grant usage on schema public, api to anon, authenticated;
grant select, insert, update, delete on profiles, tasks, categories, transactions, goals, goal_check_ins, holdings to authenticated;

create or replace view api.profiles as select * from profiles;
create or replace view api.tasks as select * from tasks;
create or replace view api.categories as select * from categories;
create or replace view api.transactions as select * from transactions;
create or replace view api.goals as select * from goals;
create or replace view api.goal_check_ins as select * from goal_check_ins;
create or replace view api.holdings as select * from holdings;

grant select, insert, update, delete on api.profiles, api.tasks, api.categories, api.transactions, api.goals, api.goal_check_ins, api.holdings to authenticated;
