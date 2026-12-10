import type { MetadataRoute } from "next";

// Manifest PWA – Next.js udostępnia go pod /manifest.webmanifest.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Biblioteczka",
    short_name: "Biblioteczka",
    description: "Twoja prywatna biblioteczka przeczytanych książek",
    lang: "pl",
    start_url: "/books",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#171717",
    icons: [
      { src: "/pwa-icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
