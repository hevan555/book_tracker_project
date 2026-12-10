"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import Papa from "papaparse";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { STATUS_LABELS } from "@/lib/books";
import {
  type CsvFormat,
  type ImportRow,
  MAX_IMPORT_ROWS,
  buildImportRows,
  detectFormat,
} from "@/lib/csv";
import { importBooks } from "@/app/books/import/actions";

const BATCH = 250;
const FORMAT_LABELS: Record<CsvFormat, string> = {
  goodreads: "Goodreads",
  own: "eksport z Biblioteczki",
};

// Komponent kliencki, bo plik czytamy w przeglądarce (papaparse),
// a użytkownik zaznacza wiersze w podglądzie. Zapis robi Server Action.
export function CsvImport({ existingKeys }: { existingKeys: string[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [format, setFormat] = useState<CsvFormat | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const existing = useMemo(() => new Set(existingKeys), [existingKeys]);

  function reset() {
    setRows(null);
    setFormat(null);
    setSelected(new Set());
    setProgress(null);
  }

  function handleFile(file: File | undefined) {
    setError(null);
    reset();
    if (!file) return;

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.replace(/^﻿/, "").trim(),
      complete: (result) => {
        const fmt = detectFormat(result.meta.fields ?? []);
        if (!fmt) {
          setError(
            "Nie rozpoznano formatu pliku. Oczekiwany jest eksport z Goodreads albo z tej aplikacji.",
          );
          return;
        }
        if (result.data.length === 0) {
          setError("Plik nie zawiera żadnych książek.");
          return;
        }
        if (result.data.length > MAX_IMPORT_ROWS) {
          setError(`Plik ma za dużo wierszy (najwięcej ${MAX_IMPORT_ROWS}).`);
          return;
        }
        const built = buildImportRows(result.data, fmt, existing);
        setFormat(fmt);
        setRows(built);
        // Domyślnie zaznaczamy poprawne wiersze, które nie są duplikatami.
        setSelected(
          new Set(built.filter((r) => r.ok && !r.duplicate).map((r) => r.line)),
        );
      },
      error: () => setError("Nie udało się odczytać pliku."),
    });
  }

  function toggle(line: number, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(line);
      else next.delete(line);
      return next;
    });
  }

  function handleImport() {
    if (!rows) return;
    const books = rows.flatMap((r) => (r.ok && selected.has(r.line) ? [r.book] : []));
    if (books.length === 0) return;
    setError(null);

    startTransition(async () => {
      // Wysyłamy paczkami, żeby nie przekroczyć limitu rozmiaru żądania.
      let done = 0;
      for (let i = 0; i < books.length; i += BATCH) {
        setProgress(`Zapisywanie… ${done} / ${books.length}`);
        const result = await importBooks(books.slice(i, i + BATCH));
        if ("error" in result) {
          setProgress(null);
          setError(
            done > 0
              ? `${result.error} Zapisano już ${done} z ${books.length} książek.`
              : result.error,
          );
          return;
        }
        done += result.inserted;
      }
      router.push("/books");
    });
  }

  const okRows = rows?.filter((r) => r.ok) ?? [];
  const invalidCount = (rows?.length ?? 0) - okRows.length;
  const dupCount = okRows.filter((r) => r.ok && r.duplicate).length;

  return (
    <div className="flex flex-col gap-4">
      <Input
        type="file"
        accept=".csv,text/csv"
        disabled={pending}
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {error && <p className="text-sm text-red-500">{error}</p>}

      {rows && format && (
        <>
          <div className="rounded-xl border bg-card p-3 text-sm">
            <p>
              Format: <strong>{FORMAT_LABELS[format]}</strong>. Wierszy: {rows.length}
              {invalidCount > 0 && <> · z błędem: {invalidCount}</>}
              {dupCount > 0 && <> · możliwe duplikaty: {dupCount}</>}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelected(new Set(okRows.map((r) => r.line)))}
              >
                Zaznacz wszystkie
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelected(new Set())}
              >
                Odznacz wszystkie
              </Button>
            </div>
          </div>

          <ul className="flex flex-col gap-2">
            {rows.map((r) => (
              <li
                key={r.line}
                className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${
                  r.ok ? "bg-card" : "bg-muted/40 opacity-80"
                }`}
              >
                {r.ok ? (
                  <Checkbox
                    className="mt-0.5 h-5 w-5"
                    checked={selected.has(r.line)}
                    onCheckedChange={(v) => toggle(r.line, v === true)}
                    aria-label={`Importuj „${r.book.title}”`}
                  />
                ) : (
                  <span className="mt-0.5 h-5 w-5 shrink-0 text-center">✕</span>
                )}
                <div className="min-w-0 flex-1">
                  {r.ok ? (
                    <>
                      <p className="font-medium break-words">{r.book.title}</p>
                      {r.book.author && (
                        <p className="text-muted-foreground">{r.book.author}</p>
                      )}
                      <div className="mt-1 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
                        <Badge variant="secondary">{STATUS_LABELS[r.book.status]}</Badge>
                        {r.book.rating && <span>★ {r.book.rating}/10</span>}
                        {r.book.genre && <span>{r.book.genre}</span>}
                        {r.book.pages && <span>{r.book.pages} str.</span>}
                        {r.book.finished_at && <span>ukończona {r.book.finished_at}</span>}
                        {r.duplicate && <Badge variant="outline">już jest w biblioteczce</Badge>}
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="font-medium break-words">
                        {r.title ?? "(bez tytułu)"}
                      </p>
                      <p className="text-red-500">
                        Wiersz {r.line}: {r.error}
                      </p>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {/* Przycisk przyklejony do dołu ekranu: wygodny na telefonie przy długiej liście. */}
          <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t bg-background p-4">
            <Button
              type="button"
              className="flex-1"
              disabled={pending || selected.size === 0}
              onClick={handleImport}
            >
              {progress ?? `Importuj zaznaczone (${selected.size})`}
            </Button>
            <Button variant="outline" asChild>
              <Link href="/books">Anuluj</Link>
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
