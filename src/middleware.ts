import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Barcha sahifa yo‘nalishlari; API, Next.js ichki fayllari va statik fayllar bundan mustasno.
  matcher: ["/((?!api|_next|_vercel|opengraph-image|.*\\..*).*)"],
};
