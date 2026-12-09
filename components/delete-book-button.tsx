"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

// Przycisk usuwania. Komponent kliencki, bo przed wysłaniem pyta
// o potwierdzenie. Samo usunięcie robi Server Action `action`.
export function DeleteBookButton({ action }: { action: () => Promise<void> }) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("Na pewno usunąć tę książkę? Tego nie da się cofnąć.")) {
          e.preventDefault();
        }
      }}
    >
      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="destructive" disabled={pending} className="w-full sm:w-auto">
      {pending ? "Usuwanie…" : "Usuń książkę"}
    </Button>
  );
}
