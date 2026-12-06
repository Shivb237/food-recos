import { useEffect, useState } from "preact/hooks";
import type { Place } from "../../shared/types";

/**
 * What this phone's owner likes, learned from what they do here. It lives only in this browser (localStorage): no account,
 * nothing is sent anywhere. Each food style has a score that fades with a 30-day half-life, so old habits stop counting.
 */
export type TasteEvent = "open" | "save" | "like" | "order" | "hide";
interface Weight { v: number; t: number }
export interface Taste { w: Record<string, Weight>; hidden: string[] }

const KEY = "mp.taste";
const DAY = 86_400_000;
const HALF_LIFE_DAYS = 30;
const DELTA: Record<TasteEvent, number> = { open: 1, save: 3, like: 3, order: 5, hide: -4 };

export const emptyTaste = (): Taste => ({ w: {}, hidden: [] });

const decayed = (w: Weight | undefined, now: number) => (w ? w.v * 0.5 ** ((now - w.t) / (HALF_LIFE_DAYS * DAY)) : 0);

/** Pure: the taste after one event. */
export function learn(taste: Taste, place: Place, event: TasteEvent, now = Date.now()): Taste {
  const w = { ...taste.w };
  for (const style of place.styles) w[style] = { v: decayed(w[style], now) + DELTA[event], t: now };
  const hidden = event === "hide" && !taste.hidden.includes(place.id) ? [...taste.hidden, place.id] : taste.hidden;
  return { w, hidden };
}

/**
 * -1 to 1: how much this person leans toward (or away from) the place's food styles. 0 when we know nothing.
 * Once someone has shown a clear taste, places outside every style they like lean slightly away, so a strong North Indian
 * eater is not led with a South Indian place just because its rating is high.
 */
export function affinity(taste: Taste, place: Place, now = Date.now()): number {
  if (!place.styles.length) return 0;
  const mean = place.styles.reduce((sum, s) => sum + decayed(taste.w[s], now), 0) / place.styles.length;
  const strongest = Math.max(0, ...Object.values(taste.w).map((w) => decayed(w, now)));
  const outside = place.styles.every((s) => decayed(taste.w[s], now) <= 0);
  return Math.tanh(mean / 6) - (outside ? 0.35 * Math.tanh(strongest / 6) : 0);
}

export function readTaste(): Taste {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Taste | null;
    return raw && typeof raw === "object" && raw.w && Array.isArray(raw.hidden) ? raw : emptyTaste();
  } catch {
    return emptyTaste();
  }
}

const listeners = new Set<() => void>();
export const onTasteChange = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));

export function recordTaste(place: Place, event: TasteEvent): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(learn(readTaste(), place, event)));
  } catch {
    /* private mode: taste simply is not remembered */
  }
  listeners.forEach((fn) => fn());
}

export function forgetTaste(): void {
  try { localStorage.removeItem(KEY); } catch { /* nothing to forget */ }
  listeners.forEach((fn) => fn());
}

/** The current taste, re-read whenever it changes (an event, or "forget"). */
export function useTaste(): Taste {
  const [taste, setTaste] = useState(readTaste);
  useEffect(() => onTasteChange(() => setTaste(readTaste())), []);
  return taste;
}
