-- Lingua del gestionale dei destinatari (italiano o inglese), per scrivere email e notifiche automatiche
-- nella lingua che ognuno ha scelto. Restituisce SOLO "it" o "en": nessun altro dato del profilo.
-- Senza questa migrazione il sito continua a funzionare e scrive tutto in italiano.

-- Per una lista di persone: dagli avvisi del sito (utente collegato) o dai lavori automatici (segreto del cron)
create or replace function public.ui_langs(p_users uuid[], p_secret text default null)
returns table (user_id uuid, lang text)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if auth.uid() is null
     and (p_secret is null or p_secret <> (select value from public.app_secrets where key = 'cron_secret')) then
    raise exception 'not allowed';
  end if;
  return query
    select p.id, case when p.ai_preferences ->> 'ui_lang' = 'en' then 'en' else 'it' end
    from public.profiles p
    where p.id = any (p_users[1:50]);
end;
$$;

-- Per l'altra parte di un ordine o di una fattura (come network_party_email)
create or replace function public.network_party_lang(p_order uuid, p_invoice uuid)
returns text
language sql
security definer
set search_path = public
stable
as $$
  select case when p.ai_preferences ->> 'ui_lang' = 'en' then 'en' else 'it' end
  from public.profiles p
  where p.id = public.network_counterpart_of(p_order, p_invoice);
$$;

revoke all on function public.ui_langs(uuid[], text) from public;
grant execute on function public.ui_langs(uuid[], text) to anon, authenticated;
revoke all on function public.network_party_lang(uuid, uuid) from public, anon;
grant execute on function public.network_party_lang(uuid, uuid) to authenticated;
