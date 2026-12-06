import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "GeraKitnet", short_name: "GeraKitnet", description: "Inquilinos, contratos, cobranças e relatórios",
    start_url: "/", scope: "/", display: "standalone", orientation: "portrait", background_color: "#f2f0ec", theme_color: "#f2f0ec", lang: "pt-BR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Cobranças", url: "/cobrancas", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Comprovantes", url: "/comprovantes", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
