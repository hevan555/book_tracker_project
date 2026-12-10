"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { type FormState } from "@/lib/books";
import { parseGoalForm } from "@/lib/goals";

// Server Actions celów. RLS pilnuje, by każdy zmieniał tylko swoje cele.

// Ustawia nowy cel albo zmienia istniejący (upsert po kluczu user_id + rok).
export async function saveGoal(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = parseGoalForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return { error: "Zaloguj się ponownie." };

  const { error } = await supabase
    .from("reading_goals")
    .upsert({ user_id: userId, ...parsed.data }, { onConflict: "user_id,year" });
  if (error) return { error: "Nie udało się zapisać celu. Spróbuj ponownie." };

  revalidatePath("/books", "layout");
  return { error: null };
}

// `year` jest doklejany przez .bind() na stronie celów.
export async function deleteGoal(year: number): Promise<void> {
  const supabase = await createClient();
  await supabase.from("reading_goals").delete().eq("year", year);

  revalidatePath("/books", "layout");
}
