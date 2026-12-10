"use client";

import { useState } from "react";
import Form from "next/form";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  BOOK_STATUSES,
  STATUS_LABELS,
  SORT_OPTIONS,
  DEFAULT_SORT,
  type BookFilters as Filters,
  hasActiveFilters,
} from "@/lib/books";

// Formularz filtrów. To zwykły formularz GET: po wysłaniu wartości pól
// lądują w adresie (?q=...&status=...), a strona serwerowa na ich podstawie
// pobiera książki. <Form> z Next.js robi to bez przeładowania całej strony.
// Komponent jest kliencki tylko po to, żeby zmiana listy od razu odświeżała
// wyniki i żeby na telefonie dało się zwinąć/rozwinąć filtry.
export function BookFilters({
  filters,
  genres,
}: {
  filters: Filters;
  genres: string[];
}) {
  const active = hasActiveFilters(filters);
  const extraActive = Boolean(
    filters.status || filters.genre || filters.minRating || filters.sort !== DEFAULT_SORT,
  );
  const [open, setOpen] = useState(extraActive);

  // Wysyła formularz od razu po zmianie wartości listy rozwijanej.
  const submitOnChange = (e: React.ChangeEvent<HTMLSelectElement>) =>
    e.currentTarget.form?.requestSubmit();

  return (
    // key: po zmianie URL (np. „Wyczyść filtry”) pola dostają nowe wartości.
    <Form
      key={JSON.stringify(filters)}
      action="/books"
      className="flex flex-col gap-3"
    >
      <div className="flex gap-2">
        <Input
          type="search"
          name="q"
          defaultValue={filters.q}
          placeholder="Szukaj po tytule lub autorze"
          aria-label="Szukaj po tytule lub autorze"
          maxLength={100}
        />
        <Button type="submit" variant="secondary">
          Szukaj
        </Button>
        <Button
          type="button"
          variant="outline"
          className="md:hidden"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          Filtry{extraActive ? " •" : ""}
        </Button>
      </div>

      <div
        className={cn(
          open ? "grid" : "hidden",
          "grid-cols-2 gap-3 md:grid md:grid-cols-4",
        )}
      >
        <div className="flex flex-col gap-1">
          <Label htmlFor="status">Status</Label>
          <NativeSelect
            id="status"
            name="status"
            defaultValue={filters.status ?? ""}
            onChange={submitOnChange}
          >
            <option value="">Wszystkie</option>
            {BOOK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="flex flex-col gap-1">
          <Label htmlFor="genre">Gatunek</Label>
          <NativeSelect
            id="genre"
            name="genre"
            defaultValue={filters.genre ?? ""}
            onChange={submitOnChange}
          >
            <option value="">Wszystkie</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="flex flex-col gap-1">
          <Label htmlFor="rating">Ocena</Label>
          <NativeSelect
            id="rating"
            name="rating"
            defaultValue={filters.minRating?.toString() ?? ""}
            onChange={submitOnChange}
          >
            <option value="">Dowolna</option>
            {[9, 8, 7, 6, 5].map((r) => (
              <option key={r} value={r}>
                {r}+
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="flex flex-col gap-1">
          <Label htmlFor="sort">Sortuj</Label>
          <NativeSelect
            id="sort"
            name="sort"
            defaultValue={filters.sort}
            onChange={submitOnChange}
          >
            {Object.entries(SORT_OPTIONS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {(active || filters.sort !== DEFAULT_SORT) && (
        <Link
          href="/books"
          className="self-start text-sm text-muted-foreground underline underline-offset-4"
        >
          Wyczyść filtry
        </Link>
      )}
    </Form>
  );
}
