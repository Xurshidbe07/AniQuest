import { test, expect, type Page } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

async function audioTokenInfo(page: Page): Promise<{ src: string; keys: string; t: string | null }> {
  const src = await page.evaluate(() => document.querySelector("audio")?.getAttribute("src") ?? "");
  const token = src.replace("/api/audio/opening/", "");
  let payload: Record<string, unknown> | null = null;
  try {
    payload = JSON.parse(Buffer.from(token.split(".")[0] ?? "", "base64url").toString("utf8"));
  } catch {
    payload = null;
  }
  return {
    src,
    keys: payload ? Object.keys(payload).sort().join(",") : "",
    t: typeof payload?.t === "string" ? payload.t : null,
  };
}

test.describe("Openingni top rejimi", () => {
  test("mehmon audio bosqichlarini ochadi (3→6→10→15s) va 10 raund o‘ynaydi", async ({ page }) => {
    await page.goto("/uz/play/opening");
    await expect(page.getByText("O‘yinni sozlang").first()).toBeVisible();

    await page.getByRole("button", { name: "10 raund", exact: true }).click();
    await page.getByRole("button", { name: /O‘yinni boshlash/ }).click();
    await page.waitForFunction(() => document.body.innerText.includes("1/10-raund"), null, {
      timeout: 45_000,
    });
    await page.waitForTimeout(500);

    // Audio URL opaque: faqat t/oid/sec/exp, anime nomi yo‘q
    const first = await audioTokenInfo(page);
    expect(first.src).toMatch(/^\/api\/audio\/opening\/[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    expect(first.t).toBe("aud");
    expect(first.keys).toBe("exp,oid,sec,t");
    expect(first.src.toLowerCase()).not.toContain("title");
    expect(first.src.toLowerCase()).not.toContain("anime");

    // 1-bosqich: 3 soniya
    await expect(page.getByText("3 soniyalik parcha").first()).toBeVisible();

    // Bosqichma-bosqich ochish: 3 -> 6 -> 10 -> 15
    for (const label of ["6 soniyalik parcha", "10 soniyalik parcha", "15 soniyalik parcha"]) {
      await page.getByRole("button", { name: /Keyingi bosqich/ }).click();
      await expect(page.getByText(label).first()).toBeVisible({ timeout: 15_000 });
    }
    const maxButton = page.getByRole("button", { name: /Maksimal bosqich/ });
    await expect(maxButton).toBeVisible();
    await expect(maxButton).toBeDisabled();

    // 10 raund: noto‘g‘ri javoblar, feedbackda anime va qo‘shiq nomi ko‘rinadi
    for (let roundNo = 1; roundNo <= 10; roundNo++) {
      if (roundNo > 1) {
        await page.waitForFunction((n) => document.body.innerText.includes(`${n}/10-raund`), roundNo, {
          timeout: 30_000,
        });
        await page.waitForTimeout(350);
        const current = await audioTokenInfo(page);
        expect(current.src).toMatch(/^\/api\/audio\/opening\//);
        expect(current.keys).toBe("exp,oid,sec,t");
      }

      await page.locator("#opening-answer").fill("zzzz e2e notogri anime");
      await page.getByRole("button", { name: "Javob berish", exact: true }).click();

      const status = page.locator('[role="status"][aria-live="polite"]').first();
      await expect(status).toBeVisible({ timeout: 20_000 });
      await expect(status).toContainText("To‘g‘ri javob:");
      if (roundNo === 1) {
        await expect(status).toContainText("Qo‘shiq:");
      }

      if (roundNo < 10) {
        await page.getByRole("button", { name: "Keyingi raund", exact: true }).click();
      } else {
        await page.getByRole("button", { name: "O‘yinni yakunlash", exact: true }).click();
      }
    }

    await expect(page.getByText("O‘yin yakunlandi!").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("ul.divide-y > li")).toHaveCount(10);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    await expectNoHorizontalOverflow(page);
  });
});
