-- 0102 · Il cliente non legge più i dati interni del viaggio
--
-- Prima: il cliente collegato a un viaggio leggeva dall'API la riga intera della tabella trips, compresi i campi
-- che l'agenzia usa solo per sé: note per Zefiro (ai_notes), note della richiesta, budget, chi lo segue, e i
-- prezzi della modalità non scelta (costo netto e commissione quando il prezzo mostrato è il lordo o nessuno).
--
-- Ora: niente più lettura diretta della tabella per il cliente. Legge i suoi viaggi con client_trips(), che dà
-- le stesse colonne ma con i campi interni vuoti. Costo netto e commissione restano solo se l'agenzia ha scelto
-- di mostrarli (modalità «commissioni»), il prezzo lordo solo in modalità «lordo».
-- Le altre regole che passavano dalla riga del viaggio (scadenze di incasso, profilo dell'agenzia) ora usano
-- funzioni che controllano il collegamento senza aprire la riga.
--
-- Da eseguire DOPO la pubblicazione del codice che usa client_trips() (il codice funziona anche prima).

-- 1. I viaggi del cliente, con i campi interni vuoti
create or replace function public.client_trips()
returns setof public.trips
language sql
stable
security definer
set search_path = ''
as $$
  select (jsonb_populate_record(
    null::public.trips,
    (to_jsonb(t) - array['ai_notes', 'client_request_notes', 'budget_eur', 'assigned_to', 'price_amount', 'price_net', 'price_commission'])
    || jsonb_build_object(
      'price_amount', case when t.price_mode = 'lordo' then t.price_amount end,
      'price_net', case when t.price_mode = 'commissioni' then t.price_net end,
      'price_commission', case when t.price_mode = 'commissioni' then t.price_commission end
    )
  )).*
  from public.trips t
  join public.clients c on c.id = t.client_id
  where auth.uid() is not null
    and c.user_id = auth.uid()
    and public.mfa_ok();
$$;

revoke all on function public.client_trips() from public, anon;
grant execute on function public.client_trips() to authenticated;

-- 2. È cliente di un viaggio di questa agenzia? (senza leggere la riga del viaggio)
create or replace function public.rls_is_client_of(p_owner uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.trips t
    join public.clients c on c.id = t.client_id
    where t.owner_id = p_owner and c.user_id = auth.uid()
  );
$$;

revoke all on function public.rls_is_client_of(uuid) from public, anon;
grant execute on function public.rls_is_client_of(uuid) to authenticated;

-- 3. Le regole che passavano dalla riga del viaggio (solo per chi è collegato: i visitatori non hanno clienti)
drop policy if exists "trip_payments_select_as_client" on public.trip_payments;
create policy "trip_payments_select_as_client" on public.trip_payments
  for select to authenticated using (direction = 'incasso' and public.is_trip_client(trip_id));

drop policy if exists "profiles_select_as_client_trip_owner" on public.profiles;
create policy "profiles_select_as_client_trip_owner" on public.profiles
  for select to authenticated using (public.rls_is_client_of(id));

-- 4. Il cliente non legge più la tabella dei viaggi direttamente
drop policy if exists "trips_select_as_client" on public.trips;
