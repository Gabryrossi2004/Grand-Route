-- 0084: le famiglie di fornitori
-- Oltre a guida, autista, struttura (ora «Guide e accompagnatori», «Trasporti», «Dove stare e mangiare») nascono
-- Barche e mare, Cibo e vino, Natura e sport, Cultura e artigianato, Foto e assistenza ai viaggiatori.
-- «esperienze» resta valido per i profili che già esistono. Le specialità e i campi propri di ogni famiglia
-- stanno dentro «kind_data» e nelle etichette: qui servono solo i valori ammessi e i riepiloghi.

alter table public.profiles drop constraint if exists profiles_business_kind_check;
alter table public.profiles
  add constraint profiles_business_kind_check
  check (business_kind is null or business_kind in (
    'agenzia', 'tour_operator', 'dmc', 'guida', 'autista', 'struttura', 'esperienze',
    'barche', 'cibo_vino', 'natura_sport', 'cultura', 'servizi', 'altro'));

alter table public.network_profiles drop constraint if exists network_profiles_kind_check;
alter table public.network_profiles
  add constraint network_profiles_kind_check
  check (kind in (
    'agenzia', 'tour_operator', 'dmc', 'guida', 'autista', 'struttura', 'esperienze',
    'barche', 'cibo_vino', 'natura_sport', 'cultura', 'servizi', 'altro'));

-- Alla registrazione il tipo di attività arriva dai dati di accesso (come prima, con i nuovi valori)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_traveler boolean := coalesce(new.raw_user_meta_data ->> 'account_kind', '') = 'traveler';
  v_kind text := nullif(new.raw_user_meta_data ->> 'business_kind', '');
  v_mode text := case when new.raw_user_meta_data ->> 'account_mode' = 'azienda' then 'azienda' else 'individuale' end;
begin
  if v_kind is null or v_kind not in (
    'agenzia', 'tour_operator', 'dmc', 'guida', 'autista', 'struttura', 'esperienze',
    'barche', 'cibo_vino', 'natura_sport', 'cultura', 'servizi', 'altro') then
    v_kind := null;
  end if;
  insert into public.profiles (id, email, full_name, is_traveler, is_professional, business_kind, account_mode)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    v_traveler,
    not v_traveler,
    case when v_traveler then null else v_kind end,
    -- la squadra è per agenzie, tour operator e DMC (i fornitori restano individuali per ora)
    case when v_traveler or not public.is_trade_kind(v_kind) then 'individuale' else v_mode end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Numeri per la pagina Amministrazione
create or replace function public.admin_overview()
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v jsonb;
begin
  if not public.is_platform_admin() then return null; end if;
  select jsonb_build_object(
    'agenzia',       count(*) filter (where is_professional and not is_traveler and coalesce(business_kind, 'agenzia') = 'agenzia'),
    'tour_operator', count(*) filter (where is_professional and not is_traveler and business_kind = 'tour_operator'),
    'dmc',           count(*) filter (where is_professional and not is_traveler and business_kind = 'dmc'),
    'guida',         count(*) filter (where is_professional and not is_traveler and business_kind = 'guida'),
    'autista',       count(*) filter (where is_professional and not is_traveler and business_kind = 'autista'),
    'struttura',     count(*) filter (where is_professional and not is_traveler and business_kind = 'struttura'),
    'esperienze',    count(*) filter (where is_professional and not is_traveler and business_kind = 'esperienze'),
    'barche',        count(*) filter (where is_professional and not is_traveler and business_kind = 'barche'),
    'cibo_vino',     count(*) filter (where is_professional and not is_traveler and business_kind = 'cibo_vino'),
    'natura_sport',  count(*) filter (where is_professional and not is_traveler and business_kind = 'natura_sport'),
    'cultura',       count(*) filter (where is_professional and not is_traveler and business_kind = 'cultura'),
    'servizi',       count(*) filter (where is_professional and not is_traveler and business_kind = 'servizi'),
    'altro',         count(*) filter (where is_professional and not is_traveler and business_kind = 'altro'),
    'viaggiatori',   count(*) filter (where is_traveler),
    'clienti',       count(*) filter (where not is_professional and not is_traveler),
    'sospesi',       count(*) filter (where suspended_at is not null),
    'nuovi_7_giorni', count(*) filter (where created_at > now() - interval '7 days')
  ) into v from public.profiles;
  v := v || jsonb_build_object('segnalazioni_aperte', (select count(*) from public.community_reports where not handled));
  return v;
end;
$$;

-- Salva i dati di un partner nella rubrica Fornitori di chi li riceve (solo chi usa il gestionale):
-- categoria e descrizione del tipo tengono conto delle nuove famiglie
create or replace function public.network_save_partner(p_owner uuid, p_partner uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  np public.network_profiles%rowtype;
  v_email text;
  v_cat text;
  v_note text;
  v_type text;
begin
  if not public.is_trade_kind(public.network_kind_of(p_owner)) then return; end if;
  select * into np from public.network_profiles where user_id = p_partner;
  if not found then return; end if;
  select email into v_email from public.profiles where id = p_partner;
  v_type := coalesce(np.kind_data ->> 'service_type', np.kind_data ->> 'structure_type', np.kind_data ->> 'auth_type', np.kind_data ->> 'activity_type');
  v_cat := case
    when np.kind = 'struttura' and v_type in ('Ristorante / trattoria (per gruppi)', 'Enoteca / wine bar') then 'ristorazione'
    when np.kind = 'struttura' then 'alloggio'
    when np.kind = 'autista' then 'trasporto'
    when np.kind = 'barche' and v_type = 'Taxi boat e trasferimenti via mare' then 'trasporto'
    when np.kind = 'cibo_vino' then 'ristorazione'
    when np.kind in ('guida', 'esperienze', 'barche', 'natura_sport', 'cultura') then 'attivita'
    else 'altro' end;
  v_note := concat_ws(E'\n',
    'Partner della Rete Grand Route · ' || case np.kind
      when 'agenzia' then 'Agenzia di viaggi' when 'tour_operator' then 'Tour operator' when 'dmc' then 'Agenzia locale (DMC)'
      when 'guida' then 'Guide e accompagnatori' when 'autista' then 'Trasporti' when 'struttura' then 'Dove stare e mangiare'
      when 'esperienze' then 'Esperienze e attività' when 'barche' then 'Barche e mare' when 'cibo_vino' then 'Cibo e vino'
      when 'natura_sport' then 'Natura e sport' when 'cultura' then 'Cultura e artigianato'
      when 'servizi' then 'Foto e assistenza ai viaggiatori' else 'Fornitore' end
      || case when v_type is not null then ' (' || v_type || ')' else '' end,
    'Indirizzo: ' || np.address || ', ' || coalesce(np.postal_code || ' ', '') || np.city || ' (' || np.country || ')',
    'Partita IVA: ' || np.vat_number,
    case when np.pec is not null then 'PEC: ' || np.pec end,
    case when np.sdi_code is not null then 'Codice SDI: ' || np.sdi_code end,
    case when np.website is not null then 'Sito: ' || np.website end,
    case when cardinality(np.languages) > 0 then 'Lingue: ' || array_to_string(np.languages, ', ') end,
    'Scheda nella Rete: /rete/' || p_partner::text
  );
  insert into public.suppliers (owner_id, full_name, category, email, phone, notes, countries, network_user_id)
  values (p_owner, np.business_name, v_cat, v_email, np.phone, v_note, np.countries_served, p_partner)
  on conflict (owner_id, network_user_id) where network_user_id is not null
  do update set full_name = excluded.full_name, category = excluded.category, email = excluded.email, phone = excluded.phone,
                notes = excluded.notes, countries = excluded.countries;
end;
$$;
revoke all on function public.network_save_partner(uuid, uuid) from public, anon, authenticated;

-- ============================================================
-- Scheda «in breve» visibile agli altri professionisti
-- ============================================================
-- I dati descrittivi del servizio (capienza, periodo, difficoltà, cosa si assaggia…) si vedono nella scheda;
-- licenze, polizze, autorizzazioni e numeri di registrazione NON escono mai: l'elenco qui sotto è chiuso,
-- un campo nuovo resta riservato finché non lo si aggiunge a mano.
create or replace function public.network_public_keys()
returns text[]
language sql
immutable
as $$
  select array[
    'service_type', 'auth_type', 'structure_type', 'activity_type', 'other_service',
    'vehicle_types', 'max_seats', 'vehicles_count', 'extras',
    'boat_types', 'boats_count', 'max_guests', 'cabins', 'departure_port', 'crew', 'rental_unit', 'weather',
    'activity_area', 'venue', 'offer', 'group_min', 'group_max', 'duration', 'season', 'diets', 'suitable',
    'difficulty', 'min_age', 'equipment',
    'craft', 'offers', 'highlights', 'hours',
    'structure_location', 'category', 'rooms', 'seats', 'cuisine', 'group_services',
    'portfolio', 'photo_styles', 'deliverables', 'shoot_duration', 'airports', 'assist', 'pax_max', 'language_pairs',
    'years_active', 'association'
  ]::text[];
$$;

create or replace function public.network_public_facts(p_data jsonb)
returns jsonb
language sql
immutable
as $$
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb)
  from jsonb_each(coalesce(p_data, '{}'::jsonb)) e
  where e.key = any (public.network_public_keys());
$$;

-- Cambiare i dati descrittivi (periodo, capienza, cosa offri…) non rimanda il profilo in verifica:
-- ci torna chi cambia identità, tipo, licenze, autorizzazioni o assicurazioni.
create or replace function public.network_profiles_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();
  if public.is_platform_admin() then
    if new.status = 'verificato' and old.status is distinct from 'verificato' then
      new.verified_at := now();
    end if;
    return new;
  end if;
  new.verified_at := old.verified_at;
  new.subscription_until := old.subscription_until;
  new.status_note := old.status_note;
  new.status := old.status;
  if old.status = 'verificato'
     and (new.business_name, new.vat_number, new.country, new.kind, new.kind_data - public.network_public_keys())
         is distinct from (old.business_name, old.vat_number, old.country, old.kind, old.kind_data - public.network_public_keys()) then
    new.status := 'in_verifica';
  elsif old.status in ('bozza', 'rifiutato') then
    new.status := 'in_verifica';
  end if;
  return new;
end;
$$;

-- La scheda restituisce anche i dati descrittivi («facts»)
drop function if exists public.network_get(uuid);
create or replace function public.network_get(p_user uuid)
returns table (
  user_id uuid, kind text, business_name text, city text, country text,
  countries_served text[], languages text[], specialties text[], description text, website text,
  rating_pos int, rating_neg int, rating_total int,
  cover_path text, logo_path text, tagline text, brand_color text, gallery text[], facts jsonb
)
language sql
security definer
set search_path = public
stable
as $$
  select n.user_id, n.kind, n.business_name, n.city, n.country,
         n.countries_served, n.languages, n.specialties, n.description, n.website,
         case when r.total >= 3 then r.pos::int end,
         case when r.total >= 3 then r.neg::int end,
         r.total::int,
         n.cover_path, n.logo_path, n.tagline, n.brand_color, n.gallery,
         public.network_public_facts(n.kind_data)
  from public.network_profiles n
  left join lateral (
    select count(*) filter (where v.positive) as pos, count(*) filter (where not v.positive) as neg, count(*) as total
    from public.network_reviews v where v.reviewed_user = n.user_id
  ) r on true
  where n.user_id = p_user
    and public.network_has_access(auth.uid())
    and n.status = 'verificato' and n.listed
    and (not coalesce((select s.billing_enabled from public.network_settings s limit 1), false) or n.subscription_until >= current_date);
$$;
revoke all on function public.network_get(uuid) from public, anon;
grant execute on function public.network_get(uuid) to authenticated;
revoke all on function public.network_public_facts(jsonb) from public, anon;
revoke all on function public.network_public_keys() from public, anon;
