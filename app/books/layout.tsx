import { AuthButton } from "@/components/auth-button";
import Link from "next/link";
import { Suspense } from "react";

// Wspólny układ wszystkich stron /books: nagłówek z nawigacją i treść.
export default function BooksLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen flex flex-col">
      <nav className="w-full border-b border-b-foreground/10">
        <div className="mx-auto w-full max-w-3xl flex flex-wrap justify-between items-center gap-3 p-3 px-4 text-sm">
          <Link href="/books" className="font-semibold">
            📚 Moje książki
          </Link>
          <Suspense>
            <AuthButton />
          </Suspense>
        </div>
      </nav>
      <div className="mx-auto w-full max-w-3xl flex-1 p-4">{children}</div>
    </main>
  );
}
