import { cn } from "@/lib/utils";
import { type GoalProgress, goalPercent } from "@/lib/goals";

// Pasek postępu celu. Zwykły <div> o szerokości równej procentowi,
// bez dodatkowych bibliotek. Działa jako Server Component.
export function GoalProgressBar({
  goal,
  size = "md",
}: {
  goal: Pick<GoalProgress, "target_books" | "books_read">;
  size?: "sm" | "md";
}) {
  const percent = goalPercent(goal);
  const done = goal.books_read >= goal.target_books;

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={goal.target_books}
      aria-valuenow={goal.books_read}
      aria-label={`Przeczytano ${goal.books_read} z ${goal.target_books}`}
      className={cn(
        "w-full overflow-hidden rounded-full bg-secondary",
        size === "sm" ? "h-2" : "h-4",
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all",
          done ? "bg-green-500" : "bg-primary",
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
