import { expect, type APIRequestContext, type Page } from "@playwright/test";

/** `.env` dagi birinchi admin email (playwright.config `dotenv` orqali yuklaydi). */
export const ADMIN_EMAIL =
  process.env.ADMIN_EMAILS?.split(",")[0]?.trim() || "admin@aniquestuz.com";

/** Noyob email: har bir test ishtirokchisi alohida foydalanuvchi bo‘lishi uchun. */
export function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}@example.com`;
}

/** Demo login orqali tizimga kirish (ENABLE_DEMO_LOGIN=true bo‘lishi kerak). */
export async function loginDemo(page: Page, name: string, email: string): Promise<void> {
  await page.goto("/uz/login");
  await page.locator("#login-name").fill(name);
  await page.locator("#login-email").fill(email);
  await page.getByRole("button", { name: /Demo hisob bilan kirish/ }).click();
  await page.waitForURL("**/profile", { timeout: 45_000 });
}

/** Bugungi kunlik challenge mavjudligini kafolatlaydi (cron endpoint orqali, idempotent). */
export async function ensureTodayChallenge(request: APIRequestContext): Promise<void> {
  const secret = process.env.CRON_SECRET;
  if (!secret) return;
  const response = await request.post("/api/cron/daily", {
    headers: { Authorization: `Bearer ${secret}` },
  });
  expect(response.status(), "POST /api/cron/daily").toBe(200);
  const body = (await response.json()) as { ok?: boolean; date?: string };
  expect(body.ok).toBe(true);
  expect(body.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
}

/** Sahifa React tomonidan hydratatsiya qilinishini kutadi (theme toggle ikonkasi almashadi). */
export async function waitForHydration(page: Page): Promise<void> {
  await page
    .locator('button[aria-label="Mavzu"] svg.lucide-sun')
    .first()
    .waitFor({ state: "attached", timeout: 30_000 })
    .catch(() => undefined);
  await page.waitForLoadState("networkidle");
}

/** Gorizontal overflow yo‘qligini tekshiradi (mobil-first talabi). */
export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, "horizontal overflow (px)").toBeLessThanOrEqual(1);
}

/** Sahifadagi <h1> lar soni 1 ta ekanligini tekshiradi. */
export async function expectSingleH1(page: Page): Promise<void> {
  await expect(page.locator("h1")).toHaveCount(1);
}
