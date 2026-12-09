import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { BookForm } from "@/components/book-form";
import { DeleteBookButton } from "@/components/delete-book-button";
import { type Book } from "@/lib/books";
import { deleteBook, updateBook } from "../../actions";

export default function EditBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Edytuj książkę</h1>
      <Suspense fallback={<p className="text-muted-foreground">Wczytywanie…</p>}>
        <EditBook params={params} />
      </Suspense>
    </div>
  );
}

async function EditBook({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  // Dzięki RLS cudza książka po prostu nie zostanie znaleziona.
  const { data: book } = await supabase
    .from("books")
    .select(
      "id, title, author, genre, rating, status, pages, isbn, started_at, finished_at, notes",
    )
    .eq("id", id)
    .maybeSingle<Book>();

  if (!book) notFound();

  return (
    <>
      <BookForm
        action={updateBook.bind(null, book.id)}
        book={book}
        submitLabel="Zapisz zmiany"
      />
      <hr className="my-2" />
      <DeleteBookButton action={deleteBook.bind(null, book.id)} />
    </>
  );
}
