import type { routing } from "@/i18n/routing";
import type messages from "@/messages/uz.json";

type Messages = typeof messages;

declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: Messages;
  }
}
