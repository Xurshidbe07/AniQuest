import { test, expect, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { ADMIN_EMAIL, loginDemo } from "./helpers";

const prisma = new PrismaClient();

function questionCard(page: Page, text: string) {
  return page
    .locator('div[data-slot="card"]')
    .filter({ hasText: text })
    .filter({ has: page.getByRole("button", { name: "O‘chirish", exact: true }) })
    .first();
}

test.afterAll(async () => {
  await prisma.$disconnect();
});

test.describe("Admin panel", () => {
  test("anonim foydalanuvchi admin sahifasiga kira olmaydi", async ({ page }) => {
    await page.goto("/uz/admin");
    const body = await page.locator("body").innerText();
    expect(body).toContain("Bu sahifa faqat administratorlar uchun.");
    expect(body).not.toContain("Tasdiqlash kutilmoqda");
  });

  test("admin savol yaratadi, tasdiqlaydi, o‘chiradi va hisobotni hal qiladi", async ({ page }) => {
    const stamp = Date.now();
    const questionText = `E2E admin savoli ${stamp}: qaysi anime 2013-yilda chiqqan?`;
    const reportDetails = `E2E report ${stamp}`;
    const createdReportIds: string[] = [];

    try {
      await loginDemo(page, "Admin", ADMIN_EMAIL);
      await page.goto("/uz/admin");
      await expect(page.getByRole("heading", { name: "Admin panel" })).toBeVisible({
        timeout: 30_000,
      });
      await expect(page.getByText("Tasdiqlash kutilmoqda").first()).toBeVisible();
      const body = await page.locator("body").innerText();
      expect(body).toContain("Tasdiqlangan");
      expect(body).toContain("Qoralama");

      // ── Savol yaratish (qoralama) ──
      await page.getByTestId("admin-tab-new").click();
      await page.locator("#question-text").fill(questionText);
      await page.locator("#question-explanation").fill("Attack on Titan 2013-yilda chiqarilgan.");
      await page.locator('button[role="combobox"]').nth(3).click();
      await page.getByRole("option", { name: "Qoralama", exact: true }).click();
      const optionTexts = ["Attack on Titan", "Naruto", "Bleach", "One Piece"];
      for (let i = 0; i < optionTexts.length; i++) {
        await page.getByPlaceholder(`${i + 1}-variant`).fill(optionTexts[i] ?? "");
      }
      await page.getByRole("button", { name: "Savol qo‘shish", exact: true }).click();
      await expect(page.getByText("Savol yaratildi").first()).toBeVisible({ timeout: 20_000 });

      const created = await prisma.question.findFirst({
        where: { text: questionText },
        include: { options: { orderBy: { sortOrder: "asc" } } },
      });
      expect(created?.status).toBe("draft");
      expect(created?.options).toHaveLength(4);
      expect(created?.options.filter((option) => option.isCorrect)).toHaveLength(1);

      // ── Tasdiqlash ──
      await page.getByTestId("admin-tab-pending").click();
      const pendingCard = questionCard(page, questionText);
      await expect(pendingCard).toBeVisible({ timeout: 20_000 });
      await pendingCard.getByRole("button", { name: "Tasdiqlash", exact: true }).click();
      await page.waitForFunction(
        (text) => !document.body.innerText.includes(text),
        questionText,
        { timeout: 20_000 },
      );
      const approved = await prisma.question.findFirst({ where: { text: questionText } });
      expect(approved?.status).toBe("approved");

      // ── Qidirish va o‘chirish ──
      await page.getByTestId("admin-tab-questions").click();
      await page.getByPlaceholder("Savollar ichidan qidirish...").fill(`E2E admin savoli ${stamp}`);
      const approvedCard = questionCard(page, questionText);
      await expect(approvedCard).toBeVisible({ timeout: 20_000 });
      const deleteResponse = page.waitForResponse(
        (response) =>
          response.url().includes("/api/admin/questions/") && response.request().method() === "DELETE",
        { timeout: 20_000 },
      );
      page.once("dialog", (dialog) => void dialog.accept());
      await approvedCard.getByRole("button", { name: "O‘chirish", exact: true }).click();
      const deletedResponse = await deleteResponse;
      expect(deletedResponse.status(), await deletedResponse.text()).toBe(200);
      await page.waitForFunction(
        (text) => !document.body.innerText.includes(text),
        questionText,
        { timeout: 20_000 },
      );
      expect(await prisma.question.findFirst({ where: { text: questionText } })).toBeNull();

      // ── Hisobot: yuborish (API) -> admin panelda ko‘rish -> hal qilish ──
      const reportResponse = await page.request.post("/api/reports", {
        data: {
          targetType: "round",
          targetId: `e2e:${stamp}`,
          reason: "other",
          details: reportDetails,
        },
      });
      expect(reportResponse.status()).toBe(201);
      const reportBody = (await reportResponse.json()) as { report?: { id?: string } };
      if (reportBody.report?.id) createdReportIds.push(reportBody.report.id);

      await page.getByTestId("admin-tab-reports").click();
      const reportCard = page
        .locator('div[data-slot="card"]')
        .filter({ hasText: reportDetails })
        .filter({ has: page.locator("code") })
        .first();
      await expect(reportCard).toBeVisible({ timeout: 20_000 });
      // Sabab kaliti foydalanuvchi tilidagi yorliqqa aylantiriladi
      await expect(reportCard).toContainText("Boshqa muammo");
      await reportCard.getByRole("button", { name: "Hal qilindi", exact: true }).click();
      await page.waitForFunction(
        (details) => {
          const cards = [...document.querySelectorAll('div[data-slot="card"]')];
          return !cards.some((el) => el.textContent?.includes(details));
        },
        reportDetails,
        { timeout: 20_000 },
      );

      const reportId = createdReportIds[0];
      if (reportId) {
        const resolved = await prisma.report.findUnique({ where: { id: reportId } });
        expect(resolved?.status).toBe("resolved");
      }
    } finally {
      await prisma.question.deleteMany({ where: { text: questionText } }).catch(() => {});
      if (createdReportIds.length > 0) {
        await prisma.report
          .deleteMany({ where: { id: { in: createdReportIds } } })
          .catch(() => {});
      }
    }
  });
});
