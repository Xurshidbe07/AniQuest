import { test, expect } from "@playwright/test";
import { expectNoHorizontalOverflow, waitForHydration } from "./helpers";

test.describe("Trivia: anime bo‘yicha savollar", () => {
  test("tanlangan anime bo‘yicha 10 raund o‘ynaladi", async ({ page }) => {
    await page.goto("/uz/play/trivia");
    await expect(page.getByText("O‘yinni sozlang").first()).toBeVisible();

    const picker = page.locator("#quiz-anime");
    await expect(picker).toBeVisible();
    await picker.fill("Tokyo Ghoul");

    const firstOption = page.locator('[role="option"] button').first();
    await expect(firstOption).toContainText("Tokyo Ghoul", { timeout: 15_000 });
    await firstOption.click();

    // Tanlangandan so‘ng savollar soni ko‘rsatiladi.
    await expect(page.getByText(/ta savol mavjud/)).toBeVisible({ timeout: 15_000 });

    await page.getByRole("button", { name: "10 raund", exact: true }).click();
    await page.getByRole("button", { name: /O‘yinni boshlash/ }).click();
    await page.waitForFunction(() => document.body.innerText.includes("1/10-raund"), null, {
      timeout: 45_000,
    });

    // Sessiya davomida tanlangan anime nomi ko‘rinib turadi.
    await expect(page.getByTitle("Tokyo Ghoul")).toBeVisible();

    for (let roundNo = 1; roundNo <= 10; roundNo++) {
      if (roundNo > 1) {
        await page.waitForFunction((n) => document.body.innerText.includes(`${n}/10-raund`), roundNo, {
          timeout: 30_000,
        });
      }
      const questionText = await page.locator("main h2").first().innerText();
      await page.keyboard.press("1");

      const status = page.locator('[role="status"][aria-live="polite"]').first();
      await expect(status).toBeVisible({ timeout: 20_000 });
      await expect(status).toContainText("To‘g‘ri javob:");
      const feedbackText = await status.innerText();

      // Har bir savol yoki izoh tanlangan anime haqida bo‘lishi kerak.
      expect(
        `${questionText}\n${feedbackText}`,
        `round ${roundNo}: ${questionText}`,
      ).toContain("Tokyo Ghoul");

      if (roundNo < 10) {
        await page.keyboard.press("Enter");
      }
    }

    await page.keyboard.press("Enter");
    await expect(page.getByText("O‘yin yakunlandi!").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("ul.divide-y > li")).toHaveCount(10);
  });

  test("tayyor franshiza testi bir bosishda tanlanadi va savollar syujet bo‘yicha", async ({ page }) => {
    await page.goto("/uz/play/trivia");
    await waitForHydration(page);

    const quizzes = page.getByTestId("franchise-quizzes");
    await quizzes.getByRole("button", { name: /^Yana \d+ ta$/ }).click();
    const chip = quizzes.getByRole("button", { name: "Steins;Gate", exact: true });
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#quiz-anime")).toHaveValue("Steins;Gate");
    await expect(page.getByText(/tasi syujet bo‘yicha/)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: "5 raund", exact: true })).toHaveCount(0);

    await page.getByRole("button", { name: "20 raund", exact: true }).click();
    await page.getByRole("button", { name: /O‘yinni boshlash/ }).click();
    await page.waitForFunction(() => document.body.innerText.includes("1/20-raund"), null, {
      timeout: 45_000,
    });
    await expect(page.locator("main h2").first()).toContainText("«Steins;Gate»:");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    await expectNoHorizontalOverflow(page);
  });

  test("API: anime filtri faqat trivia uchun va sessiyaga saqlanadi", async ({ request }) => {
    const search = await request.get("/api/search/anime?q=Tokyo%20Ghoul");
    expect(search.ok()).toBeTruthy();
    const { results } = (await search.json()) as {
      results: Array<{ id: string; title: string }>;
    };
    const anime = results.find((item) => item.title === "Tokyo Ghoul") ?? results[0];
    expect(anime).toBeTruthy();

    const info = await request.get(`/api/anime/${anime!.id}/quiz?locale=uz`);
    expect(info.ok()).toBeTruthy();
    const infoBody = (await info.json()) as {
      totalQuestions: number;
      loreQuestions: number;
      allowedRounds: number[];
    };
    expect(infoBody.totalQuestions).toBeGreaterThanOrEqual(20);
    expect(infoBody.loreQuestions).toBeGreaterThanOrEqual(20);
    expect(infoBody.allowedRounds).toEqual([10, 15, 20]);

    const wrongMode = await request.post("/api/games", {
      data: { mode: "character", difficulty: 3, rounds: 10, locale: "uz", animeId: anime!.id },
    });
    expect(wrongMode.status()).toBe(400);

    const created = await request.post("/api/games", {
      data: { mode: "trivia", difficulty: 3, rounds: 20, locale: "uz", animeId: anime!.id },
    });
    expect(created.status()).toBe(201);
    const game = (await created.json()) as {
      session: { id: string; animeId: string | null; animeTitle: string | null };
      round: {
        roundNo: number;
        kind: string;
        question: string;
        options: Array<{ id: string; text: string }>;
      };
    };
    expect(game.session.animeId).toBe(anime!.id);
    expect(game.session.animeTitle).toBe("Tokyo Ghoul");
    expect(game.round.kind).toBe("trivia");

    // 20 raundning barchasini o‘ynab bo‘lgach, hech bir savol takrorlanmasligi kerak.
    // Bir xil matnli ikki xil savol bo‘lishi mumkin (masalan, «qaysi qahramon shu animedan?»
    // turli qahramonlar bilan), shuning uchun savol matni + to‘g‘ri javob bilan solishtiramiz.
    const askedQuestions = new Set<string>();
    let round = game.round;
    const sessionId = game.session.id;
    for (let roundNo = 1; roundNo <= 20; roundNo++) {
      const current = round;
      const answer = await request.post(`/api/games/${sessionId}/answer`, {
        data: { roundNo: current.roundNo, answer: current.options[0]!.id },
      });
      expect(answer.ok()).toBeTruthy();
      const body = (await answer.json()) as {
        result: { correctOptionId?: string; correctAnswer: string };
        nextRound: {
          roundNo: number;
          kind: string;
          question: string;
          options: Array<{ id: string; text: string }>;
        } | null;
        summary?: { totalRounds: number };
      };
      const correctOption = current.options.find(
        (option) => option.id === body.result.correctOptionId,
      );
      const signature = `${current.question}|${correctOption?.text ?? body.result.correctAnswer}`;
      expect(askedQuestions.has(signature), `round ${roundNo} takrorlandi: ${signature}`).toBe(
        false,
      );
      askedQuestions.add(signature);

      if (roundNo < 20) {
        expect(body.nextRound?.kind).toBe("trivia");
        round = body.nextRound!;
      } else {
        expect(body.nextRound).toBeNull();
        expect(body.summary?.totalRounds).toBe(20);
      }
    }
  });
});
