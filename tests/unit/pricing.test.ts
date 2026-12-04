import { describe, expect, it } from "vitest";
import { currencies, games, quote } from "@percepto/shared";
describe("USD and EUR credit pricing", () => {
  for (const currency of currencies) {
    it.each([5, 10, 25, 50, 100, 250, 500])(
      "prices %i " + currency,
      (amount) => {
        expect(quote(amount * 100, currency)).toEqual({
          amount: amount * 100,
          currency,
          credits: amount * 100,
          sessions: amount * 4,
        });
      },
    );
  }
  it.each([0, 499, 501, 749, 50001, Infinity, NaN])(
    "rejects invalid minor units %s",
    (amount) => {
      expect(() => quote(amount, "USD")).toThrow();
    },
  );
  it("rejects unsupported currencies and exposes a unique catalogue", () => {
    expect(() => quote(500, "GBP")).toThrow();
    expect(new Set(games.map((g) => g.slug)).size).toBe(25);
  });
});
