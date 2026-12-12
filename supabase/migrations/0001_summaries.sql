-- summaries: cached plain-words summaries of a user's records.
-- One row per user, record set, mode and content hash. Reused when the
-- same records are asked again; regenerated when a record's text changes.

create table if not exists public.summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  record_ids uuid[] not null,
  mode text not null check (mode in ('record', 'history')),
  content_hash text not null,
  summary text not null,
  model text not null,
  created_at timestamptz not null default now(),
  unique (user_id, mode, record_ids, content_hash)
);

alter table public.summaries enable row level security;

create policy summaries_own on public.summaries
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
