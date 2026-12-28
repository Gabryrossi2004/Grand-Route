-- 0116 · Quando richiamare il cliente di un preventivo
--
-- Il giorno scelto dall'agenzia per richiamare il cliente. Senza una data vale la regola di sempre: un preventivo
-- inviato è da richiamare dopo 5 giorni senza novità.
--
-- È una tabella a parte, e non una colonna dei viaggi, perché il cliente legge il suo viaggio e la data non deve
-- vederla. Non sta nelle fasi (trip_sales, 0108) perché lì c'è una riga solo quando la fase è scelta a mano.
--
-- Da eseguire DOPO la pubblicazione del codice. Prima, la pagina avvisa che manca l'aggiornamento.

create table if not exists public.trip_callbacks (
  trip_id uuid primary key references public.trips (id) on delete cascade,
  owner_id uuid not null default public.my_company() references public.profiles (id) on delete cascade,
  call_on date not null check (call_on between date '2020-01-01' and date '2100-12-31'),
  set_by uuid references public.profiles (id) on delete set null,
  set_at timestamptz not null default now()
);
create index if not exists trip_callbacks_owner_idx on public.trip_callbacks (owner_id);
create index if not exists trip_callbacks_set_by_idx on public.trip_callbacks (set_by) where set_by is not null;

alter table public.trip_callbacks enable row level security;

-- La legge e la cambia solo l'agenzia del viaggio (titolare e colleghi)
drop policy if exists trip_callbacks_all on public.trip_callbacks;
create policy trip_callbacks_all on public.trip_callbacks
  for all to authenticated
  using (owner_id = (select public.my_company()))
  with check (
    owner_id = (select public.my_company())
    and exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = (select public.my_company()))
  );

revoke all on public.trip_callbacks from public, anon, authenticated;
grant select, insert, update, delete on public.trip_callbacks to authenticated;

-- regola della verifica in due passaggi (0097) anche sulla nuova tabella
select public.mfa_apply_rule();
