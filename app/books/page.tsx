import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { type Book, STATUS_LABELS, formatDate } from "@/lib/books";

// Strona listy. Nagłówek renderuje się od razu, a lista książek
// (dane z bazy) dociera w <Suspense>, z napisem „Wczytywanie…” w międzyczasie.
export default function BooksPage() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Moje książki</h1>
        <Button asChild>
          <Link href="/books/new">+ Dodaj</Link>
        </Button>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">Wczytywanie…</p>}>
        <BookList />
      </Suspense>
    </div>
  );
}

// Lista książek zalogowanego użytkownika. RLS w bazie gwarantuje,
// że zapytanie zwraca wyłącznie jego wiersze.
async function BookList() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("books")
    .select(
      "id, title, author, genre, rating, status, pages, isbn, started_at, finished_at, notes",
    )
    .order("finished_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  const books = (data ?? []) as Book[];

  return (
    <>
      {error && (
        <p className="text-sm text-red-500">
          Nie udało się wczytać książek. Spróbuj odświeżyć stronę.
        </p>
      )}

      {!error && books.length === 0 && (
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
