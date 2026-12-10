// Typy i walidacja celów czytelniczych (jeden cel na rok).

export type GoalProgress = {
  year: number;
  target_books: number;
  books_read: number;
};

export const MAX_TARGET_BOOKS = 1000;

/** Procent realizacji celu (0–100, zaokrąglony w dół). */
export function goalPercent(g: Pick<GoalProgress, "target_books" | "books_read">): number {
  if (g.target_books <= 0) return 0;
  return Math.min(100, Math.floor((g.books_read / g.target_books) * 100));
}

/**
 * Sprawdza dane formularza celu. Zwraca rok i liczbę książek albo
 * komunikat błędu po polsku. Baza ma podobne ograniczenia (CHECK).
 */
export function parseGoalForm(
  formData: FormData,
): { data: { year: number; target_books: number } } | { error: string } {
  const year = Number(formData.get("year"));
  const target = Number(String(formData.get("target_books") ?? "").trim());

  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    return { error: "Nieprawidłowy rok." };
  }
  if (!Number.isInteger(target) || target < 1 || target > MAX_TARGET_BOOKS) {
    return { error: `Podaj liczbę książek od 1 do ${MAX_TARGET_BOOKS}.` };
  }
  return { data: { year, target_books: target } };
}

/** Odmiana słowa „książka” po polsku: 1 książka, 2 książki, 5 książek. */
export function booksWord(n: number): string {
  if (n === 1) return "książka";
  const lastTwo = n % 100;
  const last = n % 10;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return "książki";
  return "książek";
}
