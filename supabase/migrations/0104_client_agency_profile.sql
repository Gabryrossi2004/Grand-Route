-- 0104 — Il cliente vede della sua agenzia solo i dati che gli servono
--
-- Fino a qui la regola «profiles_select_as_client_trip_owner» (0012, poi 0102) lasciava al cliente collegato leggere
-- l'intera riga del profilo della sua agenzia: email, regole e preferenze interne di Zefiro, pacchetto, codice
-- invito, sospensione, impostazioni delle notifiche…
-- Da qui il cliente legge l'agenzia con my_agency_profiles(): stesse colonne della tabella, ma piene solo quelle
-- che l'area clienti usa (nome, logo, colori, condizioni, telefono d'emergenza) e, delle preferenze di Zefiro, solo
-- quelle che servono allo Zefiro del cliente. Tutto il resto torna vuoto, anche le colonne che verranno aggiunte.
-- Da eseguire DOPO che il nuovo codice è online.

create or replace function public.my_agency_profiles()
returns setof public.profiles
language sql
stable
security definer
set search_path = ''
as $$
  select (jsonb_populate_record(
    null::public.profiles,
    jsonb_build_object(
      'id', p.id,
      'account_type', p.account_type,
      'full_name', p.full_name,
      'agency_name', p.agency_name,
      'logo_url', p.logo_url,
      'logo_shape', p.logo_shape,
      'brand_color', p.brand_color,
      'terms_and_conditions', p.terms_and_conditions,
      'emergency_phone', p.emergency_phone,
      'is_professional', p.is_professional,
      'ai_preferences', coalesce((
        select jsonb_object_agg(e.key, e.value)
        from jsonb_each(coalesce(p.ai_preferences, '{}'::jsonb)) e
        where e.key in ('client_topics', 'client_guide', 'client_zefiro', 'avatar', 'avatar_style', 'tone', 'style', 'emoji')
      ), '{}'::jsonb)
    )
  )).*
  from public.profiles p
  where auth.uid() is not null
    and public.rls_is_client_of(p.id)
    and public.mfa_ok();
$$;

revoke all on function public.my_agency_profiles() from public, anon;
grant execute on function public.my_agency_profiles() to authenticated;

-- Il cliente non legge più la riga intera
drop policy if exists "profiles_select_as_client_trip_owner" on public.profiles;
