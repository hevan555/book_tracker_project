// Import i eksport CSV. Ten moduł nie ma zależności od serwera, więc
// używa go zarówno podgląd importu w przeglądarce, jak i eksport.

import {
  type BookInput,
  type BookStatus,
  BOOK_STATUSES,
  STATUS_LABELS,
  parseBookFields,
} from "@/lib/books";

/** Kolumny naszego własnego formatu (eksport = kopia do ponownego importu). */
export const CSV_COLUMNS = [
  "title",
  "author",
  "genre",
  "rating",
  "status",
  "pages",
  "isbn",
  "started_at",
  "finished_at",
  "notes",
] as const satisfies readonly (keyof BookInput)[];

/** Najwięcej wierszy w jednym imporcie. */
export const MAX_IMPORT_ROWS = 2000;

export type CsvFormat = "goodreads" | "own";

/** Jeden wiersz podglądu: gotowe dane albo powód odrzucenia. */
export type ImportRow =
  | { line: number; ok: true; book: BookInput; duplicate: boolean }
  | { line: number; ok: false; error: string; title: string | null };

type RawRow = Record<string, string | undefined>;

/** Rozpoznaje format po nagłówkach. */
export function detectFormat(headers: string[]): CsvFormat | null {
  if (headers.includes("Exclusive Shelf") || headers.includes("My Rating")) {
    return "goodreads";
  }
  if (headers.includes("title")) return "own";
  return null;
}

/** Klucz do wykrywania duplikatów: tytuł + autor, bez wielkości liter. */
export function bookKey(title: string, author: string | null): string {
  const norm = (s: string) => s.toLocaleLowerCase("pl").replace(/\s+/g, " ").trim();
  return `${norm(title)}|${norm(author ?? "")}`;
}

// ---------- Goodreads ----------

const GOODREADS_SHELVES: Record<string, BookStatus> = {
  read: "read",
  "currently-reading": "reading",
  "to-read": "to_read",
};

/** Goodreads zapisuje ISBN jako ="978…", żeby Excel nie zjadł zer. */
function cleanIsbn(v: string | undefined): string | null {
  const s = (v ?? "").replace(/^="?|"$/g, "").trim();
  return s === "" ? null : s;
}

/** „2023/05/12” → „2023-05-12”. */
function goodreadsDate(v: string | undefined): string | null {
  const m = (v ?? "").trim().match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (!m) return v?.trim() || null;
  return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
}

function fromGoodreads(r: RawRow): Partial<Record<keyof BookInput, unknown>> {
  const shelf = (r["Exclusive Shelf"] ?? "").trim();
  const status = GOODREADS_SHELVES[shelf] ?? "read";

  // Ocena 1–5 → nasza skala 1–10; 0 oznacza „bez oceny”.
  const stars = Number(r["My Rating"]);
  const rating = Number.isInteger(stars) && stars >= 1 && stars <= 5 ? stars * 2 : null;

  // Gatunek: pierwsza własna półka (poza read / to-read / currently-reading).
  const genre =
    (r["Bookshelves"] ?? "")
      .split(",")
      .map((s) => s.trim())
      .find((s) => s && !(s in GOODREADS_SHELVES)) ?? null;

  const review = (r["My Review"] ?? "").replace(/<br\s*\/?>/gi, "\n").trim();
  const privateNotes = (r["Private Notes"] ?? "").trim();
  const notes = [review, privateNotes].filter(Boolean).join("\n\n") || null;

  return {
    title: r["Title"],
    author: r["Author"],
    genre,
    rating,
    status,
    pages: r["Number of Pages"] || null,
    isbn: cleanIsbn(r["ISBN13"]) ?? cleanIsbn(r["ISBN"]),
    started_at: null,
    // Goodreads nie zna daty rozpoczęcia; data ukończenia tylko dla przeczytanych.
    finished_at: status === "read" ? goodreadsDate(r["Date Read"]) : null,
    notes,
  };
}

// ---------- Nasz format ----------

/** Zdejmuje apostrof, którym eksport zabezpiecza komórki przed formułami. */
function unescapeFormula(v: string | undefined): string | undefined {
  return v && /^'[=+\-@\t\r]/.test(v) ? v.slice(1) : v;
}

function fromOwn(r: RawRow): Partial<Record<keyof BookInput, unknown>> {
  const out: Partial<Record<keyof BookInput, unknown>> = {};
  for (const col of CSV_COLUMNS) out[col] = unescapeFormula(r[col]);

  // Akceptujemy też polskie etykiety statusu, np. „Przeczytana”.
  const status = String(out.status ?? "").trim();
  if (status && !BOOK_STATUSES.includes(status as BookStatus)) {
    const byLabel = BOOK_STATUSES.find(
      (s) => STATUS_LABELS[s].toLowerCase() === status.toLowerCase(),
    );
    if (byLabel) out.status = byLabel;
  }
  return out;
}

// ---------- Podgląd ----------

/**
 * Zamienia wiersze z pliku na wiersze podglądu: mapuje kolumny,
 * sprawdza dane tymi samymi regułami co formularz i oznacza duplikaty
 * (względem książek w bazie oraz wcześniejszych wierszy w pliku).
 */
export function buildImportRows(
  rows: RawRow[],
  format: CsvFormat,
  existingKeys: Set<string>,
): ImportRow[] {
  const seen = new Set(existingKeys);
  return rows.map((r, i) => {
    const line = i + 2; // +1 za nagłówek, +1 bo liczymy od 1
    const fields = format === "goodreads" ? fromGoodreads(r) : fromOwn(r);
    const parsed = parseBookFields((name) => fields[name]);
    if ("error" in parsed) {
      const title = String(fields.title ?? "").trim() || null;
      return { line, ok: false, error: parsed.error, title };
    }
    const key = bookKey(parsed.data.title, parsed.data.author);
    const duplicate = seen.has(key);
    seen.add(key);
    return { line, ok: true, book: parsed.data, duplicate };
  });
}
