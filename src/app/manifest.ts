import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AniQuest",
    short_name: "AniQuest",
    description:
      "Anime qahramonlari, openinglar, trivia va kunlik challenge — sevimli animelaringiz bo‘yicha bilimingizni sinang.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b1117",
    theme_color: "#dc2626",
    lang: "uz",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
