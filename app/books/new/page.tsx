import { BookForm } from "@/components/book-form";
import { createBook } from "../actions";

export default function NewBookPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Dodaj książkę</h1>
      <BookForm action={createBook} submitLabel="Dodaj książkę" />
    </div>
  );
}
