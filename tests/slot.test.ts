import { describe, expect, it } from "vitest";
import { slotAt } from "../src/lib/slot";
import { places } from "../src/data";

describe("slotAt", () => {
  it("maps each hour to a meal, with late night counting as dinner", () => {
    const cases: [number, string][] = [[6, "breakfast"], [10, "breakfast"], [11, "lunch"], [14, "lunch"], [15, "snack"], [18, "snack"], [19, "dinner"], [23, "dinner"], [0, "dinner"], [5, "dinner"]];
    for (const [h, slot] of cases) expect(slotAt(h), String(h)).toBe(slot);
  });
});

describe("meal tags", () => {
  it("every meal time has something to pick, with and without 'light'", () => {
    for (const slot of ["breakfast", "lunch", "snack", "dinner"] as const) {
      expect(places.filter((p) => p.slots.includes(slot)).length, slot).toBeGreaterThanOrEqual(2);
      expect(places.filter((p) => p.slots.includes(slot) && p.light).length, `${slot} light`).toBeGreaterThanOrEqual(1);
    }
  });
});
