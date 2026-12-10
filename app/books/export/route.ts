import Papa from "papaparse";
import { createClient } from "@/lib/supabase/server";
import { CSV_COLUMNS } from "@/lib/csv";

// GET /books/export: pobiera wszystkie książki zalogowanego użytkownika
// jako plik CSV. RLS sprawia, że zapytanie widzi tylko jego wiersze.
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Brak dostępu", { status: 401 });

  // Supabase zwraca najwyżej 1000 wierszy naraz, więc pobieramy stronami.
  const PAGE = 1000;
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("books")
      .select(CSV_COLUMNS.join(","))
      .order("created_at")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) return new Response("Nie udało się pobrać książek", { status: 500 });
    rows.push(...(data as unknown as Record<string, unknown>[]));
    if (data.length < PAGE) break;
  }

  const csv = Papa.unparse(
    { fields: [...CSV_COLUMNS], data: rows },
    // Wartości zaczynające się od =, +, -, @ dostają apostrof, żeby Excel
    // nie potraktował ich jak formuły. Import zdejmuje go z powrotem.
    { escapeFormulae: true },
  );
  const date = new Date().toISOString().slice(0, 10);

  // BOM (﻿) mówi Excelowi, że plik jest w UTF-8 (polskie znaki).
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="biblioteczka-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
