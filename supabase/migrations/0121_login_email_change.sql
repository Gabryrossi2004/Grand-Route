-- 0121 · L'email del profilo segue l'email di accesso
--
-- Da «Sicurezza e accesso» ora si può cambiare l'email con cui si entra. Il cambio vale solo dopo la conferma dal link ricevuto
-- per email. Il profilo ne tiene una copia, usata per le risposte dei clienti e dei fornitori, per gli avvisi e per i contatti
-- accettati nella Rete: qui si aggiorna da sola, così il vecchio indirizzo non resta in giro.
-- L'email del profilo continua a non potersi cambiare a mano (0106).
--
-- Si può eseguire più volte. Da eseguire DOPO la pubblicazione del codice e PRIMA di cambiare la prima email.

create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;
revoke all on function public.sync_profile_email() from public, anon, authenticated;
grant execute on function public.sync_profile_email() to supabase_auth_admin;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.sync_profile_email();

-- chi l'avesse già cambiata prima di questa migrazione
update public.profiles p set email = u.email
from auth.users u
where u.id = p.id and u.email is not null and p.email is distinct from u.email;

-- quante persone hanno l'email del profilo diversa da quella di accesso: deve rispondere 0
select count(*) as email_diverse
from public.profiles p join auth.users u on u.id = p.id
where p.email is distinct from u.email;
