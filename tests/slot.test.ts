import { describe, expect, it } from "vitest";
import { slotAt, suitsSlot } from "../src/lib/slot";
import { places } from "../src/data";

describe("slotAt", () => {
  it("maps each hour to a meal, with 11 pm to 6 am as late night", () => {
    const cases: [number, string][] = [[6, "breakfast"], [10, "breakfast"], [11, "lunch"], [14, "lunch"], [15, "snack"], [18, "snack"], [19, "dinner"], [22, "dinner"], [23, "late"], [0, "late"], [5, "late"]];
    for (const [h, slot] of cases) expect(slotAt(h), String(h)).toBe(slot);
  });
});

describe("late night", () => {
  it("offers the places tagged for snacks or dinner", () => {
    const late = places.filter((p) => suitsSlot(p, "late"));
    expect(late.length).toBeGreaterThan(10);
    expect(late.every((p) => p.slots.includes("snack") || p.slots.includes("dinner"))).toBe(true);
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
