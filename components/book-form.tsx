"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  type Book,
  type FormState,
  BOOK_STATUSES,
  STATUS_LABELS,
} from "@/lib/books";

// Formularz książki, wspólny dla dodawania i edycji. Jest komponentem
// klienckim tylko po to, by pokazać błąd i stan „Zapisywanie…”;
// samo zapisywanie robi Server Action przekazana w `action`.
export function BookForm({
  action,
  book,
  submitLabel,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  book?: Book;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field label="Tytuł *" htmlFor="title">
        <Input id="title" name="title" required maxLength={300} defaultValue={book?.title} />
      </Field>
      <Field label="Autor" htmlFor="author">
        <Input id="author" name="author" defaultValue={book?.author ?? ""} />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Status" htmlFor="status">
          <NativeSelect id="status" name="status" defaultValue={book?.status ?? "read"}>
            {BOOK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Ocena" htmlFor="rating">
          <NativeSelect id="rating" name="rating" defaultValue={book?.rating?.toString() ?? ""}>
            <option value="">Brak</option>
            {Array.from({ length: 10 }, (_, i) => 10 - i).map((n) => (
              <option key={n} value={n}>
                {n}/10
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Gatunek" htmlFor="genre">
          <Input id="genre" name="genre" defaultValue={book?.genre ?? ""} />
        </Field>
        <Field label="Liczba stron" htmlFor="pages">
          <Input id="pages" name="pages" type="number" inputMode="numeric" min={1} defaultValue={book?.pages ?? ""} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Rozpoczęta" htmlFor="started_at">
          <Input id="started_at" name="started_at" type="date" defaultValue={book?.started_at ?? ""} />
        </Field>
        <Field label="Ukończona" htmlFor="finished_at">
          <Input id="finished_at" name="finished_at" type="date" defaultValue={book?.finished_at ?? ""} />
        </Field>
      </div>

      <Field label="ISBN" htmlFor="isbn">
        <Input id="isbn" name="isbn" inputMode="numeric" defaultValue={book?.isbn ?? ""} />
      </Field>
      <Field label="Notatki" htmlFor="notes">
        <Textarea id="notes" name="notes" rows={4} defaultValue={book?.notes ?? ""} />
      </Field>

      {state.error && (
        <p role="alert" className="text-sm text-red-500">
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={pending} className="flex-1 sm:flex-none">
          {pending ? "Zapisywanie…" : submitLabel}
        </Button>
        <Button asChild variant="outline">
          <Link href="/books">Anuluj</Link>
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}
