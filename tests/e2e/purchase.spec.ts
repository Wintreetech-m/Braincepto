import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { randomBytes, createHash } from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { previewMs } from "@percepto/shared";
const database = process.env.PERCEPTO_TEST_DATABASE_URL;
const email = "browser-" + randomBytes(9).toString("hex") + "@percepto.test";
const password = randomBytes(22).toString("hex");
let service: ChildProcess | undefined;
let db: PrismaClient | undefined;
let address: string;
test.describe("MongoDB-backed browser checkout", () => {
  test.skip(
    !database,
    "A dedicated percepto_test MongoDB database is required.",
  );
  test.beforeAll(async ({}, info) => {
    if (!/percepto_test(?:\?|$)/.test(database ?? ""))
      throw new Error("Use a dedicated percepto_test database.");
    const port = 54620 + info.parallelIndex;
    address = "http://127.0.0.1:" + port;
    db = new PrismaClient({ datasourceUrl: database });
    service = spawn(process.execPath, ["backend/dist/server.mjs"], {
      env: {
        ...process.env,
        NODE_ENV: "test",
        PAYMENT_PROVIDER: "mock",
        DATABASE_URL: database,
        APP_ORIGIN: address,
        PORT: String(port),
        HOST: "127.0.0.1",
      },
      stdio: ["ignore", "ignore", "inherit"],
    });
    for (let i = 0; i < 100; i++) {
      if (service.exitCode !== null)
        throw new Error("The Braincepto API stopped before becoming ready.");
      try {
        if ((await fetch(address + "/api/ready")).ok) return;
      } catch {
        /* Wait for Express to bind. */
      }
      await delay(150);
    }
    throw new Error("The production bundle did not become ready.");
  });
  test.afterAll(async () => {
    service?.kill();
    await db?.$disconnect();
  });
  test("registers and buys in USD and EUR through the browser", async ({
    page,
  }, info) => {
    test.setTimeout(previewMs + 60000);
    const addressEmail = info.project.name + "-" + email;
    const browserErrors: string[] = [];
    page.on("pageerror", (error) => browserErrors.push(error.message));
    page.on("response", (response) => {
      if (
        response.url().startsWith(address + "/api/") &&
        response.status() >= 400
      ) {
        browserErrors.push(response.status() + " " + response.url());
      }
    });
    await page.goto(address + "/register");
    await page.getByLabel("Display name").fill("Browser QA");
    await page.getByLabel("Email address").fill(addressEmail);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("checkbox", { name: /at least 15/ }).check();
    await page.getByRole("checkbox", { name: /18 or older/ }).check();
    await page.getByRole("checkbox", { name: /I accept the Terms/ }).check();
    await page.getByRole("button", { name: "Create your account" }).click();
    await expect(page.getByRole("status")).toContainText(
      "Your account is ready",
    );
    const user = await db!.user.findUniqueOrThrow({
      where: { email: addressEmail },
    });
    expect(await db!.token.count({ where: { userId: user.id } })).toBe(0);
    const token = randomBytes(32).toString("base64url");
    await db!.token.create({
      data: {
        id: createHash("sha256").update(token).digest("hex"),
        userId: user.id,
        purpose: "verify-email",
        expiresAt: new Date(Date.now() + 60000),
      },
    });
    await page.goto(address + "/verify-email?token=" + token);
    await page.getByRole("button", { name: "Verify your email" }).click();
    await expect(page.getByRole("status")).toContainText(
      "Your email is verified.",
    );
    await page.goto(address + "/login");
    await page.getByLabel("Email address").fill(addressEmail);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Welcome, Browser QA" }),
    ).toBeVisible();
    await page
      .getByRole("link", { name: "Purchase controls", exact: true })
      .click();
    await page.getByRole("checkbox", { name: "Allow Point purchases" }).check();
    await page.getByRole("button", { name: "Save purchase controls" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    for (const [currency, amount] of [
      ["USD", "$5.00"],
      ["EUR", "€5.00"],
    ]) {
      await page.goto(address + "/points");
      await page.getByRole("button", { name: currency, exact: true }).click();
      const slider = page.getByRole("slider", { name: "Purchase amount" });
      await slider.focus();
      await slider.press("Home");
      await page.getByRole("link", { name: "Continue to checkout" }).click();
      await page.getByRole("button", { name: "Get checkout quote" }).click();
      await page.getByLabel("Confirm your password").fill(password);
      await page
        .getByRole("checkbox", { name: /I accept the Terms and Refund Policy/ })
        .check();
      await page.getByRole("button", { name: "Open test checkout" }).click();
      await page.getByRole("button", { name: "Run test payment" }).click();
      await expect(
        page.getByRole("heading", { name: "Payment confirmed" }),
      ).toBeVisible();
      await page.getByRole("link", { name: "View receipt" }).click();
      await expect(
        page.getByText("Total " + amount, { exact: true }),
      ).toBeVisible();
    }
    await page.goto(address + "/dashboard/point-box");
    await expect(page.getByText("1,000 points", { exact: true })).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Dashboard" })
        .getByRole("link", { name: "Point Box", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("heading", { name: "Available Points" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Receipt", exact: true }),
    ).toHaveCount(2);
    await expect(page.getByRole("main")).not.toContainText(
      /\b(?:wallet|credits?)\b/i,
    );
    if (info.project.name === "desktop") {
      const viewport = page.viewportSize()!;
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(
        page.getByRole("heading", { name: "Point Packages" }),
      ).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(768);
      await page.setViewportSize(viewport);
    }

    await page.goto(address + "/checkout?amount=500&currency=USD");
    await page.getByRole("button", { name: "Get checkout quote" }).click();
    await page.getByLabel("Confirm your password").fill(password);
    await page
      .getByRole("checkbox", { name: /I accept the Terms and Refund Policy/ })
      .check();
    await page.getByRole("button", { name: "Open test checkout" }).click();
    await expect(
      page.getByRole("heading", { name: "Processing payment" }),
    ).toBeVisible();
    expect(
      (await db!.user.findUniqueOrThrow({ where: { id: user.id } })).credits,
    ).toBe(1000);
    await page.getByLabel("Test result").selectOption("decline");
    await page.getByRole("button", { name: "Run test payment" }).click();
    await expect(
      page.getByRole("heading", { name: "Payment failed" }),
    ).toBeVisible();
    await expect(
      page.getByText("No points were added for this order."),
    ).toBeVisible();
    await page.getByRole("link", { name: "View Point Box" }).click();
    await expect(page.getByText("1,000 points", { exact: true })).toBeVisible();
    await expect(
      page.getByText("$5.00 · FAILED", { exact: true }),
    ).toBeVisible();

    await page.goto(address + "/games/water-works");
    await page.getByRole("button", { name: "Start game" }).click();
    await expect(
      page.getByRole("button", { name: "Pause", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Pause", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Resume", exact: true }),
    ).toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: "Resume", exact: true }).click();
    await expect(
      page.getByRole("heading", {
        name: "Your complimentary preview has ended.",
      }),
    ).toBeVisible({ timeout: previewMs + 7000 });
    await page.getByRole("button", { name: "Continue for 25 Points" }).click();
    await expect(page.getByText("Paid session", { exact: true })).toBeVisible();
    await page.goto(address + "/dashboard/point-box");
    await expect(page.getByText("975 points", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Paid game attempt", { exact: true }),
    ).toBeVisible();
    expect(browserErrors).toEqual([]);
  });
});
