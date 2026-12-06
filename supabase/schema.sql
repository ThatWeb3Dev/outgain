-- Outgain schema. Paste into Supabase > SQL Editor and run once.
-- The app talks to these tables only from the server with the service-role key,
-- so RLS is enabled with no policies: nobody can read them with the public anon key.

create table if not exists profiles (
  wallet      text primary key,
  username    text not null unique,
  created_at  timestamptz not null default now()
);

create table if not exists challenges (
  id                 text primary key,
  created_at         timestamptz not null default now(),
  creator            text not null references profiles(wallet),
  opponent           text references profiles(wallet),
  stake              numeric not null,
  duration_sec       integer not null,
  status             text not null check (status in ('open','live','settled','cancelled')),
  mode               text not null default 'classic' check (mode in ('classic','mayhem')),
  creator_basket     jsonb,
  opponent_basket    jsonb,
  start_at           timestamptz,
  end_at             timestamptz,
  start_prices       jsonb,
  end_prices         jsonb,
  creator_value      double precision,
  opponent_value     double precision,
  winner             text,
  creator_payout     numeric,
  opponent_payout    numeric,
  creator_claimed    boolean not null default false,
  opponent_claimed   boolean not null default false,
  creator_stake_tx   text,
  opponent_stake_tx  text,
  creator_claim_tx   text,
  opponent_claim_tx  text,
  cancel_tx          text
);
create index if not exists challenges_status_idx on challenges (status, created_at desc);
create index if not exists challenges_creator_idx on challenges (creator);
create index if not exists challenges_opponent_idx on challenges (opponent);

-- every on-chain stake signature can be used once
create table if not exists payments (
  signature  text primary key,
  created_at timestamptz not null default now()
);

-- demo-mode test balances (unused in onchain mode)
create table if not exists balances (
  wallet  text primary key,
  balance numeric not null default 0
);

create or replace function add_balance(w text, delta numeric) returns numeric
language plpgsql as $$
declare nb numeric;
begin
  insert into balances (wallet, balance) values (w, 0) on conflict (wallet) do nothing;
  update balances set balance = balance + delta where wallet = w returning balance into nb;
  if nb < 0 then raise exception 'INSUFFICIENT'; end if;
  return nb;
end $$;

-- the server talks to these tables with the service_role key
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant execute on function add_balance(text, numeric) to service_role;

alter table profiles   enable row level security;
alter table challenges enable row level security;
alter table payments   enable row level security;
alter table balances   enable row level security;

-- If you created the tables before Mayhem mode existed, run this once:
alter table challenges add column if not exists mode text not null default 'classic';
