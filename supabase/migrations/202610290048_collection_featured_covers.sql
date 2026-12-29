-- Store owner-selected physical copies in display order, never a cover URL.
alter table public.collections add column featured_cover_ids uuid[] not null default '{}';
alter table public.collections add constraint collection_featured_covers_limit
  check (cardinality(featured_cover_ids) <= 3);

create or replace function private.validate_collection_featured_covers()
returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(array_ndims(new.featured_cover_ids), 1) <> 1
     or cardinality(new.featured_cover_ids) > 3
     or cardinality(new.featured_cover_ids) <> (
       select count(distinct id) from unnest(new.featured_cover_ids) as selected(id)
     )
     or exists (
       select 1 from unnest(new.featured_cover_ids) as selected(id)
       where not exists (
         select 1 from public.copies c
         where c.id = selected.id and c.collection_id = new.id and c.published
       )
     ) then
    raise exception 'Choose up to three distinct published books from this collection.';
  end if;
  return new;
end;
$$;
revoke all on function private.validate_collection_featured_covers() from public;
create trigger validate_collection_featured_covers
  before insert or update of featured_cover_ids on public.collections
  for each row execute function private.validate_collection_featured_covers();

-- The existing public view and RLS still govern visibility. Deleted or unpublished
-- copies cannot appear; NULL ranks naturally fall back to ordinary shelf order.
create or replace view public.public_catalogue with (security_invoker=true) as
select c.legacy_id,c.display_order,w.title,w.author,w.contributors,w.series,w.subseries,
  c.volume,c.language,c.category,coalesce(e.publishers[1],c.publisher) as publisher,c.notes,
  case when c.cover_status='cover_not_found' then '/covers/cover-not-found.svg'
    else coalesce(nullif(btrim(c.cover_url),''),nullif(btrim(e.cover_url),''),'/covers/cover-not-found.svg') end as cover_url,
  c.cover_source,e.isbn13,c.collection_id,collections.slug as collection_slug,collections.name as collection_name,
  c.reading_status,c.categories,
  array_position(collections.featured_cover_ids, c.id) as preview_rank
from public.copies c join public.collections on collections.id=c.collection_id
join public.works w on w.id=c.work_id left join public.editions e on e.id=c.edition_id
where c.published and collections.is_public;
grant select on public.public_catalogue to anon,authenticated;
