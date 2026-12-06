import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "Kitnets Beth", short_name: "Kitnets", description: "Inquilinos, contratos, cobranças e relatórios",
    start_url: "/", scope: "/", display: "standalone", orientation: "portrait", background_color: "#f7f5f0", theme_color: "#2d6a4f", lang: "pt-BR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Cobranças", url: "/cobrancas", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Novo inquilino", url: "/inquilinos/novo", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
