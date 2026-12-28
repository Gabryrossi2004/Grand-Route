-- 0115 · Contatti della carta intestata anche sulle stampe dei clienti
--
-- Il titolare scrive in Impostazioni → Carta intestata le righe da stampare sotto il nome dell'agenzia (indirizzo, telefono,
-- email, partita IVA). Stanno in profiles.ai_preferences -> 'print_contacts'. Il cliente però il profilo dell'agenzia non lo legge:
-- questa funzione gli dà solo quel testo, che l'agenzia ha scritto apposta per essere stampato.
--
-- Da eseguire DOPO la pubblicazione del codice. Prima, le stampe dei clienti escono con logo e nome, senza contatti.

create or replace function public.agency_print_contacts(p_owner uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select left(p.ai_preferences ->> 'print_contacts', 300) from public.profiles p where p.id = p_owner and p.suspended_at is null;
$$;
revoke all on function public.agency_print_contacts(uuid) from public;
grant execute on function public.agency_print_contacts(uuid) to anon, authenticated, service_role;

-- Quando l'amministrazione chiude un account (0092) spariscono anche questi contatti
create or replace function public.clear_closed_account_contacts()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.ai_preferences := coalesce(new.ai_preferences, '{}'::jsonb) - 'print_contacts';
  return new;
end;
$$;
revoke all on function public.clear_closed_account_contacts() from public, anon, authenticated;

drop trigger if exists clear_closed_account_contacts on public.profiles;
create trigger clear_closed_account_contacts before update of email on public.profiles
  for each row when (new.email like 'eliminato+%@deleted.grandroute.invalid')
  execute function public.clear_closed_account_contacts();

-- quante funzioni servono a questa versione: deve rispondere 1
select count(*) as carta_intestata from pg_proc where proname = 'agency_print_contacts' and pronamespace = 'public'::regnamespace;
