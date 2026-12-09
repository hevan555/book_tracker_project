// Jedno miejsce, z którego aplikacja czyta adres i klucz Supabase.
// Zmienne NEXT_PUBLIC_ trzeba odczytywać dosłownie (process.env.NAZWA),
// bo Next.js wpisuje ich wartości do kodu podczas budowania.
//
// Klucz: preferujemy NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, ale akceptujemy
// też starszą nazwę NEXT_PUBLIC_SUPABASE_ANON_KEY (ustawia ją m.in.
// integracja Supabase w Vercel). Oba to klucze publiczne, nie service_role.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const hasSupabaseEnv = Boolean(supabaseUrl && supabaseKey);

/** Zwraca adres i klucz albo rzuca błąd, który mówi, czego brakuje. */
export function getSupabaseEnv(): { url: string; key: string } {
  const missing: string[] = [];
  if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!supabaseKey) {
    missing.push(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (lub NEXT_PUBLIC_SUPABASE_ANON_KEY)",
    );
  }
  if (missing.length > 0) {
    // Diagnostyka: same NAZWY zmiennych zawierających „SUPABASE”
    // (bez wartości), żeby było widać np. literówkę albo inny prefiks.
    const seen =
      typeof process !== "undefined" && process.env
        ? Object.keys(process.env).filter((k) => k.includes("SUPABASE"))
        : [];
    const vercelEnv = process.env.VERCEL_ENV ?? "nieznane";
    throw new Error(
      `Brak zmiennych środowiskowych Supabase: ${missing.join(", ")}. ` +
        `Środowisko Vercel: ${vercelEnv}. ` +
        `Widoczne zmienne z „SUPABASE” w nazwie: ${seen.length ? seen.join(", ") : "brak"}. ` +
        "Dodaj je w Vercel (Settings > Environment Variables) dla tego " +
        "środowiska i zrób Redeploy.",
    );
  }
  return { url: supabaseUrl!, key: supabaseKey! };
}
