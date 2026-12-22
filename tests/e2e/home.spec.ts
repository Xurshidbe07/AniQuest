import { expect, test } from "@playwright/test";
import { expectSingleH1 } from "./helpers";

test.describe("Bosh sahifa, til, mavzu va SEO", () => {
  test("bosh sahifa 3 tilda ochiladi va live bo‘limlarni ko‘rsatadi", async ({ page }) => {
    for (const [locale, path] of [
      ["uz", "/"],
      ["ru", "/ru"],
      ["en", "/en"],
    ] as const) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("h1")).toBeVisible();
      await expectSingleH1(page);
      await expect(page.locator('main a[href$="/play/character"]').first()).toBeVisible();
      await expect(page.locator('main a[href$="/play/trivia"]').first()).toBeVisible();
      await expect(page.locator('main a[href$="/play/opening"]').first()).toBeVisible();
      await expect(page.locator('main a[href$="/daily"]').first()).toBeVisible();
      await expect(page.locator('main a[href$="/leaderboard"]').first()).toBeVisible();
    }
  });

  test("til almashtirish: uz -> ru -> en", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Til" }).click();
    await page.getByRole("menuitem", { name: "Русский" }).click();
    await page.waitForURL("**/ru", { timeout: 30_000 });
    await expect(page.locator("html")).toHaveAttribute("lang", "ru");
    await expect(page.locator("h1")).toBeVisible();

    await page.getByRole("button", { name: "Язык" }).click();
    await page.getByRole("menuitem", { name: "English" }).click();
    await page.waitForURL("**/en", { timeout: 30_000 });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("h1")).toBeVisible();
  });

  test("mavzu almashtirish (dark/light) saqlanadi", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");

    await page.getByRole("button", { name: "Mavzu" }).click();
    await page.getByRole("menuitem", { name: "Qorong‘u mavzu" }).click();
    await expect(html).toHaveClass(/dark/);

    await page.reload();
    await expect(html).toHaveClass(/dark/);

    await page.getByRole("button", { name: "Mavzu" }).click();
    await page.getByRole("menuitem", { name: "Yorug‘ mavzu" }).click();
    await expect(html).not.toHaveClass(/dark/);

    await page.reload();
    await expect(html).not.toHaveClass(/dark/);
  });

  test("huquqiy sahifalar, robots, sitemap, manifest va OG rasm", async ({ page, request }) => {
    await page.goto("/uz/privacy");
    await expect(page.locator("article section")).toHaveCount(6);
    await expectSingleH1(page);

    await page.goto("/uz/terms");
    await expect(page.locator("article section")).toHaveCount(6);
    await expectSingleH1(page);

    const og = await request.get("/opengraph-image");
    expect(og.status()).toBe(200);
    expect(og.headers()["content-type"] ?? "").toContain("image/png");

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Sitemap:");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const sitemapText = await sitemap.text();
    expect(sitemapText).toContain("/ru/play/opening");
    expect(sitemapText).toContain("/en/daily");

    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.status()).toBe(200);
    expect(await manifest.text()).toContain("Anime Quiz");
  });

  test("noma’lum URL 404 sahifasini ko‘rsatadi", async ({ page }) => {
    const response = await page.goto("/e2e-no-such-page-xyz");
    expect(response?.status()).toBe(404);
    const main = page.locator("main");
    await expect(main).toContainText("404");
    await expect(main).toContainText("Sahifa topilmadi");
  });
});
