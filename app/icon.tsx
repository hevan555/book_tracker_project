import { renderPwaIcon } from "@/lib/pwa-icon";

// Ikona w karcie przeglądarki.
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return renderPwaIcon(32, 0.12);
}
