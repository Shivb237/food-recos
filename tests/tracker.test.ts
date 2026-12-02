import { describe, expect, it } from "vitest";
import { demoAt } from "../src/lib/tracker";

describe("demo order", () => {
  it("walks confirmed, preparing, on the way, delivered", () => {
    const seen = [0, 8, 25, 40, 60].map((t) => demoAt(t, "Box8").status);
    expect(seen).toEqual(["confirmed", "preparing", "picked_up", "picked_up", "delivered"]);
  });
  it("progress never goes backwards and the time left never goes up", () => {
    let last = demoAt(0, "x");
    for (let t = 0.5; t <= 55; t += 0.5) {
      const now = demoAt(t, "x");
      expect(now.progress).toBeGreaterThanOrEqual(last.progress);
      const mins = (o: typeof now) => (o.etaText ? parseInt(o.etaText, 10) : 0);
      expect(mins(now)).toBeLessThanOrEqual(mins(last));
      last = now;
    }
  });
  it("ends at 100 percent with no ETA, and says it is a demo", () => {
    const done = demoAt(51, "Box8");
    expect(done).toMatchObject({ progress: 100, etaText: null, demo: true });
  });
});
