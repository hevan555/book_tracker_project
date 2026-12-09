"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { type FormState, parseBookForm } from "@/lib/books";

// Server Actions: kod uruchamiany na serwerze po wysłaniu formularza.
// user_id ustawia baza (default auth.uid()), a RLS pilnuje dostępu.

export async function createBook(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = parseBookForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase.from("books").insert(parsed.data);
  if (error) return { error: "Nie udało się zapisać książki. Spróbuj ponownie." };

  revalidatePath("/books");
  redirect("/books");
}

// `id` jest doklejany przez .bind() na stronie edycji.
export async function updateBook(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = parseBookForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase.from("books").update(parsed.data).eq("id", id);
  if (error) return { error: "Nie udało się zapisać zmian. Spróbuj ponownie." };

  revalidatePath("/books");
  redirect("/books");
}

export async function deleteBook(id: string): Promise<void> {
  const supabase = await createClient();
  await supabase.from("books").delete().eq("id", id);

  revalidatePath("/books");
  redirect("/books");
}
