-- =============================================================
-- Uprawnienia dla roli `authenticated` (zalogowani użytkownicy).
--
-- Nowsze projekty Supabase nie nadają już automatycznie uprawnień do
-- nowych tabel w schemacie public. Bez tego API zwraca
-- „permission denied for table books”, zanim RLS w ogóle zadziała.
--
-- GRANT mówi, KTO może w ogóle dotykać tabeli; RLS (polityki z
-- migracji initial_schema) mówi, KTÓRE wiersze. Rola `anon`
-- (niezalogowani) celowo nie dostaje dostępu.
-- Polecenie można bezpiecznie uruchomić wielokrotnie.
-- =============================================================

grant usage on schema public to authenticated;

grant select, insert, update, delete on table public.books         to authenticated;
grant select, insert, update, delete on table public.reading_goals to authenticated;

grant select on table public.stats_books_per_month to authenticated;
grant select on table public.stats_books_per_genre to authenticated;
grant select on table public.stats_goal_progress   to authenticated;
