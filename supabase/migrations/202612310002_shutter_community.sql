create table public.shutter_community_moderators (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.shutter_community_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  printing_id text not null references public.shutter_printings(id),
  card jsonb not null check (card ->> 'id' is not distinct from printing_id),
  display_name text not null check (length(display_name) between 2 and 32),
  hidden_message text not null default '' check (length(hidden_message) <= 160),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  submitted_at timestamptz not null default now()
);

create table public.shutter_community_published (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  printing_id text not null references public.shutter_printings(id),
  card jsonb not null check (card ->> 'id' is not distinct from printing_id),
  display_name text not null,
  hidden_message text not null,
  approved_at timestamptz not null default now()
);

create index shutter_community_pending_by_time
on public.shutter_community_submissions (submitted_at, id)
where status = 'pending';

create index shutter_community_published_by_time
on public.shutter_community_published (approved_at desc, id desc);

alter table public.shutter_community_moderators enable row level security;
alter table public.shutter_community_submissions enable row level security;
alter table public.shutter_community_published enable row level security;

revoke all on public.shutter_community_moderators, public.shutter_community_submissions,
  public.shutter_community_published from public, anon, authenticated;

create function public.list_shutter_community(
  p_before_time timestamptz default null,
  p_before_id uuid default null
)
returns table (id uuid, card jsonb, display_name text, hidden_message text, approved_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select entry.id, entry.card, entry.display_name, entry.hidden_message, entry.approved_at
  from public.shutter_community_published as entry
  where p_before_time is null
     or (entry.approved_at, entry.id) < (p_before_time, p_before_id)
  order by entry.approved_at desc, entry.id desc
  limit 13;
$$;

create function public.get_shutter_community_submission()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'card', entry.card, 'display_name', entry.display_name,
    'hidden_message', entry.hidden_message, 'status', entry.status
  )
  from public.shutter_community_submissions as entry
  where entry.user_id = auth.uid();
$$;

create function public.submit_shutter_community(
  p_card jsonb, p_display_name text, p_hidden_message text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  clean_name text := btrim(coalesce(p_display_name, ''));
  clean_message text := btrim(coalesce(p_hidden_message, ''));
  card_id text := p_card ->> 'id';
  card_name text := btrim(coalesce(p_card ->> 'name', ''));
  set_name text := btrim(coalesce(p_card ->> 'set', ''));
  collector_number text := p_card ->> 'number';
  image_url text := coalesce(p_card ->> 'image', '');
  source_url text := coalesce(p_card ->> 'source', '');
  safe_card jsonb;
begin
  if owner_id is null then
    raise exception 'Sign in to submit a favorite card.' using errcode = '42501';
  end if;

  if length(clean_name) not between 2 and 32 or length(clean_message) > 160 then
    raise exception 'Use 2–32 characters for your display name and up to 160 for your message.'
      using errcode = '22023';
  end if;
  if (clean_name || ' ' || clean_message) ~* '[[:alnum:]._%+-]+@[[:alnum:].-]+[.][[:alpha:]]{2,}' then
    raise exception 'Remove email addresses from your display name and message.'
      using errcode = '22023';
  end if;

  if card_id is null or length(card_id) > 100
    or card_id !~ '^[a-z0-9]+(-[a-z0-9]+)*:(0|[1-9][0-9]{0,5})$'
    or length(card_name) not between 1 and 100 or length(set_name) not between 1 and 100
    or coalesce(collector_number, '') !~ '^[0-9]{1,6}$'
    or split_part(card_id, ':', 2)::integer <> collector_number::integer
  then
    raise exception 'Choose a Pocket card from the viewfinder.' using errcode = '22023';
  end if;

  if image_url !~* '^https://assets[.]tcgdex[.]net/[a-z-]+/tcgp/[a-z0-9-]+/[0-9]+/high[.]webp$' then
    image_url := '';
  end if;
  if source_url !~* '^https://pocket[.]untapped[.]gg/([a-z]{2}(-[a-z]{2})?/)?cards/[a-z0-9-]+_[a-z0-9-]+_[0-9]{1,6}$' then
    source_url := '';
  end if;
  safe_card := jsonb_build_object(
    'id', card_id, 'name', card_name, 'set', set_name,
    'number', collector_number, 'image', image_url, 'source', source_url
  );

  insert into public.shutter_printings (id) values (card_id)
  on conflict (id) do nothing;

  insert into public.shutter_community_submissions
    (user_id, printing_id, card, display_name, hidden_message)
  values (owner_id, card_id, safe_card, clean_name, clean_message)
  on conflict (user_id) do update
    set id = excluded.id, printing_id = excluded.printing_id, card = excluded.card,
        display_name = excluded.display_name, hidden_message = excluded.hidden_message,
        status = 'pending', submitted_at = now();
end;
$$;

create function public.get_shutter_community_queue()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.shutter_community_moderators where user_id = auth.uid()
  ) then
    return null;
  end if;

  return (
    select coalesce(jsonb_agg(to_jsonb(entry) order by entry.submitted_at, entry.id), '[]'::jsonb)
    from (
      select id, card, display_name, hidden_message, submitted_at
      from public.shutter_community_submissions
      where status = 'pending'
      order by submitted_at, id limit 50
    ) as entry
  );
end;
$$;

create function public.review_shutter_community(p_submission_id uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  entry public.shutter_community_submissions%rowtype;
begin
  if not exists (
    select 1 from public.shutter_community_moderators where user_id = auth.uid()
  ) then
    raise exception 'Only Community Album moderators can review submissions.' using errcode = '42501';
  end if;
  if p_approve is null then
    raise exception 'Choose approve or reject.' using errcode = '22023';
  end if;

  select * into entry
    from public.shutter_community_submissions
    where id = p_submission_id and status = 'pending'
    for update;
  if not found then
    raise exception 'That submission has changed. Refresh the review queue.' using errcode = '22023';
  end if;

  if p_approve then
    insert into public.shutter_community_published
      (user_id, printing_id, card, display_name, hidden_message)
    values (entry.user_id, entry.printing_id, entry.card, entry.display_name, entry.hidden_message)
    on conflict (user_id) do update
      set printing_id = excluded.printing_id, card = excluded.card,
          display_name = excluded.display_name, hidden_message = excluded.hidden_message,
          approved_at = now();
  end if;

  update public.shutter_community_submissions
    set status = case when p_approve then 'approved' else 'rejected' end
    where id = entry.id;
end;
$$;

revoke all on function public.list_shutter_community(timestamptz, uuid),
  public.get_shutter_community_submission(), public.submit_shutter_community(jsonb, text, text),
  public.get_shutter_community_queue(), public.review_shutter_community(uuid, boolean)
  from public, anon, authenticated;

grant execute on function public.list_shutter_community(timestamptz, uuid) to anon, authenticated;
grant execute on function public.get_shutter_community_submission(),
  public.submit_shutter_community(jsonb, text, text), public.get_shutter_community_queue(),
  public.review_shutter_community(uuid, boolean) to authenticated;
