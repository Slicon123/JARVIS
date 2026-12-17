-- Dompet Bryan cloud sync. Run once in the Supabase SQL editor.
-- Replace KEY_HASH with the sha256 (hex) of the sync key in web/config.local.js.
-- Only that hash lives in the database; the key itself stays on the phone.

create table if not exists public.tx (
  id text primary key,
  ym text,
  data jsonb not null,
  updated_at bigint not null default 0
);
create table if not exists public.meta (
  key text primary key,
  data jsonb not null,
  updated_at bigint not null default 0
);
create index if not exists tx_updated_at on public.tx (updated_at);
create index if not exists meta_updated_at on public.meta (updated_at);

-- true only when the request carries the right x-dompet-key header
create or replace function public.dompet_ok() returns boolean
language sql stable set search_path = '' as $$
  select encode(extensions.digest(coalesce(current_setting('request.headers', true)::json ->> 'x-dompet-key', ''), 'sha256'), 'hex')
         = 'KEY_HASH';
$$;

alter table public.tx enable row level security;
alter table public.meta enable row level security;
drop policy if exists dompet_tx on public.tx;
drop policy if exists dompet_meta on public.meta;
create policy dompet_tx on public.tx for all to anon using (public.dompet_ok()) with check (public.dompet_ok());
create policy dompet_meta on public.meta for all to anon using (public.dompet_ok()) with check (public.dompet_ok());

grant usage on schema public to anon;
grant select, insert, update on public.tx, public.meta to anon;
grant execute on function public.dompet_ok() to anon;
