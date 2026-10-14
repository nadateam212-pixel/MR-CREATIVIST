import type { MetadataRoute } from "next";
import { brand } from "@/lib/brand";
import { getSiteUrl } from "@/lib/site-url";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MR Creativist",
    short_name: "MR Creativist",
    description: brand.tagline,
    id: getSiteUrl(),
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F5F7FB",
    theme_color: "#243B95",
    categories: ["education", "business", "productivity", "shopping"],
    icons: [
      {
        src: "/icons/favicon-96.png",
        sizes: "96x96",
        type: "image/png",
        purpose: "any"
      },
      {
        src: "/icons/icon.png",
        sizes: "880x880",
        type: "image/png",
        purpose: "maskable"
      },
      {
        src: "/icons/logo.png",
        sizes: "880x880",
        type: "image/png",
        purpose: "any"
      }
    ]
  };
}
