"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type FormState } from "@/lib/books";
import { MAX_TARGET_BOOKS } from "@/lib/goals";

// Formularz celu na dany rok: ustawienie nowego albo zmiana istniejącego.
// Kliencki tylko po to, by pokazać błąd i stan „Zapisywanie…”.
export function GoalForm({
  action,
  year,
  currentTarget,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  year: number;
  currentTarget?: number;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="year" value={year} />
      <Label htmlFor="target_books">Ile książek chcesz przeczytać w {year}?</Label>
      <div className="flex gap-2">
        <Input
          id="target_books"
          name="target_books"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_TARGET_BOOKS}
          required
          defaultValue={currentTarget ?? ""}
          className="w-28"
        />
        <Button type="submit" disabled={pending} className="flex-1 sm:flex-none">
          {pending ? "Zapisywanie…" : currentTarget ? "Zmień cel" : "Ustaw cel"}
        </Button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-500">
          {state.error}
        </p>
      )}
    </form>
  );
}

// Przycisk usunięcia celu z potwierdzeniem.
export function DeleteGoalButton({ action }: { action: () => Promise<void> }) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("Na pewno usunąć ten cel?")) e.preventDefault();
      }}
    >
      <DeleteSubmit />
    </form>
  );
}

function DeleteSubmit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="ghost" size="sm" disabled={pending} className="text-destructive">
      {pending ? "Usuwanie…" : "Usuń cel"}
    </Button>
  );
}
