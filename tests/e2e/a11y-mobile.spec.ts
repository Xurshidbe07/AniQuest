import { test, expect } from "@playwright/test";
import { expectNoHorizontalOverflow, expectSingleH1 } from "./helpers";

const PAGES = [
  "/uz",
  "/uz/play/character",
  "/uz/play/trivia",
  "/uz/play/opening",
  "/uz/daily",
  "/uz/leaderboard",
  "/uz/privacy",
  "/uz/terms",
] as const;

test.describe("Kirish imkoniyati (a11y) va mobil-first", () => {
  test("har bir asosiy sahifada bitta h1, #main va skip-link mavjud", async ({ page }) => {
    for (const path of PAGES) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expectSingleH1(page);
      await expect(page.locator("main#main")).toBeVisible();
      await expect(page.locator('a[href="#main"]')).toHaveCount(1);
    }
  });

  test("skip-link klaviatura bilan fokuslanganda ko‘rinadi va #main ga olib boradi", async ({
    page,
  }) => {
    await page.goto("/uz");
    await page.keyboard.press("Tab");
    const skip = page.locator('a[href="#main"]');
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });

  test("mobil viewportda (390×844) asosiy sahifalarda gorizontal overflow yo‘q", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.locator("main#main")).toBeVisible();
      await page.waitForTimeout(250);
      await expectNoHorizontalOverflow(page);
    }
  });

  test("rasmlarning alt matni va tugmalarning accessible nomi bor", async ({ page }) => {
    await page.goto("/uz");
    const images = page.locator("main img");
    const count = await images.count();
    for (let i = 0; i < count; i++) {
      const img = images.nth(i);
      const alt = await img.getAttribute("alt");
      expect(alt, `img #${i} alt`).not.toBeNull();
      expect((alt ?? "").trim().length, `img #${i} alt bo‘sh emas`).toBeGreaterThan(0);
    }

    const unnamedButtons = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll("button")];
      return buttons.filter((button) => {
        const name =
          button.getAttribute("aria-label") ??
          button.textContent?.trim() ??
          button.getAttribute("title") ??
          "";
        return name.length === 0;
      }).length;
    });
    expect(unnamedButtons, "nomsiz tugmalar soni").toBe(0);
  });
});
