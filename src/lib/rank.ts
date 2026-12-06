import type { Place } from "../../shared/types";

/** "2,878" -> 2878, "5.2K" -> 5200, "1.2K+" -> 1200. Null when there is nothing readable. */
export function parseCount(text: string | null | undefined): number | null {
  const m = /^([\d.,]+)\s*(k?)/i.exec((text ?? "").trim());
  if (!m) return null;
  const n = Number(m[1]!.replace(/,/g, ""));
  return Number.isFinite(n) ? Math.round(n * (m[2] ? 1000 : 1)) : null;
}

/** 143 -> "143", 1240 -> "1.2K", 9443 -> "9.4K". */
export const formatCount = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K` : String(n));

/** Under this many ratings the card says "Few ratings", because a high average from a handful of people proves little. */
export const FEW_RATINGS = 100;
/** How many ratings of the average rating we pretend every place already has, so a thin 4.9 cannot outrank a solid 4.5. */
const PRIOR_WEIGHT = 60;

/** In rating points, taken off places Swiggy has not confirmed for this area. */
const UNCONFIRMED_PENALTY = 0.3;

export const ratingCount = (p: Place) => parseCount(p.rating?.count);

export function meanRating(places: Place[]): number {
  const v = places.flatMap((p) => (p.rating ? [p.rating.value] : []));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 4;
}

/** Rating pulled toward the average by how few people rated it: (n * rating + C * mean) / (n + C). Unrated places score 0. */
export function trustedScore(p: Place, mean: number): number {
  if (!p.rating) return 0;
  const n = ratingCount(p) ?? 0;
  return (n * p.rating.value + PRIOR_WEIGHT * mean) / (n + PRIOR_WEIGHT);
}

export interface RankOptions {
  mean: number;
  /** -1 (this person avoids it) to 1 (this person loves it). */
  affinity: (p: Place) => number;
  hidden: ReadonlySet<string>;
  /** How much taste can move the score, in rating points. */
  tasteWeight?: number;
}

/**
 * Best first by trusted rating plus a bounded taste boost. Every eighth place is deliberately one the person's taste does not
 * favour, so the list never turns into a bubble. Places the person hid are dropped.
 */
export function rankPlaces(places: Place[], { mean, affinity, hidden, tasteWeight = 0.6 }: RankOptions): Place[] {
  // A place Swiggy could not confirm for Manikonda sits a little lower than one it did.
  const score = (p: Place) => trustedScore(p, mean) + tasteWeight * affinity(p) - (p.swiggyHere === "unsure" ? UNCONFIRMED_PENALTY : 0);
  const pool = places.filter((p) => !hidden.has(p.id)).sort((a, b) => score(b) - score(a) || (ratingCount(b) ?? 0) - (ratingCount(a) ?? 0));
  const out: Place[] = [];
  while (pool.length) {
    const explore = (out.length + 1) % 8 === 0;
    const at = explore ? pool.findIndex((p) => affinity(p) <= 0) : 0;
    out.push(...pool.splice(at < 0 ? 0 : at, 1));
  }
  return out;
}
