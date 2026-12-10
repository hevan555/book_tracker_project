"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// Wykresy statystyk. Recharts rysuje w przeglądarce, dlatego ten plik
// jest kliencki. Dane pobiera i przygotowuje strona serwerowa.

export type MonthPoint = { label: string; books: number; pages: number };
export type GenrePoint = { genre: string; books: number; avgRating: number | null };

// Kolory z motywu (globals.css), więc wykres pasuje do trybu jasnego i ciemnego.
const BAR = "hsl(var(--chart-2))";
const AXIS = "hsl(var(--muted-foreground))";
const GRID = "hsl(var(--border))";

const tooltipStyle = {
  contentStyle: {
    background: "hsl(var(--popover))",
    border: "1px solid hsl(var(--border))",
    borderRadius: 8,
    color: "hsl(var(--popover-foreground))",
    fontSize: 13,
  },
  cursor: { fill: "hsl(var(--muted))" },
};

export function BooksPerMonthChart({ data }: { data: MonthPoint[] }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis
            dataKey="label"
            tick={{ fill: AXIS, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            interval={0}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: AXIS, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            {...tooltipStyle}
            formatter={(value, _name, item) => [
              `${value} (${(item.payload as MonthPoint).pages} str.)`,
              "Książki",
            ]}
          />
          <Bar dataKey="books" fill={BAR} radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BooksPerGenreChart({ data }: { data: GenrePoint[] }) {
  // Wysokość rośnie z liczbą gatunków, żeby słupki się nie ściskały.
  const height = Math.max(120, data.length * 36 + 24);
  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
        >
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fill: AXIS, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="genre"
            width={110}
            tick={{ fill: AXIS, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: string) => (v.length > 16 ? `${v.slice(0, 15)}…` : v)}
          />
          <Tooltip
            {...tooltipStyle}
            formatter={(value, _name, item) => {
              const avg = (item.payload as GenrePoint).avgRating;
              return [avg ? `${value} (śr. ocena ${avg})` : value, "Książki"];
            }}
          />
          <Bar dataKey="books" fill={BAR} radius={[0, 4, 4, 0]} maxBarSize={24} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
