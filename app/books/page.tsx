import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookFilters } from "@/components/book-filters";
import { GoalProgressBar } from "@/components/goal-progress";
import { goalPercent } from "@/lib/goals";
import {
  type Book,
  type BookFilters as Filters,
  STATUS_LABELS,
  formatDate,
  hasActiveFilters,
  parseBookFilters,
} from "@/lib/books";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Strona listy. Nagłówek renderuje się od razu, a filtry i lista książek
// (zależne od adresu i danych z bazy) docierają w <Suspense>.
export default function BooksPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Moje książki</h1>
        <Button asChild>
          <Link href="/books/new">+ Dodaj</Link>
        </Button>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link href="/books/import" className="text-muted-foreground hover:text-foreground">
          ⬆️ Importuj CSV
        </Link>
        {/* Zwykły <a>, bo to pobranie pliku z Route Handlera, a nie strona. */}
        <a href="/books/export" download className="text-muted-foreground hover:text-foreground">
          ⬇️ Eksportuj CSV
        </a>
      </div>
      <Suspense>
        <GoalSummary />
      </Suspense>
      <Suspense fallback={<p className="text-muted-foreground">Wczytywanie…</p>}>
        <BookList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

// Mały pasek celu na bieżący rok, prowadzący do strony celów.
async function GoalSummary() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("stats_goal_progress")
    .select("year, target_books, books_read");
  const year = new Date().getFullYear();
  const row = data?.find((g) => Number(g.year) === year);

  if (!row) {
    return (
      <Link href="/books/goals" className="text-sm text-muted-foreground hover:text-foreground">
        🎯 Ustaw cel czytelniczy na {year} →
      </Link>
    );
  }

  const goal = { target_books: Number(row.target_books), books_read: Number(row.books_read) };
  return (
    <Link
      href="/books/goals"
      className="flex flex-col gap-2 rounded-xl border bg-card p-3 shadow-sm transition-colors hover:bg-accent"
    >
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">🎯 Cel {year}</span>
        <span className="text-muted-foreground">
          {goal.books_read} / {goal.target_books} ({goalPercent(goal)}%)
        </span>
      </div>
      <GoalProgressBar goal={goal} size="sm" />
    </Link>
  );
}

// Buduje zapytanie do bazy z filtrów odczytanych z URL. Filtrowanie
// i sortowanie robi Postgres, a RLS gwarantuje, że wynik zawiera
// wyłącznie książki zalogowanego użytkownika.
async function fetchBooks(f: Filters) {
  const supabase = await createClient();
  let query = supabase
    .from("books")
    .select(
      "id, title, author, genre, rating, status, pages, isbn, started_at, finished_at, notes",
    );

  if (f.q) {
    // Usuwamy znaki specjalne składni filtrów (przecinki, nawiasy,
    // cudzysłowy) i symbole wieloznaczne, żeby szukać dosłownie.
    const term = f.q.replace(/[%_*\\"(),]/g, " ").trim();
    if (term) query = query.or(`title.ilike."%${term}%",author.ilike."%${term}%"`);
  }
  if (f.status) query = query.eq("status", f.status);
  if (f.genre) query = query.eq("genre", f.genre);
  if (f.minRating) query = query.gte("rating", f.minRating);

  switch (f.sort) {
    case "finished_asc":
      query = query.order("finished_at", { ascending: true, nullsFirst: false });
      break;
    case "title_asc":
      query = query.order("title", { ascending: true });
      break;
    case "author_asc":
      query = query.order("author", { ascending: true, nullsFirst: false });
      break;
    case "rating_desc":
      query = query.order("rating", { ascending: false, nullsFirst: false });
      break;
    case "rating_asc":
      query = query.order("rating", { ascending: true, nullsFirst: false });
      break;
    case "created_desc":
      break; // samo sortowanie po dacie dodania poniżej
    default:
      query = query.order("finished_at", { ascending: false, nullsFirst: false });
  }
  // Rozstrzyga remisy (np. te same oceny): nowsze wpisy wyżej.
  return query.order("created_at", { ascending: false });
}

// Lista gatunków do filtra: tylko te, które użytkownik faktycznie ma.
async function fetchGenres(): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("books").select("genre").not("genre", "is", null);
  const unique = new Set((data ?? []).map((r) => r.genre as string));
  return [...unique].sort((a, b) => a.localeCompare(b, "pl"));
}

async function BookList({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseBookFilters(await searchParams);
  const [{ data, error }, genres] = await Promise.all([
    fetchBooks(filters),
    fetchGenres(),
  ]);

  const books = (data ?? []) as Book[];
  const filtered = hasActiveFilters(filters);

  return (
    <>
      <BookFilters filters={filters} genres={genres} />

      {!error && filtered && (
        <p className="text-sm text-muted-foreground">Znaleziono: {books.length}</p>
      )}

      {error && (
        <p className="text-sm text-red-500">
          Nie udało się wczytać książek. Spróbuj odświeżyć stronę.
        </p>
      )}

      {!error && books.length === 0 && filtered && (
        <div className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          <p>Żadna książka nie pasuje do filtrów.</p>
        </div>
      )}

      {!error && books.length === 0 && !filtered && (
        <div className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          <p>Brak książek. Dodaj pierwszą!</p>
        </div>
      )}

      <ul className="flex flex-col gap-3">
        {books.map((book) => (
          <li key={book.id}>
            <Link
              href={`/books/${book.id}/edit`}
              className="block rounded-xl border bg-card p-4 shadow-sm transition-colors hover:bg-accent"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold leading-tight break-words">
                    {book.title}
                  </p>
                  {book.author && (
                    <p className="text-sm text-muted-foreground">
                      {book.author}
                    </p>
                  )}
                </div>
                {book.rating && (
                  <span className="shrink-0 text-sm font-medium">
                    ★ {book.rating}/10
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="secondary">{STATUS_LABELS[book.status]}</Badge>
                {book.genre && <span>{book.genre}</span>}
                {book.finished_at && (
                  <span>ukończona {formatDate(book.finished_at)}</span>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
