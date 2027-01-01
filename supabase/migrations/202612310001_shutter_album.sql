create table public.shutter_printings (
  id text primary key check (
    length(id) <= 100 and id ~ '^[a-z0-9]+(-[a-z0-9]+)*:(0|[1-9][0-9]{0,5})$'
  )
);

create table public.shutter_album_entries (
  user_id uuid not null references auth.users(id) on delete cascade,
  printing_id text not null references public.shutter_printings(id),
  card jsonb not null check (
    jsonb_typeof(card) = 'object'
    and (card ->> 'id') is not null
    and card ->> 'id' = printing_id
    and length(card::text) <= 2500
  ),
  shot_number integer not null check (shot_number > 0),
  captured_at timestamptz not null,
  primary key (user_id, printing_id)
);

alter table public.shutter_printings enable row level security;
alter table public.shutter_album_entries enable row level security;
revoke all on public.shutter_printings, public.shutter_album_entries from public, anon, authenticated;
grant select on public.shutter_album_entries to authenticated;

create policy "Read own Shutter album"
on public.shutter_album_entries for select
to authenticated
using ((select auth.uid()) = user_id);

create index shutter_album_by_date
on public.shutter_album_entries (user_id, captured_at desc);

create function public.save_shutter_captures(p_owner_id uuid, p_captures jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  capture jsonb;
  card_metadata jsonb;
  card_id text;
begin
  if owner_id is null or owner_id is distinct from p_owner_id then
    raise exception 'Sign in to the matching album account' using errcode = '42501';
  end if;

  if pg_catalog.jsonb_typeof(p_captures) is distinct from 'array' then
    raise exception 'Expected an array of captures' using errcode = '22023';
  end if;
  if pg_catalog.jsonb_array_length(p_captures) > 100 then
    raise exception 'Save up to 100 captures at a time' using errcode = '22023';
  end if;

  for capture in select value from pg_catalog.jsonb_array_elements(p_captures)
  loop
    card_metadata := capture -> 'card';
    card_id := card_metadata ->> 'id';

    insert into public.shutter_printings (id)
    values (card_id)
    on conflict (id) do nothing;

    insert into public.shutter_album_entries (user_id, printing_id, card, shot_number, captured_at)
    values (owner_id, card_id, card_metadata, (capture ->> 'number')::integer,
            (capture ->> 'capturedAt')::timestamptz)
    on conflict (user_id, printing_id) do update
      set card = excluded.card, shot_number = excluded.shot_number, captured_at = excluded.captured_at
      where excluded.captured_at >= shutter_album_entries.captured_at;
  end loop;
end;
$$;

revoke all on function public.save_shutter_captures(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.save_shutter_captures(uuid, jsonb) to authenticated;
