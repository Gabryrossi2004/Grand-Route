-- 0098 — Pagina pubblica del viaggio senza dati riservati
--
-- Il problema: per mostrare la pagina pubblica /t/<slug>, la regola «trips_select_published» lasciava leggere a
-- CHIUNQUE (anche senza accesso, con la chiave pubblica che sta nel sito) la riga intera di ogni viaggio pubblicato,
-- di tutte le agenzie: compresi costo netto e commissione (price_net, price_commission) anche quando l'agenzia mostra
-- solo il totale o nessun prezzo, le istruzioni per Zefiro (ai_notes), le note della richiesta del cliente, il codice
-- interno e a chi è assegnata la pratica. Con una sola richiesta all'API si poteva scaricare l'elenco di tutti.
-- Allo stesso modo «profiles_select_published_owner» lasciava leggere a ogni utente registrato (anche un viaggiatore
-- o il cliente di un'altra agenzia) il profilo intero delle agenzie con un viaggio pubblicato: email, telefono di
-- emergenza, regole di Zefiro, codice invito.
--
-- Ora:
--   1. la pagina pubblica legge il viaggio con la funzione public_trip(slug), che restituisce solo ciò che la pagina
--      mostra; il prezzo secondo la scelta dell'agenzia (nessuno, solo totale, oppure costo + commissione) e, per la
--      testata, nome, logo, colore e condizioni dell'agenzia;
--   2. la regola «trips_select_published» non c'è più: la riga di un viaggio la leggono solo l'agenzia e il cliente
--      collegato. Giorni, attività e foto dei viaggi pubblicati restano leggibili come prima (0095);
--   3. il profilo di un'agenzia con viaggi pubblicati resta leggibile ai visitatori senza accesso solo nelle colonne
--      già permesse (0029, 0032, 0034: nome, logo, colore, forma del logo, condizioni), e non più per intero agli
--      utenti registrati.
-- Prova: supabase/tests/run-pglite.cjs (controlli «Pagina pubblica»).

create or replace function public.has_published_trip(p_owner uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.trips t where t.owner_id = p_owner and t.is_published);
$$;
revoke all on function public.has_published_trip(uuid) from public;
grant execute on function public.has_published_trip(uuid) to anon, authenticated, service_role;

drop policy if exists profiles_select_published_owner on public.profiles;
create policy profiles_select_published_owner on public.profiles for select to anon
  using (public.has_published_trip(id));

create or replace function public.public_trip(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', t.id,
    'owner_id', t.owner_id,
    'title', t.title,
    'destination', t.destination,
    'start_date', t.start_date,
    'end_date', t.end_date,
    'cover_image_url', t.cover_image_url,
    'public_slug', t.public_slug,
    'is_published', t.is_published,
    'theme', t.theme,
    'title_color', t.title_color,
    'rate_includes', t.rate_includes,
    'rate_excludes', t.rate_excludes,
    'show_rate_block', t.show_rate_block,
    'itinerary_stage', t.itinerary_stage,
    'itinerary_mode', t.itinerary_mode,
    'price_mode', t.price_mode,
    'price_amount', case when t.price_mode = 'lordo' then t.price_amount end,
    'price_net', case when t.price_mode = 'commissioni' then t.price_net end,
    'price_commission', case when t.price_mode = 'commissioni' then t.price_commission end,
    'agency', jsonb_build_object(
      'agency_name', p.agency_name,
      'logo_url', p.logo_url,
      'terms_and_conditions', p.terms_and_conditions,
      'brand_color', p.brand_color,
      'logo_shape', p.logo_shape
    )
  )
  from public.trips t
  left join public.profiles p on p.id = t.owner_id
  where t.public_slug = p_slug and t.is_published
  limit 1;
$$;
revoke all on function public.public_trip(text) from public;
grant execute on function public.public_trip(text) to anon, authenticated, service_role;

drop policy if exists trips_select_published on public.trips;
