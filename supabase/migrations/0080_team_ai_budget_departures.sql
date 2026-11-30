-- Team, fase 2e: budget di Zefiro dell'agenzia e avviso di partenza a chi segue il viaggio.
--  * Il budget giornaliero di Zefiro è dell'agenzia: tutte le persone del team vedono (e quindi sommano) i consumi di tutti.
--    I limiti di richieste all'ora e al giorno restano per persona (servono contro gli abusi).
--  * L'avviso «il viaggio parte tra 3 giorni» arriva a chi segue il viaggio (o al suo sostituto in ferie); se non lo
--    segue nessuno, ai titolari. Prima arrivava solo a chi aveva aperto l'account.
-- Richiede la 0075 e la 0078.

drop policy if exists "ai_usage_select_own" on public.ai_usage;
drop policy if exists "ai_usage_select_company" on public.ai_usage;
create policy "ai_usage_select_company" on public.ai_usage
  for select to authenticated
  using (public.in_my_company(user_id));

create or replace function public.get_departure_reminder_push_targets(p_secret text)
returns table(endpoint text, p256dh text, auth_key text, trip_title text)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_secret is null or p_secret <> (select value from public.app_secrets where key = 'cron_secret') then
    raise exception 'non autorizzato';
  end if;

  return query
    select ps.endpoint, ps.p256dh, ps.auth, t.title
    from public.trips t
    join public.profiles p on p.id = t.owner_id
    cross join lateral unnest(
      case
        when public.team_has_members(t.owner_id) and t.assigned_to is not null and public.team_company_of(t.assigned_to) = t.owner_id
          then array[public.team_effective_person(t.assigned_to)]
        else public.team_titolari(t.owner_id)
      end) as pid
    join public.push_subscriptions ps on ps.profile_id = pid
    where p.notify_trips
      and t.start_date is not null
      and t.start_date = (current_date + interval '3 days')::date;
end;
$$;
revoke all on function public.get_departure_reminder_push_targets(text) from public;
grant execute on function public.get_departure_reminder_push_targets(text) to anon, authenticated;
