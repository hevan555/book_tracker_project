import { renderPwaIcon } from "@/lib/pwa-icon";

// Ikona dla iPhone'a („Dodaj do ekranu początkowego”).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return renderPwaIcon(180);
}
