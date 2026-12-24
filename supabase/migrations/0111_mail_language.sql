-- 0111 · L'email «Password dimenticata» nella lingua della pagina da cui si chiede
--
-- Le email dell'account scelgono la lingua da «mail_en», segnato nell'account. Chi chiede una nuova password non è ancora
-- entrato, quindi il sito non poteva aggiornarlo: l'email usciva nella lingua dell'ultima volta. Ora il server del sito,
-- con il segreto dei lavori automatici, segna la lingua della pagina subito prima di chiedere l'email.
-- Non dice se l'indirizzo esiste. Da eseguire DOPO la pubblicazione del codice (prima, l'email resta com'è oggi).

create or replace function public.set_mail_lang(p_secret text, p_email text, p_lang text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_secret is null or p_secret is distinct from (select value from public.app_secrets where key = 'cron_secret') then
    raise exception 'not allowed';
  end if;
  update auth.users u
  set raw_user_meta_data = coalesce(u.raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('mail_en', p_lang = 'en')
  where u.email = lower(trim(p_email))
    and (u.raw_user_meta_data -> 'mail_en') is distinct from to_jsonb(p_lang = 'en')
    and (p_lang = 'en' or u.raw_user_meta_data ? 'mail_en'); -- l'italiano è già la lingua di chi non ha niente di segnato
end;
$$;

revoke all on function public.set_mail_lang(text, text, text) from public;
grant execute on function public.set_mail_lang(text, text, text) to anon, authenticated;
