import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import {
  BooksPerGenreChart,
  BooksPerMonthChart,
  type GenrePoint,
  type MonthPoint,
} from "@/components/stats-charts";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const MONTHS = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];

// Strona statystyk. Dane pochodzą z widoków w bazie (stats_books_per_month,
// stats_books_per_genre), które respektują RLS, więc każdy widzi tylko
// swoje książki. Wybrany rok jest w adresie: /books/stats?year=2026.
export default function StatsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Statystyki</h1>
      <Suspense fallback={<p className="text-muted-foreground">Wczytywanie…</p>}>
        <Stats searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Stats({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const supabase = await createClient();

  const [monthsRes, genresRes] = await Promise.all([
    supabase.from("stats_books_per_month").select("month, books_count, pages_sum"),
    supabase
      .from("stats_books_per_genre")
      .select("genre, books_count, avg_rating")
      .order("books_count", { ascending: false }),
  ]);

  if (monthsRes.error || genresRes.error) {
    return <p className="text-destructive">Nie udało się wczytać statystyk.</p>;
  }

  const months = monthsRes.data.map((m) => ({
    year: Number(m.month.slice(0, 4)),
    month: Number(m.month.slice(5, 7)),
    books: Number(m.books_count),
    pages: Number(m.pages_sum),
  }));

  // Lata, w których coś przeczytano, plus bieżący rok (nawet jeśli pusty).
  const currentYear = new Date().getFullYear();
  const years = [...new Set([currentYear, ...months.map((m) => m.year)])].sort((a, b) => b - a);

  const raw = Array.isArray(params.year) ? params.year[0] : params.year;
  const year = years.includes(Number(raw)) ? Number(raw) : currentYear;

  // 12 miesięcy wybranego roku; miesiące bez książek mają zero.
  const perMonth: MonthPoint[] = MONTHS.map((label, i) => {
    const found = months.find((m) => m.year === year && m.month === i + 1);
    return { label, books: found?.books ?? 0, pages: found?.pages ?? 0 };
  });
  const totalBooks = perMonth.reduce((s, m) => s + m.books, 0);
  const totalPages = perMonth.reduce((s, m) => s + m.pages, 0);

  // Średnia ocena w roku: widok miesięczny jej nie ma, więc pytamy o oceny.
  const { data: rated } = await supabase
    .from("books")
    .select("rating")
    .eq("status", "read")
    .gte("finished_at", `${year}-01-01`)
    .lte("finished_at", `${year}-12-31`)
    .not("rating", "is", null);
  const avgRating =
    rated && rated.length > 0
      ? (rated.reduce((s, b) => s + (b.rating ?? 0), 0) / rated.length).toFixed(1)
      : "–";

  const perGenre: GenrePoint[] = genresRes.data.map((g) => ({
    genre: g.genre,
    books: Number(g.books_count),
    avgRating: g.avg_rating === null ? null : Number(g.avg_rating),
  }));

  return (
    <div className="flex flex-col gap-6">
      {/* Wybór roku: zwykłe linki, więc działa bez JavaScriptu */}
      <nav className="flex flex-wrap gap-2" aria-label="Wybierz rok">
        {years.map((y) => (
          <Link
            key={y}
            href={`/books/stats?year=${y}`}
            className={cn(
              "rounded-full border px-3 py-1 text-sm",
              y === year
                ? "bg-primary text-primary-foreground border-primary"
                : "hover:bg-muted",
            )}
            aria-current={y === year ? "page" : undefined}
          >
            {y}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Tile label="Książki" value={totalBooks} />
        <Tile label="Strony" value={totalPages.toLocaleString("pl-PL")} />
        <Tile label="Śr. ocena" value={avgRating} />
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Przeczytane w miesiącach {year}</h2>
        {totalBooks > 0 ? (
          <BooksPerMonthChart data={perMonth} />
        ) : (
          <Empty text={`Brak przeczytanych książek z datą ukończenia w ${year} roku.`} />
        )}
      </section>

      <section className="flex flex-col gap-2">
        <div>
          <h2 className="font-semibold">Gatunki</h2>
          <p className="text-xs text-muted-foreground">Wszystkie przeczytane książki, bez podziału na lata</p>
        </div>
        {perGenre.length > 0 ? (
          <BooksPerGenreChart data={perGenre} />
        ) : (
          <Empty text="Brak przeczytanych książek." />
        )}
      </section>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-xl font-bold tabular-nums sm:text-2xl">{value}</div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
      {text}
    </p>
  );
}
