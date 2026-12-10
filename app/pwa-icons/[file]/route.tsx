import { renderPwaIcon } from "@/lib/pwa-icon";

// Ikony PNG dla manifestu PWA, generowane w kodzie.
// Nazwy kończą się na .png, więc proxy logowania ich nie przechwytuje.
const ICONS: Record<string, { size: number; padding?: number }> = {
  "icon-192.png": { size: 192 },
  "icon-512.png": { size: 512 },
  "maskable-512.png": { size: 512, padding: 0.28 },
};

export function generateStaticParams() {
  return Object.keys(ICONS).map((file) => ({ file }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  const icon = ICONS[file];
  if (!icon) return new Response("Not found", { status: 404 });
  return renderPwaIcon(icon.size, icon.padding);
}
