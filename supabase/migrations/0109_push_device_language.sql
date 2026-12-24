-- Notifiche automatiche nella lingua di chi le riceve (partenza, benvenuto, rientro, diario della sera, auguri, convenzioni, offerte).
-- Dice SOLO se un dispositivo vuole l'italiano o l'inglese: non dice di chi è, né altri dati.
-- Senza questa migrazione il sito continua a funzionare e le notifiche escono tutte in italiano. Si può eseguire più volte.

create or replace function public.push_langs(p_endpoints text[], p_secret text default null)
returns table (endpoint text, lang text)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  -- come ui_langs (0094): un utente collegato o i lavori automatici con il loro segreto
  if auth.uid() is null
     and (p_secret is null or p_secret is distinct from (select value from public.app_secrets where key = 'cron_secret')) then
    raise exception 'not allowed';
  end if;
  return query
    select s.endpoint, case when p.ai_preferences ->> 'ui_lang' = 'en' then 'en' else 'it' end
    from public.push_subscriptions s
    join public.profiles p on p.id = s.profile_id
    where s.endpoint = any (p_endpoints[1:500]);
end;
$$;

revoke all on function public.push_langs(text[], text) from public;
grant execute on function public.push_langs(text[], text) to anon, authenticated;
