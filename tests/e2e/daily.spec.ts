import { test, expect } from "@playwright/test";
import { ensureTodayChallenge, expectNoHorizontalOverflow, loginDemo, uniqueEmail } from "./helpers";

test.describe("Kunlik challenge", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test.beforeAll(async ({ request }) => {
    await ensureTodayChallenge(request);
  });

  test("mehmon daily sahifasida login CTA ko‘radi", async ({ page }) => {
    await page.goto("/uz/daily");
    await expect(page.getByText("Kunlik challenge uchun hisobingizga kiring").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Kirish/ }).first()).toBeVisible();
  });

  test("a’zo kunlik challenge’ni bir marta o‘ynaydi: natija, streak, qayta urinish 409, reyting", async ({
    page,
  }) => {
    const stamp = Date.now();
    const name = `E2E Daily ${stamp}`;
    await loginDemo(page, name, uniqueEmail("e2e-daily"));

    await page.goto("/uz/daily");
    await expect(page.getByText("Bugungi challenge’ni boshlash").first()).toBeVisible();
    await page.getByRole("button", { name: /Bugungi challenge’ni boshlash/ }).click();
    await page.waitForFunction(() => document.body.innerText.includes("1/5-raund"), null, {
      timeout: 45_000,
    });
    await page.waitForTimeout(400);

    const kinds: string[] = [];
    for (let roundNo = 1; roundNo <= 5; roundNo++) {
      if (roundNo > 1) {
        await page.waitForFunction((n) => document.body.innerText.includes(`${n}/5-raund`), roundNo, {
          timeout: 30_000,
        });
        await page.waitForTimeout(350);
      }

      const isCharacter = (await page.locator("#daily-character-answer").count()) > 0;
      const isOpening = (await page.locator("#daily-opening-answer").count()) > 0;
      kinds.push(isCharacter ? "character" : isOpening ? "opening" : "trivia");

      if (isCharacter) {
        const box = page.locator("#daily-character-answer");
        await box.fill(`E2E xato ${roundNo}-1`);
        await page.getByRole("button", { name: "Javob berish", exact: true }).click();
        await expect(page.getByText("Urinishlar: 2").first()).toBeVisible({ timeout: 20_000 });
        await box.fill(`E2E xato ${roundNo}-2`);
        await page.getByRole("button", { name: "Javob berish", exact: true }).click();
        await expect(page.getByText("Urinishlar: 1").first()).toBeVisible({ timeout: 20_000 });
        await box.fill(`E2E xato ${roundNo}-3`);
        await page.getByRole("button", { name: "Javob berish", exact: true }).click();
        await expect(page.getByText("To‘g‘ri javob:").first()).toBeVisible({ timeout: 20_000 });
      } else if (isOpening) {
        await page.locator("#daily-opening-answer").fill("E2E xato anime");
        await page.getByRole("button", { name: "Javob berish", exact: true }).click();
        await expect(page.getByText("To‘g‘ri javob:").first()).toBeVisible({ timeout: 20_000 });
      } else {
        await page.keyboard.press("1");
        const status = page.locator('[role="status"][aria-live="polite"]').first();
        await expect(status).toBeVisible({ timeout: 20_000 });
        await expect(status).toContainText(/To‘g‘ri!|Noto‘g‘ri/);
        await expect(status).toContainText(/Izoh|To‘g‘ri javob:/);
      }

      if (roundNo < 5) {
        await page.getByRole("button", { name: "Keyingi raund", exact: true }).click();
      } else {
        await page.getByRole("button", { name: "Kunlik challenge natijasi", exact: true }).click();
      }
    }

    expect(kinds.filter((kind) => kind === "character")).toHaveLength(2);
    expect(kinds.filter((kind) => kind === "opening")).toHaveLength(1);
    expect(kinds.filter((kind) => kind === "trivia")).toHaveLength(2);

    // Natija ekrani
    await expect(page.getByText("Sizning ballingiz").first()).toBeVisible({ timeout: 30_000 });
    const grid = page.locator('[role="img"][aria-label^="Raundlar natijasi"]').first();
    await expect(grid).toBeVisible();
    expect(Array.from((await grid.innerText()).replace(/\s+/g, ""))).toHaveLength(5);

    // OG kartochka yuklandi
    await page.waitForFunction(
      () => {
        const img = document.querySelector('img[alt^="Anime Quiz kunlik challenge natijasi"]');
        return Boolean(img && img.complete && img.naturalWidth > 0);
      },
      null,
      { timeout: 45_000 },
    );

    // Natijani ulashish
    await page.getByRole("button", { name: /Natijani ulashish/ }).click();
    await expect(page.getByRole("button", { name: /Natija nusxalandi!/ })).toBeVisible({
      timeout: 15_000,
    });
    const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ""));
    expect(clip).toContain("Anime Quiz");
    expect(clip).toContain("Streak:");

    // API: bugungi holat
    const statusRes = await page.request.get("/api/daily");
    expect(statusRes.status()).toBe(200);
    const dailyStatus = (await statusRes.json()) as {
      played: boolean;
      share?: { grid: string; rank: number; score: number; currentStreak: number };
      stats: { currentStreak: number; bestStreak: number };
    };
    expect(dailyStatus.played).toBe(true);
    expect(Array.from(dailyStatus.share?.grid ?? "")).toHaveLength(5);
    expect(typeof dailyStatus.share?.rank).toBe("number");
    expect(dailyStatus.share?.currentStreak).toBe(1);
    expect(dailyStatus.stats.currentStreak).toBe(1);

    // Ikkinchi urinish taqiqlanadi
    const second = await page.request.post("/api/daily/start", { data: {} });
    expect(second.status()).toBe(409);
    const secondBody = (await second.json()) as { error?: { code?: string } };
    expect(secondBody.error?.code).toBe("dailyAlreadyPlayed");

    // Kunlik reytingda natija darhol ko‘rinadi (ball > 0 bo‘lsa)
    const dailyBoard = (await (await page.request.get("/api/leaderboard?scope=daily")).json()) as {
      items: Array<{ name: string; score: number; isMe: boolean }>;
      me: { name: string; score: number; rank: number } | null;
    };
    const points = dailyStatus.share?.score ?? 0;
    if (points > 0) {
      expect(dailyBoard.me?.score).toBeGreaterThanOrEqual(points);
      expect(dailyBoard.me?.rank).toBeGreaterThanOrEqual(1);
      const myRow = dailyBoard.items.find((item) => item.isMe);
      expect(myRow?.name).toBe(name);
    } else {
      expect(dailyBoard.me).toBeNull();
    }

    // Reload: allaqachon o‘ynalgan holati saqlanadi
    await page.reload();
    await expect(page.getByText("Bugungi challenge yakunlangan").first()).toBeVisible({
      timeout: 30_000,
    });
    const reloadedGrid = page.locator('[role="img"][aria-label^="Raundlar natijasi"]').first();
    await expect(reloadedGrid).toBeVisible();
    expect(Array.from((await reloadedGrid.innerText()).replace(/\s+/g, ""))).toHaveLength(5);

    // Bosh sahifa live holati
    await page.goto("/uz");
    const homeText = await page.locator("main").innerText();
    expect(homeText).toContain("Bugungi challengeni yakunladingiz");
    expect(homeText).toContain("1 kun");

    // Mobil ko‘rinish
    await page.goto("/uz/daily");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await expectNoHorizontalOverflow(page);
  });
});
