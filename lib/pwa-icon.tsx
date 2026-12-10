import { ImageResponse } from "next/og";

// Wspólny rysunek ikony aplikacji (otwarta książka na ciemnym tle).
// `padding` to margines wokół książki w ułamku rozmiaru – ikony „maskable”
// potrzebują większego marginesu, bo Android przycina je np. do koła.
export function renderPwaIcon(size: number, padding = 0.18) {
  const inner = Math.round(size * (1 - padding * 2));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#171717",
        }}
      >
        <svg
          width={inner}
          height={inner}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#fafafa"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 7v14" />
          <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
