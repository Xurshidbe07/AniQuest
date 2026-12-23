import { test, expect, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { expectNoHorizontalOverflow } from "./helpers";

const prisma = new PrismaClient();

test.afterAll(async () => {
  await prisma.$disconnect();
});

/** Rasm URL idagi imzolangan tokendan qahramon ID sini oladi (javob klientga yuborilmaydi). */
async function characterIdFromImage(page: Page): Promise<string> {
  const src = await page.locator('img[alt="Sirli anime qahramoni"]').getAttribute("src");
  const token = (src ?? "").split("/").pop()?.split("?")[0] ?? "";
  const payload = JSON.parse(Buffer.from(token.split(".")[0] ?? "", "base64url").toString("utf8")) as {
    cid?: string;
  };
  if (!payload.cid) throw new Error("Rasm tokenida cid topilmadi");
  return payload.cid;
}

async function waitImageLoaded(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const img = document.querySelector('img[alt="Sirli anime qahramoni"]');
      return Boolean(img && img.complete && img.naturalWidth > 0);
    },
    null,
    { timeout: 30_000 },
  );
}

test.describe("Qahramonni top rejimi", () => {
  test("mehmon 10 raund o‘ynaydi: yordam, xato-retry, to‘g‘ri javob, hisobot va natijalar", async ({
    page,
  }) => {
    await page.goto("/uz/play/character");
    await expect(page.getByText("O‘yinni sozlang").first()).toBeVisible();

    await page.getByRole("button", { name: "10 raund", exact: true }).click();
    await page.getByRole("button", { name: /O‘yinni boshlash/ }).click();

    await page.waitForFunction(() => document.body.innerText.includes("1/10-raund"), null, {
      timeout: 45_000,
    });
    await waitImageLoaded(page);

    // 1-raund: yordam olish
    await page.getByRole("button", { name: /Yordam olish/ }).click();
    await expect(page.getByText(/Janr:/).first()).toBeVisible();

    // Noto‘g‘ri javob -> qayta urinish, rasm oydinlashadi
    const input = page.getByRole("combobox");
    await input.fill("E2E mutlaqo noto‘g‘ri ism");
    await input.press("Enter");
    await expect(page.getByText("Yana urinib ko‘ring").first()).toBeVisible();
    await expect(page.getByText("Urinishlar: 2").first()).toBeVisible();

    // To‘g‘ri javob (qahramon nomi DB dan olinadi — javob klientga yuborilmaganini tasdiqlaydi)
    const characterId = await characterIdFromImage(page);
    const character = await prisma.character.findUnique({
      where: { id: characterId },
      select: { nameFull: true },
    });
    expect(character?.nameFull, "qahramon DB da mavjud").toBeTruthy();
    await input.fill(character?.nameFull ?? "");
    await input.press("Enter");
    await expect(page.getByText("To‘g‘ri!").first()).toBeVisible();

    // Xato haqida hisobot yuborish
    await page.getByRole("button", { name: /Xato haqida xabar berish/ }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("radio", { name: /Boshqa muammo/ }).click();
    await dialog.locator("#report-details").fill("Playwright e2e hisobot");
    await dialog.getByRole("button", { name: "Yuborish", exact: true }).click();
    await expect(dialog.getByText("Rahmat! Hisobotingiz yuborildi.")).toBeVisible();
    await dialog.getByRole("button", { name: "Yopish", exact: true }).click();
    await expect(dialog).toBeHidden();

    // 1-raunddan keyin Keyingi raund (dialog yopilgach fokus tugmaga qaytadi)
    await page.getByRole("button", { name: "Keyingi raund", exact: true }).first().click();

    // 2–10-raundlar: klaviatura (Enter) bilan boshqarish, 3 ta xato urinish raundni yakunlaydi
    for (let roundNo = 2; roundNo <= 10; roundNo++) {
      await page.waitForFunction((n) => document.body.innerText.includes(`${n}/10-raund`), roundNo, {
        timeout: 30_000,
      });
      await waitImageLoaded(page);

      const box = page.getByRole("combobox");
      await box.fill(`E2E xato ${roundNo}-1`);
      await box.press("Enter");
      await expect(page.getByText("Urinishlar: 2").first()).toBeVisible();

      await box.fill(`E2E xato ${roundNo}-2`);
      await box.press("Enter");
      await expect(page.getByText("Urinishlar: 1").first()).toBeVisible();

      await box.fill(`E2E xato ${roundNo}-3`);
      await box.press("Enter");
      await expect(page.getByText("To‘g‘ri javob:").first()).toBeVisible();

      if (roundNo < 10) {
        await expect(page.getByRole("button", { name: "Keyingi raund", exact: true }).first()).toBeVisible();
        await page.keyboard.press("Enter");
      } else {
        await expect(page.getByRole("button", { name: "O‘yinni yakunlash", exact: true }).first()).toBeVisible();
      }
    }

    await page.keyboard.press("Enter");
    await expect(page.getByText("O‘yin yakunlandi!").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("ul.divide-y > li")).toHaveCount(10);

    const guestResults = await page.evaluate(() => {
      const raw = localStorage.getItem("animequiz:guestResults");
      return raw ? (JSON.parse(raw) as unknown[]) : [];
    });
    expect(guestResults.length).toBeGreaterThanOrEqual(1);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    await expectNoHorizontalOverflow(page);
  });
});
