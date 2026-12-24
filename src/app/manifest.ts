import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "บอร์ดเกม Play Together",
    short_name: "บอร์ดเกม",
    lang: "th",
    start_url: "/",
    display: "standalone",
    theme_color: "#cbff49",
    background_color: "#0a0a0a",
    icons: [
      { src: "/icons/game-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/game-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
