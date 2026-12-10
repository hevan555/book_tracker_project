import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { CsvImport } from "@/components/csv-import";
import { bookKey } from "@/lib/csv";

// Strona importu. Serwer przekazuje tylko klucze (tytuł + autor) książek
// już zapisanych, żeby podgląd mógł oznaczyć duplikaty.
export default function ImportPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Import z CSV</h1>
      <p className="text-sm text-muted-foreground">
        Wgraj eksport z Goodreads (My Books → Import and export → Export
        Library) albo plik wyeksportowany z tej aplikacji. Przed zapisem
        zobaczysz podgląd i wybierzesz, które książki dodać.
      </p>
      <Suspense fallback={<p className="text-muted-foreground">Wczytywanie…</p>}>
        <ImportWithExisting />
      </Suspense>
    </div>
  );
}

async function ImportWithExisting() {
  const supabase = await createClient();
  const PAGE = 1000;
  const keys: string[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data } = await supabase
      .from("books")
      .select("title, author")
      .order("id")
      .range(from, from + PAGE - 1);
    if (!data) break;
    keys.push(...data.map((b) => bookKey(b.title, b.author)));
    if (data.length < PAGE) break;
  }
  return <CsvImport existingKeys={keys} />;
}
