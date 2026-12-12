-- family_links: one person (owner) lets another person (caregiver) read
-- their records after the caregiver accepts. A link is open while pending
-- or accepted. A revoked link can be replaced by a new invitation.

create table if not exists public.family_links (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  caregiver_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  constraint family_links_not_self check (owner_id <> caregiver_id)
);

create unique index if not exists family_links_open_pair_idx
  on public.family_links (owner_id, caregiver_id)
  where status in ('pending', 'accepted');

create index if not exists family_links_owner_idx on public.family_links (owner_id);
create index if not exists family_links_caregiver_idx on public.family_links (caregiver_id);

alter table public.family_links enable row level security;

-- The one access test used by every read policy for family data.
create or replace function public.can_view_family(p_owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_links
    where owner_id = p_owner
      and caregiver_id = auth.uid()
      and status = 'accepted'
  );
$$;

create or replace function public.family_links_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null or new.owner_id <> auth.uid() then
      raise exception 'family link must be created by its owner' using errcode = '42501';
    end if;
    if new.caregiver_id = new.owner_id then
      raise exception 'a person cannot be their own family member' using errcode = '42501';
    end if;
    new.status := 'pending';
    new.accepted_at := null;
    return new;
  end if;

  if new.owner_id <> old.owner_id or new.caregiver_id <> old.caregiver_id then
    raise exception 'family link people cannot be changed' using errcode = '42501';
  end if;

  if auth.uid() = old.owner_id then
    if new.status <> 'revoked' then
      raise exception 'only the caregiver can accept or decline' using errcode = '42501';
    end if;
    return new;
  end if;

  if auth.uid() = old.caregiver_id then
    if old.status <> 'pending' or new.status not in ('accepted', 'revoked') then
      raise exception 'the caregiver can only answer a waiting request' using errcode = '42501';
    end if;
    new.accepted_at := case when new.status = 'accepted' then now() else null end;
    return new;
  end if;

  raise exception 'family link not allowed' using errcode = '42501';
end;
$$;

drop trigger if exists family_links_guard on public.family_links;
create trigger family_links_guard
before insert or update on public.family_links
for each row execute function public.family_links_guard();

drop policy if exists family_links_read on public.family_links;
create policy family_links_read on public.family_links
  for select
  using (owner_id = auth.uid() or caregiver_id = auth.uid());

drop policy if exists family_links_owner_insert on public.family_links;
create policy family_links_owner_insert on public.family_links
  for insert
  with check (owner_id = auth.uid());

drop policy if exists family_links_participant_update on public.family_links;
create policy family_links_participant_update on public.family_links
  for update
  using (owner_id = auth.uid() or caregiver_id = auth.uid())
  with check (owner_id = auth.uid() or caregiver_id = auth.uid());

-- A caregiver can read these rows only while the family link is accepted.
drop policy if exists records_family_read on public.records;
create policy records_family_read on public.records
  for select
  using (public.can_view_family(owner_id));

drop policy if exists grants_family_read on public.access_grants;
create policy grants_family_read on public.access_grants
  for select
  using (public.can_view_family(owner_id));

drop policy if exists emergency_family_read on public.emergency_cards;
create policy emergency_family_read on public.emergency_cards
  for select
  using (public.can_view_family(owner_id));

drop policy if exists "records family read" on storage.objects;
create policy "records family read" on storage.objects
  for select
  using (
    bucket_id = 'records'
    and public.can_view_family(((storage.foldername(name))[1])::uuid)
  );

-- Names and emails for the family screen. Only the two people on a link can
-- see the result, because the function filters by auth.uid().
create or replace function public.list_family_links()
returns table (
  id uuid,
  owner_id uuid,
  caregiver_id uuid,
  status text,
  created_at timestamptz,
  accepted_at timestamptz,
  owner_name text,
  owner_email text,
  caregiver_name text,
  caregiver_email text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    fl.id,
    fl.owner_id,
    fl.caregiver_id,
    fl.status,
    fl.created_at,
    fl.accepted_at,
    coalesce(op.full_name, ou.email, '') as owner_name,
    coalesce(ou.email, '') as owner_email,
    coalesce(cp.full_name, cu.email, '') as caregiver_name,
    coalesce(cu.email, '') as caregiver_email
  from public.family_links fl
  join auth.users ou on ou.id = fl.owner_id
  join auth.users cu on cu.id = fl.caregiver_id
  left join public.profiles op on op.id = fl.owner_id
  left join public.profiles cp on cp.id = fl.caregiver_id
  where fl.owner_id = auth.uid() or fl.caregiver_id = auth.uid()
  order by fl.created_at desc;
$$;

create or replace function public.create_family_link(p_email text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_target uuid;
  v_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('status', 'unauthorized');
  end if;
  if p_email is null or btrim(p_email) = '' then
    return jsonb_build_object('status', 'invalid');
  end if;

  select id into v_target
  from auth.users
  where lower(email) = lower(btrim(p_email))
  limit 1;

  if v_target is null then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_target = v_uid then
    return jsonb_build_object('status', 'self');
  end if;
  if exists (
    select 1 from public.family_links
    where owner_id = v_uid and caregiver_id = v_target
      and status in ('pending', 'accepted')
  ) then
    return jsonb_build_object('status', 'duplicate');
  end if;

  insert into public.family_links (owner_id, caregiver_id, status)
  values (v_uid, v_target, 'pending')
  returning id into v_id;

  return jsonb_build_object('status', 'ok', 'id', v_id);
exception
  when unique_violation then
    return jsonb_build_object('status', 'duplicate');
end;
$$;

create or replace function public.respond_family_link(p_id uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_link public.family_links;
begin
  if v_uid is null then
    return jsonb_build_object('status', 'unauthorized');
  end if;

  select * into v_link from public.family_links where id = p_id for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_link.caregiver_id <> v_uid then
    return jsonb_build_object('status', 'forbidden');
  end if;
  if v_link.status <> 'pending' then
    return jsonb_build_object('status', 'invalid');
  end if;

  update public.family_links
  set status = case when p_accept then 'accepted' else 'revoked' end,
      accepted_at = case when p_accept then now() else null end
  where id = p_id;

  return jsonb_build_object('status', 'ok');
end;
$$;

create or replace function public.revoke_family_link(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_link public.family_links;
begin
  if v_uid is null then
    return jsonb_build_object('status', 'unauthorized');
  end if;

  select * into v_link from public.family_links where id = p_id for update;
  if not found or v_link.owner_id <> v_uid then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_link.status = 'revoked' then
    return jsonb_build_object('status', 'ok');
  end if;

  update public.family_links
  set status = 'revoked'
  where id = p_id;

  return jsonb_build_object('status', 'ok');
end;
$$;

revoke all on function public.can_view_family(uuid) from public;
revoke all on function public.list_family_links() from public;
revoke all on function public.create_family_link(text) from public;
revoke all on function public.respond_family_link(uuid, boolean) from public;
revoke all on function public.revoke_family_link(uuid) from public;

grant execute on function public.can_view_family(uuid) to authenticated;
grant execute on function public.list_family_links() to authenticated;
grant execute on function public.create_family_link(text) to authenticated;
grant execute on function public.respond_family_link(uuid, boolean) to authenticated;
grant execute on function public.revoke_family_link(uuid) to authenticated;
