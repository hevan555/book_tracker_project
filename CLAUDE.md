# Biblioteczka

Aplikacja webowa do prowadzenia prywatnej biblioteczki: użytkownik dodaje przeczytane książki (tytuł, autor, gatunek, ocena, daty, strony), filtruje je, ogląda statystyki i ustawia roczne cele czytelnicze. Każdy użytkownik widzi wyłącznie swoje dane. Docelowo do 100 użytkowników, projekt niekomercyjny.

## Stos
- Next.js (App Router, TypeScript), szablon `with-supabase`
- Supabase: Postgres, Auth (e-mail + hasło), Row Level Security
- Tailwind CSS + shadcn/ui
- Hosting: Vercel (plan Hobby), repo na GitHubie
- Wykresy: Recharts. Parsowanie CSV: papaparse

## Polecenia
- `npm run dev`: serwer lokalny (http://localhost:3000)
- `npm run build`: sprawdzenie, czy projekt się buduje (uruchom przed commitem)
- `npm run lint`: lint

## Baza danych
- Tabele: `books`, `reading_goals`. Widoki: `stats_books_per_month`, `stats_books_per_genre`, `stats_goal_progress`
- Pełny schemat: `supabase/schema.sql`. Każda zmiana schematu to nowy plik SQL w `supabase/migrations/` z datą w nazwie
- Bezpieczeństwo opiera się na RLS. Każda nowa tabela MUSI mieć włączone RLS i polityki `auth.uid() = user_id`
- NIGDY nie używaj klucza `service_role` w kodzie aplikacji. Tylko `NEXT_PUBLIC_SUPABASE_URL` i `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

## Zasady pracy
- Rób jedną funkcję naraz, małymi krokami. Przed większą zmianą przedstaw krótki plan i poczekaj na akceptację
- Po każdej zmianie wyjaśnij po polsku w 2–5 zdaniach, co zmieniłeś i dlaczego. Właściciel projektu chce rozumieć ogólny zarys kodu
- Nie instaluj nowych bibliotek bez pytania
- Projektuj mobile-first: aplikacja ma wygodnie działać na telefonie
- Preferuj Server Components i Server Actions. Komponenty klienckie tylko tam, gdzie potrzebna jest interakcja
- Interfejs po polsku
- Nie czytaj całego repo bez potrzeby. Otwieraj tylko pliki związane z zadaniem

## Plan (odhaczaj po zrobieniu)
- [x] 1. Szablon + logowanie + pierwszy deploy na Vercel
- [x] 2. Dodawanie, edycja, usuwanie i lista książek
- [x] 3. Filtrowanie i sortowanie (parametry w URL)
- [x] 4. Statystyki z wykresami
- [x] 5. Cele czytelnicze z paskiem postępu
- [ ] 6. Import z CSV (Goodreads) z podglądem przed zapisem + eksport do CSV
- [ ] 7. PWA: manifest, ikony, „dodaj do ekranu głównego”
