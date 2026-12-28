-- 0113 · Preventivo rapido
--
-- Una tabella semplice ad uso interno di agenzie e tour operator: voci con costo netto, lordo e commissione, più le note.
-- Non è collegata al viaggio e il cliente non la vede mai: la legge e la cambia solo l'agenzia (titolare e colleghi).
--
-- Da eseguire DOPO la pubblicazione del codice. Prima, la pagina avvisa che manca l'aggiornamento.

create table if not exists public.quick_quotes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default public.my_company() references public.profiles (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 200),
  client_name text not null default '' check (char_length(client_name) <= 200),
  notes text not null default '' check (char_length(notes) <= 10000),
  -- le voci, nell'ordine della tabella: [{ id, label, net, gross, pct, calc }]
  lines jsonb not null default '[]'::jsonb check (jsonb_typeof(lines) = 'array' and octet_length(lines::text) <= 200000),
  -- cambia a ogni salvataggio: se due colleghi lo tengono aperto insieme, il secondo viene avvisato invece di cancellare il lavoro del primo
  rev uuid not null,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists quick_quotes_owner_idx on public.quick_quotes (owner_id, updated_at desc);
create index if not exists quick_quotes_created_by_idx on public.quick_quotes (created_by) where created_by is not null;

alter table public.quick_quotes enable row level security;

drop policy if exists quick_quotes_all on public.quick_quotes;
create policy quick_quotes_all on public.quick_quotes
  for all to authenticated
  using (owner_id = (select public.my_company()))
  with check (owner_id = (select public.my_company()) and (select public.is_current_user_professional()));

revoke all on public.quick_quotes from public, anon, authenticated;
grant select, insert, update, delete on public.quick_quotes to authenticated;

-- regola della verifica in due passaggi (0097) anche sulla nuova tabella
select public.mfa_apply_rule();
