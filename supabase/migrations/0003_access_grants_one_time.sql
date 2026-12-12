-- Time-limited QR shares.
-- `one_time` keeps the old single-open rule when it is on.
-- When it is off, the link stays valid until `expires_at`.
alter table public.access_grants
  add column if not exists one_time boolean not null default true;

comment on column public.access_grants.one_time is
  'When true, the first successful open sets used_at and later opens fail.';

create or replace function public.redeem_access(
  p_code text,
  p_doctor_name text,
  p_doctor_reg text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  g public.access_grants;
  recs jsonb;
begin
  select * into g
    from public.access_grants
   where code = p_code
   for update;

  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  if g.revoked_at is not null then
    insert into public.access_events(owner_id, grant_id, action, doctor_name, doctor_reg_no, record_ids)
    values (g.owner_id, g.id, 'refused_revoked', p_doctor_name, p_doctor_reg, g.record_ids);
    return jsonb_build_object('status', 'revoked');
  end if;

  if g.one_time and g.used_at is not null then
    insert into public.access_events(owner_id, grant_id, action, doctor_name, doctor_reg_no, record_ids)
    values (g.owner_id, g.id, 'refused_used', p_doctor_name, p_doctor_reg, g.record_ids);
    return jsonb_build_object('status', 'used');
  end if;

  if g.expires_at <= now() then
    insert into public.access_events(owner_id, grant_id, action, doctor_name, doctor_reg_no, record_ids)
    values (g.owner_id, g.id, 'refused_expired', p_doctor_name, p_doctor_reg, g.record_ids);
    return jsonb_build_object('status', 'expired');
  end if;

  update public.access_grants
     set used_at = case when g.one_time then now() else g.used_at end,
         doctor_name = p_doctor_name,
         doctor_reg_no = p_doctor_reg
   where id = g.id;

  select coalesce(jsonb_agg(
           case when g.file_urls ? r.id::text
                then to_jsonb(r) || jsonb_build_object('file_url', g.file_urls -> r.id::text)
                else to_jsonb(r) end), '[]'::jsonb)
    into recs
    from public.records r
   where r.id = any(g.record_ids);

  insert into public.access_events(owner_id, grant_id, action, doctor_name, doctor_reg_no, record_ids)
  values (g.owner_id, g.id, 'opened', p_doctor_name, p_doctor_reg, g.record_ids);

  return jsonb_build_object(
    'status', 'ok',
    'patient_name', (select full_name from public.profiles where id = g.owner_id),
    'expires_at', g.expires_at,
    'one_time', g.one_time,
    'records', recs
  );
end
$function$;
