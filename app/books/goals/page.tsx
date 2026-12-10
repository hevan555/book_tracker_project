import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { GoalProgressBar } from "@/components/goal-progress";
import { DeleteGoalButton, GoalForm } from "@/components/goal-form";
import { type GoalProgress, booksWord, goalPercent } from "@/lib/goals";
import { deleteGoal, saveGoal } from "./actions";

// Strona celów czytelniczych. Postęp liczy widok stats_goal_progress
// (przeczytane książki z datą ukończenia w danym roku); widok respektuje
// RLS, więc każdy widzi tylko swoje cele.
export default function GoalsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Cele czytelnicze</h1>
      <Suspense fallback={<p className="text-muted-foreground">Wczytywanie…</p>}>
        <Goals />
      </Suspense>
    </div>
  );
}

async function Goals() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stats_goal_progress")
    .select("year, target_books, books_read")
    .order("year", { ascending: false });

  if (error) {
    return <p className="text-destructive">Nie udało się wczytać celów.</p>;
  }

  const goals: GoalProgress[] = data.map((g) => ({
    year: Number(g.year),
    target_books: Number(g.target_books),
    books_read: Number(g.books_read),
  }));

  const currentYear = new Date().getFullYear();
  const current = goals.find((g) => g.year === currentYear);
  const past = goals.filter((g) => g.year !== currentYear);

  return (
    <>
      <section className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <h2 className="font-semibold">Rok {currentYear}</h2>

        {current ? (
          <CurrentGoal goal={current} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Nie masz jeszcze celu na ten rok. Ustaw go poniżej.
          </p>
        )}

        <GoalForm
          key={current?.target_books ?? "new"}
          action={saveGoal}
          year={currentYear}
          currentTarget={current?.target_books}
        />

        {current && (
          <div className="self-start">
            <DeleteGoalButton action={deleteGoal.bind(null, currentYear)} />
          </div>
        )}
      </section>

      {past.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Poprzednie lata</h2>
          <ul className="flex flex-col gap-3">
            {past.map((g) => (
              <li key={g.year} className="rounded-xl border bg-card p-4 shadow-sm">
                <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium">{g.year}</span>
                  <span className="text-muted-foreground">
                    {g.books_read} / {g.target_books} ({goalPercent(g)}%)
                    {g.books_read >= g.target_books && " 🎉"}
                  </span>
                </div>
                <GoalProgressBar goal={g} size="sm" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function CurrentGoal({ goal }: { goal: GoalProgress }) {
  const done = goal.books_read >= goal.target_books;
  const left = goal.target_books - goal.books_read;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-3xl font-bold">
        {goal.books_read} / {goal.target_books}
        <span className="ml-2 text-base font-normal text-muted-foreground">
          ({goalPercent(goal)}%)
        </span>
      </p>
      <GoalProgressBar goal={goal} />
      <p className="text-sm text-muted-foreground">
        {done
          ? "🎉 Cel osiągnięty!"
          : `Do celu jeszcze ${left} ${booksWord(left)}.`}
      </p>
    </div>
  );
}
