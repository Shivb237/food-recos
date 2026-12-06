import { describe, expect, it } from "vitest";
import { places } from "../src/data";
import { FEW_RATINGS, formatCount, meanRating, parseCount, rankPlaces, trustedScore } from "../src/lib/rank";
import { affinity, emptyTaste, learn } from "../src/lib/taste";
import { suitsSlot } from "../src/lib/slot";
import type { Place } from "../shared/types";

const byId = (id: string) => places.find((p) => p.id === id)!;
const fake = (value: number, count: string): Place => ({ ...byId("salt"), id: `f-${value}-${count}`, rating: { value, count, source: "Google Maps" } });
const mean = meanRating(places);

describe("rating counts", () => {
  it("reads the formats found in the data", () => {
    expect(parseCount("2,878")).toBe(2878);
    expect(parseCount("5.2K")).toBe(5200);
    expect(parseCount("1.2K+")).toBe(1200);
    expect(parseCount("")).toBeNull();
    expect(parseCount(undefined)).toBeNull();
  });
  it("formats them compactly", () => {
    expect(formatCount(143)).toBe("143");
    expect(formatCount(1240)).toBe("1.2K");
    expect(formatCount(9443)).toBe("9.4K");
    expect(formatCount(2000)).toBe("2K");
  });
  it("every rated place in the data has a readable count", () => {
    for (const p of places) if (p.rating) expect(parseCount(p.rating.count), p.id).not.toBeNull();
  });
});

describe("trusted score", () => {
  it("a thin 4.9 does not beat a solid 4.5", () => {
    expect(trustedScore(fake(4.9, "12"), mean)).toBeLessThan(trustedScore(fake(4.5, "2,000"), mean));
  });
  it("is close to the rating when many people rated", () => {
    expect(Math.abs(trustedScore(fake(4.5, "5K"), mean) - 4.5)).toBeLessThan(0.05);
  });
  it("puts unrated places last", () => {
    expect(trustedScore({ ...byId("salt"), rating: null }, mean)).toBe(0);
  });
  it("treats under 100 ratings as few", () => expect(FEW_RATINGS).toBe(100));
});

describe("delivery confirmation", () => {
  it("ranks a Swiggy-confirmed place above an unconfirmed one with the same rating", () => {
    const a = { ...fake(4.5, "2,000"), id: "a", swiggyHere: "yes" as const };
    const b = { ...fake(4.5, "2,000"), id: "b", swiggyHere: "unsure" as const };
    expect(rankPlaces([b, a], { mean, affinity: () => 0, hidden: new Set() }).map((p) => p.id)).toEqual(["a", "b"]);
  });
});

describe("taste", () => {
  const north = ["rajthali", "jdm-punjabi-dhaba", "the-punjabis-swag", "box8", "meal-o-clock-pure-veg"].map(byId);
  const northTaste = north.reduce((t, p) => learn(learn(t, p, "open"), p, "save"), emptyTaste());
  const pool = places.filter((p) => !p.closed && p.swiggyHere !== "no" && suitsSlot(p, "dinner"));
  const rank = (t: ReturnType<typeof emptyTaste>) => rankPlaces(pool, { mean, affinity: (p) => affinity(t, p), hidden: new Set(t.hidden) });

  it("starts neutral", () => expect(affinity(emptyTaste(), byId("salt"))).toBe(0));
  it("a North Indian eater is not led with a satvik South Indian place", () => {
    expect(rank(northTaste).slice(0, 5).map((p) => p.id)).not.toContain("amrutham-pure-vegetarian");
    expect(rank(northTaste).slice(0, 5).every((p) => p.styles.includes("north"))).toBe(true);
  });
  it("a South Indian eater gets South Indian places first", () => {
    const south = ["suruchi-tiffin-room", "udupis-upahar", "millet-express"].map(byId).reduce((t, p) => learn(learn(t, p, "save"), p, "order"), emptyTaste());
    expect(rank(south).slice(0, 3).some((p) => p.styles.includes("south"))).toBe(true);
  });
  it("hiding a place removes it and leans away from its styles", () => {
    const t = learn(emptyTaste(), byId("amrutham-pure-vegetarian"), "hide");
    expect(rank(t).map((p) => p.id)).not.toContain("amrutham-pure-vegetarian");
    expect(affinity(t, byId("udupis-upahar"))).toBeLessThan(0);
  });
  it("fades with a 30 day half life", () => {
    const now = Date.now();
    const t = learn(emptyTaste(), byId("salt"), "save", now);
    const later = affinity(t, byId("salt"), now + 30 * 86_400_000);
    expect(later).toBeLessThan(affinity(t, byId("salt"), now));
    expect(later).toBeCloseTo(Math.tanh(1.5 / 6), 5);
  });
  it("every eighth place is one the taste does not favour", () => {
    const list = rank(northTaste);
    if (list.length >= 8) expect(affinity(northTaste, list[7]!)).toBeLessThanOrEqual(0);
  });
});
