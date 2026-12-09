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
