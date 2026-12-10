"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { type BookInput, parseBookFields } from "@/lib/books";

/** Najwięcej książek w jednym wywołaniu (klient wysyła dane paczkami). */
const MAX_BATCH = 250;

export type ImportResult = { error: string } | { inserted: number };

/**
 * Zapisuje paczkę książek z importu CSV. Dane przyszły z przeglądarki,
 * więc sprawdzamy je ponownie: nie ufamy temu, co pokazał podgląd.
 * user_id ustawia baza (default auth.uid()), a RLS pilnuje dostępu.
 */
export async function importBooks(books: BookInput[]): Promise<ImportResult> {
  if (!Array.isArray(books) || books.length === 0) {
    return { error: "Brak książek do zaimportowania." };
  }
  if (books.length > MAX_BATCH) {
    return { error: "Za dużo książek w jednej paczce." };
  }

  const clean: BookInput[] = [];
  for (const [i, book] of books.entries()) {
    if (typeof book !== "object" || book === null) {
      return { error: `Nieprawidłowe dane w pozycji ${i + 1}.` };
    }
    const parsed = parseBookFields((name) => book[name]);
    if ("error" in parsed) return { error: `Pozycja ${i + 1}: ${parsed.error}` };
    clean.push(parsed.data);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("books").insert(clean);
  if (error) return { error: "Nie udało się zapisać książek. Spróbuj ponownie." };

  revalidatePath("/books");
  return { inserted: clean.length };
}
