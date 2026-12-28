-- 0114 · Budget del cliente e totale della pratica
--
-- Per ogni viaggio: il budget del cliente (in tutto o a persona) e il conto interno con netto, lordo e commissione.
-- È una tabella a parte, e non delle colonne dei viaggi, perché il cliente legge il suo viaggio e queste cifre non deve
-- vederle. Quello che il cliente vede resta nei campi price_* del viaggio, come prima.
--
-- Da eseguire DOPO la pubblicazione del codice. Prima, il riquadro avvisa che manca l'aggiornamento.

create table if not exists public.trip_money (
  trip_id uuid primary key references public.trips (id) on delete cascade,
  owner_id uuid not null default public.my_company() references public.profiles (id) on delete cascade,
  budget numeric(12, 2) check (budget between 0 and 9999999.99),
  budget_people integer check (budget_people between 1 and 999), -- vuoto = il budget è in tutto; se c'è, è a persona
  net numeric(12, 2) check (net between 0 and 9999999.99),
  gross numeric(12, 2) check (gross between 0 and 9999999.99),
  pct numeric(16, 2),
  calc text not null default 'pct' check (calc in ('net', 'gross', 'pct')), -- quale dei tre è calcolato dagli altri due
  updated_at timestamptz not null default now()
);
create index if not exists trip_money_owner_idx on public.trip_money (owner_id);

alter table public.trip_money enable row level security;

-- La legge e la cambia solo l'agenzia del viaggio (titolare e colleghi)
drop policy if exists trip_money_all on public.trip_money;
create policy trip_money_all on public.trip_money
  for all to authenticated
  using (owner_id = (select public.my_company()))
  with check (
    owner_id = (select public.my_company())
    and exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = (select public.my_company()))
  );

revoke all on public.trip_money from public, anon, authenticated;
grant select, insert, update, delete on public.trip_money to authenticated;

-- Con un team, il registro delle modifiche (0079) dice anche chi ha cambiato budget e totale
create or replace function public.audit_trip_money()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_actor uuid := auth.uid();
  v_old jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  v_new jsonb := to_jsonb(new);
  v_changes jsonb := '{}'::jsonb;
  v_log public.audit_log%rowtype;
  v_title text;
  v_name text;
  k text;
  v_label text;
begin
  if v_actor is null or not public.team_has_members(new.owner_id) then return null; end if;
  for k, v_label in select * from jsonb_each_text('{"budget":"Budget del cliente","budget_people":"Persone del budget","net":"Netto","gross":"Totale della pratica"}'::jsonb) loop
    if (v_new ->> k) is distinct from (v_old ->> k) then
      v_changes := v_changes || jsonb_build_object(v_label, jsonb_build_object('o', v_old ->> k, 'n', v_new ->> k));
    end if;
  end loop;
  if v_changes = '{}'::jsonb then return null; end if;

  -- la stessa persona sullo stesso viaggio entro 10 minuti: una riga sola, con il valore di partenza originale
  select * into v_log from public.audit_log
  where company_id = new.owner_id and actor_id = v_actor and entity = 'viaggio' and entity_id = new.trip_id
    and action = 'modifica' and updated_at > now() - interval '10 minutes'
  order by id desc limit 1;
  if found then
    for k in select jsonb_object_keys(v_changes) loop
      if v_log.changes ? k then
        v_changes := jsonb_set(v_changes, array[k, 'o'], coalesce(v_log.changes -> k -> 'o', 'null'::jsonb));
      end if;
    end loop;
    update public.audit_log set changes = v_log.changes || v_changes, updated_at = now() where id = v_log.id;
    return null;
  end if;

  select t.title into v_title from public.trips t where t.id = new.trip_id;
  select coalesce(nullif(trim(p.full_name), ''), split_part(p.email, '@', 1), 'Collega') into v_name from public.profiles p where p.id = v_actor;
  insert into public.audit_log (company_id, actor_id, actor_name, entity, entity_id, trip_id, trip_title, action, title, changes)
  values (new.owner_id, v_actor, coalesce(v_name, 'Collega'), 'viaggio', new.trip_id, new.trip_id, v_title, 'modifica', coalesce(v_title, ''), v_changes);
  return null;
end;
$$;
revoke all on function public.audit_trip_money() from public, anon, authenticated;

drop trigger if exists audit_trip_money on public.trip_money;
create trigger audit_trip_money after insert or update on public.trip_money for each row execute function public.audit_trip_money();

-- regola della verifica in due passaggi (0097) anche sulla nuova tabella
select public.mfa_apply_rule();
