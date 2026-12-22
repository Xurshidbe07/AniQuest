import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Anime Quiz",
    short_name: "Anime Quiz",
    description:
      "Anime qahramonlari, openinglar, trivia va kunlik challenge — sevimli animelaringiz bo‘yicha bilimingizni sinang.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0b14",
    theme_color: "#8b5cf6",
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
