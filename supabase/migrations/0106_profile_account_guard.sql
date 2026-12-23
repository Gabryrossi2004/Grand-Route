-- Il tipo di account non si cambia da soli.
-- Ogni utente può aggiornare la propria riga di profiles (nome, preferenze, notifiche…), ma la stessa regola gli
-- lasciava cambiare, chiamando il database direttamente, anche: il tipo di account (da cliente o viaggiatore a
-- professionista, saltando l'invito alla registrazione), la data di iscrizione (che decide il mese di Plus in regalo),
-- l'email usata per gli avvisi e il codice invito.
-- Il sito non lo fa mai: quei campi li scrivono solo la registrazione e le funzioni del database (mark_current_user_as_client,
-- set_account_mode, amministrazione), che girano con un altro ruolo e continuano a funzionare come prima.
-- Come per la sospensione (0062), il valore resta quello di prima, senza errori.
-- Si può eseguire più volte.

create or replace function public.profiles_account_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.id := old.id;
    new.email := old.email;
    new.created_at := old.created_at;
    new.is_professional := old.is_professional;
    new.is_traveler := old.is_traveler;
    new.account_mode := old.account_mode;
    new.referral_code := old.referral_code;
  end if;
  return new;
end;
$$;

revoke all on function public.profiles_account_guard() from public, anon, authenticated;

drop trigger if exists profiles_account_guard_trg on public.profiles;
create trigger profiles_account_guard_trg
  before update on public.profiles
  for each row execute function public.profiles_account_guard();
