// Wspólne typy i etykiety dla książek (używane przez listę, formularz i akcje).

export const BOOK_STATUSES = ["to_read", "reading", "read", "abandoned"] as const;
export type BookStatus = (typeof BOOK_STATUSES)[number];

export const STATUS_LABELS: Record<BookStatus, string> = {
  to_read: "Do przeczytania",
  reading: "Czytam",
  read: "Przeczytana",
  abandoned: "Porzucona",
};

export type Book = {
  id: string;
  title: string;
  author: string | null;
  genre: string | null;
  rating: number | null;
  status: BookStatus;
  pages: number | null;
  isbn: string | null;
  started_at: string | null;
  finished_at: string | null;
  notes: string | null;
};

/** Formatuje datę z bazy (RRRR-MM-DD) po polsku, np. „9 gru 2026”. */
export function formatDate(value: string | null): string | null {
  if (!value) return null;
  return new Date(`${value}T00:00:00`).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Wynik akcji formularza: komunikat błędu do pokazania użytkownikowi. */
export type FormState = { error: string | null };

export type BookInput = Omit<Book, "id">;

/**
 * Odczytuje i sprawdza dane z formularza. Zwraca gotowy obiekt do zapisu
 * albo komunikat błędu po polsku. Baza ma te same ograniczenia (CHECK),
 * ale sprawdzamy je wcześniej, żeby pokazać czytelny komunikat.
 */
export function parseBookForm(
  formData: FormData,
): { data: BookInput } | { error: string } {
  return parseBookFields((name) => formData.get(name));
}

/**
 * Wspólna walidacja pól książki: używa jej formularz, import CSV
 * (podgląd w przeglądarce) i akcja importu na serwerze. `get` zwraca
 * surową wartość pola o podanej nazwie (np. „title”, „rating”).
 */
export function parseBookFields(
  get: (name: keyof BookInput) => unknown,
): { data: BookInput } | { error: string } {
  const text = (name: keyof BookInput) => {
    const raw = get(name);
    const v = raw === null || raw === undefined ? "" : String(raw).trim();
    return v === "" ? null : v;
  };
  const int = (name: keyof BookInput) => {
    const v = text(name);
    return v === null ? null : Number(v);
  };

  const title = text("title");
  if (!title) return { error: "Podaj tytuł książki." };
  if (title.length > 300) return { error: "Tytuł może mieć najwyżej 300 znaków." };

  const status = text("status") ?? "read";
  if (!BOOK_STATUSES.includes(status as BookStatus)) {
    return { error: "Nieprawidłowy status." };
  }

  const rating = int("rating");
  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 10)) {
    return { error: "Ocena musi być liczbą od 1 do 10." };
  }

  const pages = int("pages");
  if (pages !== null && (!Number.isInteger(pages) || pages <= 0)) {
    return { error: "Liczba stron musi być dodatnią liczbą całkowitą." };
  }

  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  const started_at = text("started_at");
  const finished_at = text("finished_at");
  const isValidDate = (v: string) =>
    dateRe.test(v) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);
  if ((started_at && !isValidDate(started_at)) || (finished_at && !isValidDate(finished_at))) {
    return { error: "Nieprawidłowy format daty." };
  }
  if (started_at && finished_at && finished_at < started_at) {
    return { error: "Data ukończenia nie może być wcześniejsza niż data rozpoczęcia." };
  }

  return {
    data: {
      title,
      author: text("author"),
      genre: text("genre"),
      rating,
      status: status as BookStatus,
      pages,
      isbn: text("isbn"),
      started_at,
      finished_at,
      notes: text("notes"),
    },
  };
}

// ---------- Filtrowanie i sortowanie (parametry w URL) ----------

export const SORT_OPTIONS = {
  finished_desc: "Ukończone: najnowsze",
  finished_asc: "Ukończone: najstarsze",
  title_asc: "Tytuł A–Z",
  author_asc: "Autor A–Z",
  rating_desc: "Ocena: najwyższa",
  rating_asc: "Ocena: najniższa",
  created_desc: "Ostatnio dodane",
} as const;
export type SortOption = keyof typeof SORT_OPTIONS;
export const DEFAULT_SORT: SortOption = "finished_desc";

export type BookFilters = {
  q: string;
  status: BookStatus | null;
  genre: string | null;
  minRating: number | null;
  sort: SortOption;
};

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Odczytuje filtry z parametrów URL. Wartości spoza dozwolonej listy
 * są ignorowane (zamieniane na domyślne), więc do zapytania nigdy nie
 * trafi nic nieoczekiwanego.
 */
export function parseBookFilters(params: SearchParams): BookFilters {
  const get = (name: string) => {
    const v = params[name];
    return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
  };

  const status = get("status");
  const sort = get("sort");
  const rating = Number(get("rating"));

  return {
    q: get("q").slice(0, 100),
    status: BOOK_STATUSES.includes(status as BookStatus)
      ? (status as BookStatus)
      : null,
    genre: get("genre").slice(0, 100) || null,
    minRating:
      Number.isInteger(rating) && rating >= 1 && rating <= 10 ? rating : null,
    sort: sort in SORT_OPTIONS ? (sort as SortOption) : DEFAULT_SORT,
  };
}

/** Czy użytkownik ustawił jakikolwiek filtr (sortowanie się nie liczy). */
export function hasActiveFilters(f: BookFilters): boolean {
  return Boolean(f.q || f.status || f.genre || f.minRating);
}
