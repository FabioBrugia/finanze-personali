-- Schema del database per "Finanze personali".
-- Da eseguire una volta in Supabase: SQL Editor -> New query -> incolla -> Run.
-- Ogni riga appartiene a un utente (user_id) e le policy RLS fanno sì che
-- ciascuno veda e modifichi solo i propri dati.

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  kind text not null default 'bank' check (kind in ('bank', 'cash', 'card', 'savings')),
  initial_balance numeric(12, 2) not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('income', 'expense')),
  color text not null default '#64748b',
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null default current_date,
  amount numeric(12, 2) not null check (amount > 0),
  kind text not null check (kind in ('income', 'expense', 'transfer')),
  account_id uuid not null references public.accounts (id) on delete cascade,
  -- solo per i trasferimenti: il conto di destinazione
  to_account_id uuid references public.accounts (id) on delete cascade,
  -- vuota per i trasferimenti
  category_id uuid references public.categories (id) on delete set null,
  note text,
  created_at timestamptz not null default now(),
  constraint transfer_has_destination check (
    (kind = 'transfer' and to_account_id is not null and to_account_id <> account_id)
    or (kind <> 'transfer' and to_account_id is null)
  )
);

create index if not exists transactions_user_date_idx
  on public.transactions (user_id, date desc);

-- Usata nel passo 3 (budget mensili). Creata ora per non dover rifare lo schema.
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  month date not null, -- primo giorno del mese
  amount numeric(12, 2) not null check (amount > 0),
  unique (user_id, category_id, month)
);

alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['accounts', 'categories', 'transactions', 'budgets'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)',
      t
    );
  end loop;
end $$;

-- I progetti Supabase recenti non danno più permessi automatici sulle nuove tabelle:
-- li concediamo solo agli utenti autenticati (gli anonimi restano esclusi).
grant select, insert, update, delete
  on public.accounts, public.categories, public.transactions, public.budgets
  to authenticated;
