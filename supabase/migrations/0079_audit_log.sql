-- Team, fase 2d: registro delle modifiche («chi ha cambiato cosa e quando»).
-- Si compila da solo, con dei trigger, per le agenzie con un team: viaggi, attività, servizi, pagamenti, documenti,
-- clienti, fornitori, operativo e cambi di ruolo nel team. Per i dati personali dei clienti e per i contatti dei fornitori
-- si registra solo QUALE campo è cambiato, non il valore. Le modifiche ripetute dalla stessa persona sullo stesso elemento
-- entro 10 minuti diventano una riga sola; le creazioni e le cancellazioni ravvicinate (es. un itinerario di 30 attività)
-- si raggruppano. Si conservano 12 mesi. Il registro completo lo leggono i titolari; la cronologia di un viaggio, tutto il team.
-- Richiede la 0075.

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  company_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_name text not null default '',
  entity text not null check (entity in ('viaggio', 'attivita', 'servizio', 'pagamento', 'documento', 'cliente', 'fornitore', 'operativo', 'team')),
  entity_id uuid,
  trip_id uuid,
  trip_title text,
  action text not null check (action in ('crea', 'modifica', 'elimina')),
  title text not null default '',
  changes jsonb not null default '{}'::jsonb,
  items jsonb not null default '[]'::jsonb,
  cnt integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists audit_log_company_idx on public.audit_log (company_id, updated_at desc);
create index if not exists audit_log_trip_idx on public.audit_log (trip_id, updated_at desc);
alter table public.audit_log enable row level security;
drop policy if exists audit_log_select on public.audit_log;
create policy audit_log_select on public.audit_log for select to authenticated
  using (company_id = public.my_company() and public.my_team_role() = 'titolare');

-- Valore leggibile: i collegamenti (cliente, fornitore, persona) diventano il nome
create or replace function public.audit_value(p_key text, p_value text)
returns text language plpgsql stable security definer set search_path = public as $$
declare
  v text;
begin
  if p_value is null or p_value = '' then return null; end if;
  if p_key = 'client_id' and p_value ~ '^[0-9a-f-]{36}$' then
    select c.full_name into v from public.clients c where c.id = p_value::uuid;
  elsif p_key = 'supplier_id' and p_value ~ '^[0-9a-f-]{36}$' then
    select s.full_name into v from public.suppliers s where s.id = p_value::uuid;
  elsif p_key = 'assigned_to' and p_value ~ '^[0-9a-f-]{36}$' then
    select coalesce(nullif(trim(p.full_name), ''), split_part(p.email, '@', 1)) into v from public.profiles p where p.id = p_value::uuid;
  end if;
  return left(coalesce(v, p_value), 120);
end;
$$;

create or replace function public.audit_row()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_entity text := tg_argv[0];
  v_names boolean := coalesce(tg_argv[1], '') = 'names';
  v_actor uuid := auth.uid();
  v_row jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_old jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) end;
  v_action text := case tg_op when 'INSERT' then 'crea' when 'UPDATE' then 'modifica' else 'elimina' end;
  v_fields jsonb;
  v_company uuid;
  v_trip uuid;
  v_trip_title text;
  v_title text;
  v_id uuid;
  v_changes jsonb := '{}'::jsonb;
  v_merged jsonb;
  v_log public.audit_log%rowtype;
  v_actor_name text;
  v_actor_id uuid := v_actor;
  k text;
  v_label text;
  v_o text;
  v_n text;
begin
  if v_actor is null then return null; end if;
  v_id := coalesce(v_row ->> 'id', v_row ->> 'user_id')::uuid;

  -- a quale azienda appartiene, e a quale viaggio
  if v_entity = 'viaggio' then
    v_company := (v_row ->> 'owner_id')::uuid; v_trip := v_id; v_title := v_row ->> 'title'; v_trip_title := v_title;
  elsif v_entity in ('cliente', 'fornitore') then
    v_company := (v_row ->> 'owner_id')::uuid; v_title := coalesce(v_row ->> 'full_name', '');
  elsif v_entity = 'operativo' then
    v_company := (v_row ->> 'owner_id')::uuid; v_trip := (v_row ->> 'trip_id')::uuid;
    v_title := coalesce(nullif(v_row ->> 'service', ''), nullif(v_row ->> 'client', ''), 'Riga');
  elsif v_entity = 'attivita' then
    select t.owner_id, t.id, t.title into v_company, v_trip, v_trip_title
    from public.trip_days d join public.trips t on t.id = d.trip_id where d.id = (v_row ->> 'trip_day_id')::uuid;
    v_title := coalesce(v_row ->> 'title', '');
  elsif v_entity in ('servizio', 'pagamento', 'documento') then
    v_trip := (v_row ->> 'trip_id')::uuid;
    select t.owner_id, t.title into v_company, v_trip_title from public.trips t where t.id = v_trip;
    v_title := case v_entity when 'servizio' then coalesce(v_row ->> 'title', '') when 'documento' then coalesce(v_row ->> 'file_name', '')
                else coalesce(v_row ->> 'amount', '') || ' €' end;
  elsif v_entity = 'team' then
    v_company := (v_row ->> 'company_id')::uuid;
    select coalesce(nullif(trim(p.full_name), ''), p.email) into v_title from public.profiles p where p.id = v_id;
    v_title := coalesce(v_title, 'Collega');
  end if;
  if v_company is null or not public.team_has_members(v_company) then return null; end if;
  if v_trip is not null and v_trip_title is null then
    select t.title into v_trip_title from public.trips t where t.id = v_trip;
  end if;

  -- chi è: un collega, oppure qualcuno di fuori dell'azienda (es. il cliente che approva l'itinerario)
  if public.team_company_of(v_actor) is distinct from v_company then
    v_actor_id := null; v_actor_name := 'Cliente o utente esterno';
  else
    select coalesce(nullif(trim(p.full_name), ''), split_part(p.email, '@', 1), 'Collega') into v_actor_name from public.profiles p where p.id = v_actor;
  end if;

  -- quali campi interessano, con il nome da mostrare
  v_fields := case v_entity
    when 'viaggio' then '{"title":"Titolo","destination":"Destinazione","start_date":"Partenza","end_date":"Rientro","client_id":"Cliente","itinerary_stage":"Stadio dell''itinerario","assigned_to":"Lo segue","is_published":"Pubblicato","price_amount":"Prezzo","price_net":"Netto","price_commission":"Commissione","budget_eur":"Budget","code":"Codice","approval_status":"Approvazione del cliente"}'
    when 'attivita' then '{"title":"Titolo","start_time":"Orario","location":"Luogo","description":"Descrizione"}'
    when 'servizio' then '{"title":"Servizio","status":"Stato","supplier_id":"Fornitore","net_cost":"Costo netto","sell_price":"Prezzo di vendita","confirmation_number":"Numero di conferma","notes":"Note"}'
    when 'pagamento' then '{"direction":"Tipo","amount":"Importo","due_date":"Scadenza","paid_date":"Pagato il"}'
    when 'documento' then '{"file_name":"Nome del file","visible_to_client":"Visibile al cliente"}'
    when 'cliente' then '{"full_name":"Nome","email":"Email","phone":"Telefono","notes":"Note","date_of_birth":"Data di nascita","place_of_birth":"Luogo di nascita","nationality":"Nazionalità","fiscal_code":"Codice fiscale","residence_address":"Residenza","id_card_number":"Carta d''identità","id_card_expiry":"Scadenza carta d''identità","passport_number":"Passaporto","passport_expiry":"Scadenza passaporto"}'
    when 'fornitore' then '{"full_name":"Nome","category":"Categoria","email":"Email","phone":"Telefono","notes":"Note","countries":"Paesi","regions":"Regioni"}'
    when 'operativo' then '{"service_date":"Data","client":"Cliente","agent":"Agente","supplier":"Fornitore","supplier_contact":"Contatto del fornitore","pax":"Persone","service":"Servizio","meeting_time":"Orario","meeting_point":"Punto d''incontro","notes":"Note","responsible":"Responsabile","status":"Stato"}'
    else '{"role":"Ruolo"}'
  end::jsonb;

  if tg_op = 'UPDATE' then
    for k, v_label in select * from jsonb_each_text(v_fields) loop
      if (v_row -> k) is distinct from (v_old -> k) then
        if v_names then
          v_changes := v_changes || jsonb_build_object(v_label, '{}'::jsonb);
        else
          v_changes := v_changes || jsonb_build_object(v_label, jsonb_build_object(
            'o', public.audit_value(k, v_old ->> k), 'n', public.audit_value(k, v_row ->> k)));
        end if;
      end if;
    end loop;
    if v_changes = '{}'::jsonb then return null; end if;

    -- la stessa persona sullo stesso elemento entro 10 minuti: una riga sola, con il valore di partenza originale
    select * into v_log from public.audit_log
    where company_id = v_company and actor_id is not distinct from v_actor_id and entity = v_entity and entity_id = v_id
      and action = 'modifica' and updated_at > now() - interval '10 minutes'
    order by id desc limit 1;
    if found then
      v_merged := v_log.changes;
      for k in select jsonb_object_keys(v_changes) loop
        if not v_names and v_merged ? k then
          v_merged := jsonb_set(v_merged, array[k], jsonb_build_object('o', v_merged -> k -> 'o', 'n', v_changes -> k -> 'n'));
        else
          v_merged := v_merged || jsonb_build_object(k, v_changes -> k);
        end if;
        v_o := v_merged -> k ->> 'o'; v_n := v_merged -> k ->> 'n';
        if not v_names and v_o is not distinct from v_n then v_merged := v_merged - k; end if;
      end loop;
      if v_merged = '{}'::jsonb then
        delete from public.audit_log where id = v_log.id;
      else
        update public.audit_log set changes = v_merged, title = v_title, trip_title = coalesce(v_trip_title, trip_title), updated_at = now() where id = v_log.id;
      end if;
      return null;
    end if;
    insert into public.audit_log (company_id, actor_id, actor_name, entity, entity_id, trip_id, trip_title, action, title, changes, items)
    values (v_company, v_actor_id, v_actor_name, v_entity, v_id, v_trip, v_trip_title, 'modifica', v_title, v_changes, '[]'::jsonb);
  else
    -- creazioni e cancellazioni: quelle ravvicinate della stessa persona nello stesso viaggio si raggruppano
    if v_entity in ('attivita', 'servizio', 'pagamento', 'documento', 'operativo') then
      select * into v_log from public.audit_log
      where company_id = v_company and actor_id is not distinct from v_actor_id and entity = v_entity and trip_id is not distinct from v_trip
        and action = v_action and updated_at > now() - interval '10 minutes'
      order by id desc limit 1;
      if found then
        update public.audit_log set cnt = cnt + 1,
          items = case when jsonb_array_length(items) < 8 then items || to_jsonb(v_title) else items end,
          updated_at = now()
        where id = v_log.id;
        return null;
      end if;
    end if;
    insert into public.audit_log (company_id, actor_id, actor_name, entity, entity_id, trip_id, trip_title, action, title, changes, items)
    values (v_company, v_actor_id, v_actor_name, v_entity, v_id, v_trip, v_trip_title, v_action, v_title, '{}'::jsonb, jsonb_build_array(v_title));
  end if;

  -- si conservano 12 mesi (pulizia ogni tanto, senza un'attività programmata)
  if random() < 0.01 then
    delete from public.audit_log where company_id = v_company and updated_at < now() - interval '12 months';
  end if;
  return null;
end;
$$;

drop trigger if exists audit_trips on public.trips;
create trigger audit_trips after insert or update or delete on public.trips for each row execute function public.audit_row('viaggio');
drop trigger if exists audit_activities on public.activities;
create trigger audit_activities after insert or update or delete on public.activities for each row execute function public.audit_row('attivita');
drop trigger if exists audit_trip_services on public.trip_services;
create trigger audit_trip_services after insert or update or delete on public.trip_services for each row execute function public.audit_row('servizio');
drop trigger if exists audit_trip_payments on public.trip_payments;
create trigger audit_trip_payments after insert or update or delete on public.trip_payments for each row execute function public.audit_row('pagamento');
drop trigger if exists audit_documents on public.documents;
create trigger audit_documents after insert or update or delete on public.documents for each row execute function public.audit_row('documento');
drop trigger if exists audit_clients on public.clients;
create trigger audit_clients after insert or update or delete on public.clients for each row execute function public.audit_row('cliente', 'names');
drop trigger if exists audit_suppliers on public.suppliers;
create trigger audit_suppliers after insert or update or delete on public.suppliers for each row execute function public.audit_row('fornitore', 'names');
drop trigger if exists audit_ops_rows on public.ops_rows;
create trigger audit_ops_rows after insert or update or delete on public.ops_rows for each row execute function public.audit_row('operativo');
drop trigger if exists audit_team_members on public.team_members;
create trigger audit_team_members after insert or update or delete on public.team_members for each row execute function public.audit_row('team');

-- Cronologia di un viaggio: la leggono tutti i colleghi (in un'emergenza serve sapere chi ha cambiato cosa)
create or replace function public.audit_trip_list(p_trip uuid, p_limit integer default 50)
returns table(id bigint, updated_at timestamptz, actor_name text, entity text, action text, title text, changes jsonb, items jsonb, cnt integer)
language sql stable security definer set search_path = public as $$
  select a.id, a.updated_at, a.actor_name, a.entity, a.action, a.title, a.changes, a.items, a.cnt
  from public.audit_log a
  where a.trip_id = p_trip and a.company_id = public.my_company() and auth.uid() is not null
  order by a.updated_at desc, a.id desc
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;

revoke execute on function public.audit_row() from public, anon, authenticated;
revoke execute on function public.audit_value(text, text) from public, anon, authenticated;
revoke execute on function public.audit_trip_list(uuid, integer) from public, anon;
grant execute on function public.audit_trip_list(uuid, integer) to authenticated;
