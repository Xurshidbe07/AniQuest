import { test, expect } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

test.describe("Anime savollari (trivia) rejimi", () => {
  test("mehmon klaviatura bilan 5 raund o‘ynaydi va natijalarni ko‘radi", async ({ page }) => {
    await page.goto("/uz/play/trivia");
    await expect(page.getByText("O‘yinni sozlang").first()).toBeVisible();

    await page.getByRole("button", { name: "5 raund", exact: true }).click();
    await page.getByRole("button", { name: /O‘yinni boshlash/ }).click();
    await page.waitForFunction(() => document.body.innerText.includes("1/5-raund"), null, {
      timeout: 45_000,
    });

    for (let roundNo = 1; roundNo <= 5; roundNo++) {
      if (roundNo > 1) {
        await page.waitForFunction((n) => document.body.innerText.includes(`${n}/5-raund`), roundNo, {
          timeout: 30_000,
        });
      }

      // 4 ta variant
      const options = page.locator("main button[aria-pressed]");
      await expect(options).toHaveCount(4);

      // Klaviatura: "1" birinchi variantni tanlaydi
      await page.keyboard.press("1");
      const status = page.locator('[role="status"][aria-live="polite"]').first();
      await expect(status).toBeVisible({ timeout: 20_000 });
      await expect(status).toContainText(/To‘g‘ri!|Noto‘g‘ri|Vaqt tugadi!/);
      // To‘g‘ri javob har doim ko‘rsatiladi
      await expect(status).toContainText("To‘g‘ri javob:");

      if (roundNo < 5) {
        // Enter — keyingi savol (tugma avtomatik fokusda)
        await page.keyboard.press("Enter");
      }
    }

    // Oxirgi savoldan keyin Enter natijalar ekranini ochadi
    await page.keyboard.press("Enter");
    await expect(page.getByText("O‘yin yakunlandi!").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("ul.divide-y > li")).toHaveCount(5);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    await expectNoHorizontalOverflow(page);
  });
});
