-- =============================================================
-- Biblioteczka - schemat bazy danych (Supabase / PostgreSQL)
-- Wklej całość w Supabase: SQL Editor -> New query -> Run
-- Każdy użytkownik widzi i zmienia WYŁĄCZNIE swoje dane (RLS).
-- =============================================================

-- ---------- Tabela książek ----------
create table public.books (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid()
               references auth.users (id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 300),
  author       text,
  genre        text,
  rating       smallint check (rating between 1 and 10),
  status       text not null default 'read'
               check (status in ('to_read', 'reading', 'read', 'abandoned')),
  pages        integer check (pages > 0),
  isbn         text,
  started_at   date,
  finished_at  date,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint finished_after_started
    check (finished_at is null or started_at is null or finished_at >= started_at)
);

create index books_user_id_idx       on public.books (user_id);
create index books_user_finished_idx on public.books (user_id, finished_at);

-- Automatyczna aktualizacja kolumny updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger books_set_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

-- Row Level Security: użytkownik ma dostęp tylko do swoich wierszy
alter table public.books enable row level security;

create policy "books_select_own" on public.books
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "books_insert_own" on public.books
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "books_update_own" on public.books
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "books_delete_own" on public.books
  for delete to authenticated
  using ((select auth.uid()) = user_id);


-- ---------- Cele czytelnicze (jeden cel na rok) ----------
create table public.reading_goals (
  user_id       uuid not null default auth.uid()
                references auth.users (id) on delete cascade,
  year          smallint not null check (year between 1900 and 2100),
  target_books  integer not null check (target_books > 0),
  created_at    timestamptz not null default now(),
  primary key (user_id, year)
);

alter table public.reading_goals enable row level security;

create policy "goals_select_own" on public.reading_goals
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "goals_insert_own" on public.reading_goals
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "goals_update_own" on public.reading_goals
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "goals_delete_own" on public.reading_goals
  for delete to authenticated
  using ((select auth.uid()) = user_id);


-- ---------- Widoki do statystyk ----------
-- security_invoker = true sprawia, że widoki respektują RLS,
-- czyli każdy widzi statystyki tylko ze swoich książek.

-- Przeczytane książki i strony w każdym miesiącu
create view public.stats_books_per_month
with (security_invoker = true) as
select
  user_id,
  date_trunc('month', finished_at)::date as month,
  count(*)                               as books_count,
  coalesce(sum(pages), 0)                as pages_sum
from public.books
where status = 'read' and finished_at is not null
group by user_id, date_trunc('month', finished_at);

-- Przeczytane książki według gatunku
create view public.stats_books_per_genre
with (security_invoker = true) as
select
  user_id,
  coalesce(nullif(trim(genre), ''), 'Bez gatunku') as genre,
  count(*)                                         as books_count,
  round(avg(rating), 1)                            as avg_rating
from public.books
where status = 'read'
group by user_id, coalesce(nullif(trim(genre), ''), 'Bez gatunku');

-- Postęp celu w danym roku
create view public.stats_goal_progress
with (security_invoker = true) as
select
  g.user_id,
  g.year,
  g.target_books,
  count(b.id) as books_read
from public.reading_goals g
left join public.books b
  on  b.user_id = g.user_id
  and b.status = 'read'
  and extract(year from b.finished_at) = g.year
group by g.user_id, g.year, g.target_books;