-- Due clienti della stessa agenzia con la stessa email (capita in famiglia, e più spesso ora che si importano da Excel).
-- All'accesso, claim_client_profiles() collegava all'account TUTTE le schede con quell'email: con due schede nella stessa
-- agenzia la regola «un solo collegamento per agenzia» (clients_owner_user_unique) bloccava tutto e il cliente non vedeva
-- nessun viaggio. Ora per ogni agenzia si collega una sola scheda: prima quella che ha già dei viaggi, poi la più vecchia.
-- Si può eseguire più volte.

create or replace function public.claim_client_profiles()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.clients
  set user_id = auth.uid()
  where id in (
    select distinct on (c.owner_id) c.id
    from public.clients c
    where c.user_id is null
      and c.email is not null
      and lower(c.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and not exists (select 1 from public.clients d where d.owner_id = c.owner_id and d.user_id = auth.uid())
    order by c.owner_id,
             exists (select 1 from public.trips t where t.client_id = c.id) desc,
             c.created_at,
             c.id
  );
end;
$$;

revoke all on function public.claim_client_profiles() from public, anon;
grant execute on function public.claim_client_profiles() to authenticated;
