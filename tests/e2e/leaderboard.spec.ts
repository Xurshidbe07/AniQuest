import { test, expect } from "@playwright/test";
import { expectNoHorizontalOverflow, expectSingleH1, waitForHydration } from "./helpers";

test.describe("Reyting (leaderboard)", () => {
  test("tablar API orqali yangilanadi va URL scope ni aks ettiradi", async ({ page }) => {
    await page.goto("/uz/leaderboard");
    await waitForHydration(page);
    await expect(page.locator("main").getByRole("tab", { name: "Kunlik", exact: true })).toBeVisible();
    await expectSingleH1(page);

    // Boshlang‘ich scope — "all" (URL da scope yo‘q), shuning uchun avval weekly/daily ga o‘tamiz.
    const weeklyResponse = page.waitForResponse(
      (res) => res.url().includes("/api/leaderboard?scope=weekly") && res.status() === 200,
      { timeout: 20_000 },
    );
    await page.getByRole("tab", { name: "Haftalik", exact: true }).click();
    await weeklyResponse;
    await expect(page).toHaveURL(/scope=weekly/);

    const dailyResponse = page.waitForResponse(
      (res) => res.url().includes("/api/leaderboard?scope=daily") && res.status() === 200,
      { timeout: 20_000 },
    );
    await page.getByRole("tab", { name: "Kunlik", exact: true }).click();
    await dailyResponse;
    await expect(page).toHaveURL(/scope=daily/);

    const allResponse = page.waitForResponse(
      (res) => res.url().includes("/api/leaderboard?scope=all") && res.status() === 200,
      { timeout: 20_000 },
    );
    await page.getByRole("tab", { name: "Umumiy", exact: true }).click();
    await allResponse;
    await expect(page).toHaveURL(/scope=all/);

    // Ro‘yxat yoki bo‘sh holat ko‘rinadi
    const mainText = await page.locator("main").innerText();
    expect(mainText).toMatch(/Reyting|reyting/);
  });

  test("API 1 soniyadan tez javob beradi (daily, weekly, all)", async ({ request }) => {
    // Birinchi so‘rov dev-rejimda route kompilyatsiyasini ham o‘z ichiga oladi — avval isitamiz.
    for (const scope of ["daily", "weekly", "all"] as const) {
      await request.get(`/api/leaderboard?scope=${scope}`);
    }
    for (const scope of ["daily", "weekly", "all"] as const) {
      const started = Date.now();
      const response = await request.get(`/api/leaderboard?scope=${scope}`);
      const elapsed = Date.now() - started;
      expect(response.status(), scope).toBe(200);
      const body = (await response.json()) as {
        scope: string;
        items: unknown[];
        backend: string;
        updatedAt: string;
      };
      expect(body.scope).toBe(scope);
      expect(Array.isArray(body.items)).toBe(true);
      expect(["memory", "redis"]).toContain(body.backend);
      expect(elapsed, `${scope} javob vaqti`).toBeLessThan(1000);
    }
  });

  test("noto‘g‘ri scope 400 qaytaradi", async ({ request }) => {
    const response = await request.get("/api/leaderboard?scope=invalid");
    expect(response.status()).toBe(400);
  });

  test("mobil ko‘rinishda gorizontal overflow yo‘q", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/uz/leaderboard?scope=all");
    await expect(page.locator("main")).toBeVisible();
    await page.waitForTimeout(400);
    await expectNoHorizontalOverflow(page);
  });
});
