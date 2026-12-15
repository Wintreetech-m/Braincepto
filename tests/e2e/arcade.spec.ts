import { expect, test } from "@playwright/test";

test("explains the preview, point deduction, and checkout steps", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Take the tour" }).click();
  const tour = page.getByRole("group", { name: "Tour steps" });
  await tour.getByRole("button", { name: "Start a preview" }).click();
  await expect(
    page.getByText(/eligible preview gives you 40 seconds/),
  ).toBeVisible();
  await tour.getByRole("button", { name: "Continue an attempt" }).click();
  await expect(page.getByText(/choose to spend 25 points/)).toBeVisible();
  await page.getByRole("link", { name: "See point pricing" }).click();
  await expect(
    page.getByRole("heading", { name: "How checkout works" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Review your quote" }),
  ).toBeVisible();
  await page
    .getByText("Will I be charged automatically?", { exact: true })
    .click();
  await expect(page.getByText(/Point purchases are one-time/)).toBeVisible();
});
import { creditsPerGame, games, paidMs, previewMs } from "@percepto/shared";
test.beforeEach(async ({ page }) => {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({ json: { user: null, csrf: "t".repeat(43) } }),
  );
  await page.route("**/api/v1/merchant", (route) =>
    route.fulfill({ json: {} }),
  );
  await page.route("**/api/v1/pricing/config", (route) =>
    route.fulfill({ json: { available: true } }),
  );
});
test("redirects saved pricing and policy links to the updated pages", async ({
  page,
}) => {
  await page.goto("/credits");
  await expect(page).toHaveURL(/\/points$/);
  await expect(page.getByRole("heading", { name: "Get Points" })).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText(
    /\b(?:wallet|credits?)\b/i,
  );
  await page.goto("/gaming-credit-policy");
  await expect(page).toHaveURL(/\/gaming-points-policy$/);
  await expect(
    page.getByRole("heading", { name: "Gaming Points Policy" }),
  ).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText(
    /\b(?:wallet|credits?)\b/i,
  );
});

test("shows point terminology in admin records", async ({ page }) => {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      json: {
        csrf: "t".repeat(43),
        user: { id: "staff", name: "Staff", role: "ADMIN", credits: 50 },
      },
    }),
  );
  await page.route("**/api/v1/admin/wallets", (route) =>
    route.fulfill({
      json: [{ id: "entry", balance: 50, delta: 50, reason: "PURCHASE" }],
    }),
  );
  await page.route("**/api/v1/admin/audit-logs", (route) =>
    route.fulfill({
      json: [{ id: "audit", action: "ADMIN_CREDIT_ADJUSTED" }],
    }),
  );
  await page.goto("/admin/wallets");
  await expect(page).toHaveURL(/\/admin\/point-box-management$/);
  const admin = page.getByRole("navigation", { name: "Administration" });
  await expect(
    admin.getByRole("link", { name: "Point Box Management" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("Points after transaction")).toBeVisible();
  await admin.getByRole("link", { name: "Audit logs" }).click();
  await expect(
    page.getByText("Points adjusted", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText(
    /\b(?:wallets?|credits?)\b/i,
  );
});
test("finds and opens a game on the responsive catalogue", async ({ page }) => {
  await page.goto("/", { waitUntil: "commit" });
  await expect(
    page.getByRole("heading", { name: /Get delightfully\s+stuck\./i }),
  ).toBeVisible({ timeout: 15000 });
  await page.getByRole("link", { name: "Explore Games", exact: true }).click();
  await expect(page.locator(".cover-tile")).toHaveCount(games.length);
  await page.getByRole("textbox", { name: "Search games" }).fill("Water Works");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page
    .getByRole("link", { name: "Open Water Works", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Water Works" }),
  ).toBeVisible();
});
test("updates the same linear calculator in USD and EUR", async ({ page }) => {
  await page.goto("/credits");
  const amount = page.getByRole("slider", { name: "Purchase amount" });
  await amount.focus();
  await amount.press("Home");
  await expect(page.getByText("$5.00", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("500", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "EUR" }).click();
  await amount.press("End");
  await expect(
    page.getByText("€500.00", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByText("50,000", { exact: true })).toBeVisible();
});
for (const game of games) {
  test("initializes " + game.title, async ({ page }) => {
    await page.route("**/api/v1/games/" + game.slug + "/preview", (route) =>
      route.fulfill({
        json: {
          id: "test-" + game.slug,
          seed: 14382,
          difficulty: 2,
          status: "PREVIEW_ACTIVE",
          remaining: previewMs,
          state: null,
          score: null,
        },
      }),
    );
    await page.goto("/games/" + game.slug);
    await page.getByRole("combobox", { name: "Difficulty" }).selectOption("2");
    await page.getByRole("button", { name: "Start game" }).click();
    await expect(page.getByLabel(game.title + " game board")).toBeVisible();
    await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  });
}
test("completes One Move with a single relocation and displays the score", async ({
  page,
}) => {
  const session = {
    id: "one-move-test",
    seed: 14382,
    difficulty: 0,
    status: "PREVIEW_ACTIVE",
    remaining: previewMs,
    state: null,
    score: null,
  };
  await page.route("**/api/v1/games/one-move/preview", (route) =>
    route.fulfill({ json: session }),
  );
  await page.route("**/api/v1/sessions/one-move-test/complete", (route) => {
    const { score } = route.request().postDataJSON();
    expect(score).toBeGreaterThan(900);
    return route.fulfill({ json: { ...session, status: "COMPLETED", score } });
  });
  await page.goto("/games/one-move");
  await page.getByRole("button", { name: "Start game" }).click();
  await page.getByRole("button", { name: "Tile 1", exact: true }).click();
  await page.getByRole("button", { name: "Tile 3", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Score:" }),
  ).toBeVisible();
});
test("lets a player with credits continue an expired preview without email verification", async ({
  page,
}) => {
  let credits = 10000;
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      json: {
        csrf: "t".repeat(43),
        user: {
          id: "funded-player",
          name: "Player",
          email: "player@example.test",
          credits,
          verified: false,
          role: "CUSTOMER",
        },
      },
    }),
  );
  await page.route("**/api/v1/users/me/achievements", (route) =>
    route.fulfill({ json: [] }),
  );
  const preview = {
    id: "funded-preview",
    seed: 14382,
    difficulty: 0,
    status: "PREVIEW_EXPIRED",
    remaining: 0,
    state: null,
    score: null,
  };
  await page.route("**/api/v1/games/water-works/preview", (route) =>
    route.fulfill({ json: preview }),
  );
  await page.route("**/api/v1/sessions/funded-preview/continue", (route) => {
    credits -= creditsPerGame;
    return route.fulfill({
      json: { ...preview, status: "PAID_ACTIVE", remaining: paidMs },
    });
  });

  await page.goto("/games/water-works");
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(page.getByText(/After deduction: 9,975/)).toBeVisible();
  const resume = page.getByRole("button", { name: "Continue for 25 Points" });
  await expect(resume).toBeEnabled();
  await resume.click();
  await expect(page.getByText("Paid session", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Water Works game board")).toBeVisible();
  expect(credits).toBe(9975);
});
test("can reach the main content with the keyboard and has no horizontal page overflow", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
