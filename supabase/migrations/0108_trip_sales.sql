-- 0108 · Fasi di vendita dei preventivi
--
-- La fase di un preventivo (da inviare, inviato, in trattativa, vinto, perso) si ricava da sola da quello che è già
-- nel viaggio: invio al cliente, risposta del cliente, itinerario finale, primo incasso. Qui si salva SOLO la scelta
-- fatta a mano dall'agenzia, con il motivo quando il preventivo è perso.
--
-- È una tabella a parte, e non una colonna dei viaggi, perché il cliente legge il suo viaggio e non deve mai vedere
-- la fase, il motivo o la nota.
--
-- Da eseguire DOPO la pubblicazione del codice (il codice funziona anche prima, con le sole fasi automatiche).

create table if not exists public.trip_sales (
  trip_id uuid primary key references public.trips (id) on delete cascade,
  owner_id uuid not null default public.my_company() references public.profiles (id) on delete cascade,
  phase text not null check (phase in ('da_inviare', 'inviato', 'trattativa', 'vinto', 'perso')),
  lost_reason text check (lost_reason in ('prezzo', 'concorrenza', 'rinuncia', 'date', 'silenzio', 'altro')),
  note text check (char_length(note) <= 500),
  -- com'era il viaggio quando si è scelta la fase: se poi succede qualcosa di nuovo (es. il cliente approva), torna automatica
  auto_key text not null default '-' check (char_length(auto_key) <= 80),
  set_by uuid references public.profiles (id) on delete set null,
  set_at timestamptz not null default now()
);

create index if not exists trip_sales_owner_idx on public.trip_sales (owner_id);
create index if not exists trip_sales_set_by_idx on public.trip_sales (set_by) where set_by is not null;

alter table public.trip_sales enable row level security;

-- La legge e la cambia solo l'agenzia del viaggio (titolare e colleghi)
drop policy if exists trip_sales_all on public.trip_sales;
create policy trip_sales_all on public.trip_sales
  for all to authenticated
  using (owner_id = (select public.my_company()))
  with check (
    owner_id = (select public.my_company())
    and exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = (select public.my_company()))
  );

revoke all on public.trip_sales from public, anon;
grant select, insert, update, delete on public.trip_sales to authenticated;

-- regola della verifica in due passaggi (0097) anche sulla nuova tabella
select public.mfa_apply_rule();
