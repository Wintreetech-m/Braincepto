import { expect, test } from "@playwright/test";
import { games } from "@percepto/shared";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({ json: { user: null, csrf: "" } }),
  );
  await page.route("**/api/v1/merchant", (route) =>
    route.fulfill({ json: {} }),
  );
});

test("lists all games and loads each watch-only tutorial", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/games");
  await page.getByRole("link", { name: "Find a game guide" }).click();
  await expect(
    page.getByRole("heading", { name: "Game guides" }),
  ).toBeVisible();
  await expect(page.locator(".game-guide-directory a")).toHaveCount(
    games.length,
  );

  for (const game of games) {
    await page
      .getByRole("link", { name: new RegExp("^" + game.title) })
      .click();
    await expect(
      page.getByRole("heading", { name: game.title + " guide" }),
    ).toBeVisible();
    const video = page.getByLabel(game.title + " tutorial video");
    await expect(video).toBeVisible();
    await expect
      .poll(() => video.evaluate((node: HTMLVideoElement) => node.videoWidth))
      .toBe(960);
    await expect(page.locator(".puzzle")).toHaveCount(0);
    await page.getByRole("link", { name: "All game guides" }).click();
  }
});

test("plays a tutorial without starting a game session", async ({ page }) => {
  const mutations: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes("/api/v1/")) {
      mutations.push(request.url());
    }
  });

  await page.goto("/games/one-move");
  await page.getByRole("link", { name: "Watch tutorial" }).click();
  const video = page.getByLabel("One Move tutorial video");
  await expect(video).toHaveAttribute("controls", "");
  await video.evaluate((node: HTMLVideoElement) => node.play());
  await expect
    .poll(() => video.evaluate((node: HTMLVideoElement) => node.currentTime))
    .toBeGreaterThan(0.3);
  await expect(page.locator(".puzzle")).toHaveCount(0);
  await page.getByRole("link", { name: "Open game" }).click();
  await expect(page.getByRole("button", { name: "Start game" })).toBeVisible();
  expect(mutations).toEqual([]);
});
