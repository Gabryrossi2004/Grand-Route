-- 0091: richieste di preventivo dei clienti: limiti più stretti
-- Per non intasare le agenzie: al massimo 3 richieste in 7 giorni per cliente, e la stessa meta non si può richiedere
-- due volte in 30 giorni. Le richieste ora arrivano già con periodo, persone e spesa indicativa (le compila il sito).
-- Il resto è come prima (0055).
create or replace function public.client_request_quote(p_title text, p_message text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_client public.clients%rowtype;
  v_contact text;
  v_title text := trim(coalesce(p_title, ''));
begin
  select c.* into v_client
    from public.clients c
    left join public.trips t on t.client_id = c.id
    where c.user_id = auth.uid()
    order by t.start_date desc nulls last, c.created_at desc
    limit 1;
  if not found then
    return false;
  end if;
  if char_length(v_title) < 2 then
    return false;
  end if;
  if (select count(*) from public.agency_leads
      where referrer_client_id = v_client.id and source = 'cliente' and created_at > now() - interval '7 days') >= 3 then
    return false;
  end if;
  if exists (select 1 from public.agency_leads
      where referrer_client_id = v_client.id and source = 'cliente' and created_at > now() - interval '30 days'
        and message like 'Vorrebbe un preventivo per: ' || left(v_title, 200) || '%') then
    return false;
  end if;
  v_contact := coalesce(nullif(v_client.email, ''), nullif(v_client.phone, ''), (select email from auth.users where id = auth.uid()), 'area clienti');
  insert into public.agency_leads (owner_id, referrer_client_id, name, contact, message, source)
  values (
    v_client.owner_id, v_client.id, left(coalesce(nullif(v_client.full_name, ''), 'Cliente'), 120), left(v_contact, 160),
    left('Vorrebbe un preventivo per: ' || v_title || coalesce(nullif('. ' || trim(coalesce(p_message, '')), '. '), ''), 1000),
    'cliente'
  );
  return true;
end;
$$;
revoke all on function public.client_request_quote(text, text) from public, anon;
grant execute on function public.client_request_quote(text, text) to authenticated;
