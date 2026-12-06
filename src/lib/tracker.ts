import { useEffect, useState } from "preact/hooks";
import { TITLE, type OrderStatus, type TrackedOrder } from "../../shared/tracking";
import { toast } from "./toast";

export type { OrderStatus, TrackedOrder };

/**
 * Live order tracking.
 *
 * The real source is Swiggy: once a visitor has signed in with "Connect Swiggy", this asks our own /api/swiggy/track (which asks
 * Swiggy's `track_food_order`) every 30 seconds or whatever Swiggy suggests, and shows the answer as it comes, with Swiggy's own
 * wording and ETA. When the order drops off the active list it asks how it ended. Nothing is invented.
 *
 * The scripted demo order exists only for /?demo=order, to show the screen without ordering anything; it carries a "Demo" label.
 */
export const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "confirmed", label: "Confirmed" },
  { status: "preparing", label: "Preparing" },
  { status: "picked_up", label: "On the way" },
  { status: "delivered", label: "Delivered" },
];

// ---- the scripted demo ----
/** [seconds, status, progress, minutes left]: progress and minutes are interpolated between rows. */
const SCRIPT: [number, OrderStatus, number, number][] = [
  [0, "confirmed", 4, 32],
  [5, "preparing", 18, 28],
  [15, "preparing", 34, 22],
  [22, "picked_up", 58, 14],
  [34, "picked_up", 83, 6],
  [44, "picked_up", 96, 1],
  [50, "delivered", 100, 0],
];

/** What the demo order looks like `t` seconds after it starts. */
export function demoAt(t: number, restaurant: string): TrackedOrder {
  let i = SCRIPT.findIndex((row) => row[0] > t);
  if (i < 0) i = SCRIPT.length - 1;
  const a = SCRIPT[Math.max(0, i - 1)]!;
  const b = SCRIPT[i]!;
  const k = b[0] === a[0] ? 1 : Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  const status = t >= SCRIPT.at(-1)![0] ? "delivered" : a[1];
  const mins = Math.ceil(a[3] + (b[3] - a[3]) * k);
  return {
    orderId: "demo-order",
    restaurant,
    status,
    title: TITLE[status],
    etaText: status === "delivered" ? null : `${mins} ${mins === 1 ? "min" : "mins"}`,
    progress: Math.round(a[2] + (b[2] - a[2]) * k),
    trackUrl: "https://www.swiggy.com/",
    demo: true,
  };
}

// ---- what the screen reads ----
export interface SwiggyStatus { enabled: boolean; connected: boolean }
interface View { order: TrackedOrder | null; collapsed: boolean; swiggy: SwiggyStatus }

let view: View = { order: null, collapsed: false, swiggy: { enabled: false, connected: false } };
const listeners = new Set<() => void>();
const set = (next: Partial<View>) => ((view = { ...view, ...next }), listeners.forEach((l) => l()));

export function useTracker(): View {
  const [, tick] = useState(0);
  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return view;
}

/** The big card shrinks to a small tab (and back). A new order always opens big. */
export const setCollapsed = (collapsed: boolean) => set({ collapsed });

// ---- demo ----
let demoTimer: ReturnType<typeof setInterval> | undefined;

export function startDemoOrder(restaurant: string): void {
  clearInterval(demoTimer);
  const t0 = Date.now();
  set({ collapsed: false });
  const tick = () => {
    const order = demoAt((Date.now() - t0) / 1000, restaurant);
    set({ order });
    if (order.status === "delivered") clearInterval(demoTimer);
  };
  tick();
  demoTimer = setInterval(tick, 500);
}

// ---- live, from Swiggy ----
const FINISHED_SHOWN_MS = 60_000;
const IDLE_POLL_MS = 60_000;
let pollTimer: ReturnType<typeof setTimeout> | undefined;
let polling = false;
let lastId: string | null = null;
let hideTimer: ReturnType<typeof setTimeout> | undefined;
const api = (path: string, init?: RequestInit) => fetch(path, { credentials: "same-origin", ...init });

/** One check. Returns how long to wait before the next, or null to stop. */
async function pollOnce(): Promise<number | null> {
  if (view.order?.demo) return IDLE_POLL_MS; // a demo is on screen; leave it alone
  const res = await api("/api/swiggy/track").catch(() => null);
  if (!res || res.status >= 500) return IDLE_POLL_MS;
  if (res.status === 401) {
    set({ swiggy: { ...view.swiggy, connected: false }, order: null });
    return null; // signed out on Swiggy's side: stop until they connect again
  }
  if (!res.ok) return IDLE_POLL_MS;
  const { orders, pollSeconds } = (await res.json()) as { orders: TrackedOrder[]; pollSeconds: number };
  const live = orders[0];
  if (live) {
    clearTimeout(hideTimer);
    if (live.orderId !== lastId) set({ collapsed: false });
    lastId = live.orderId;
    set({ order: live });
    return pollSeconds * 1000;
  }
  if (lastId && view.order) {
    // It left the "on its way" list. Ask how it ended instead of guessing.
    const end = await api(`/api/swiggy/track?orderId=${encodeURIComponent(lastId)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null) as { delivered?: boolean; cancelled?: boolean } | null;
    const status: OrderStatus | null = end?.delivered ? "delivered" : end?.cancelled ? "cancelled" : null;
    lastId = null;
    if (status) {
      set({ order: { ...view.order, status, title: TITLE[status], etaText: null, progress: status === "delivered" ? 100 : view.order.progress } });
      hideTimer = setTimeout(() => set({ order: null }), FINISHED_SHOWN_MS);
    } else set({ order: null });
  }
  return IDLE_POLL_MS;
}

function loop() {
  clearTimeout(pollTimer);
  if (polling) return;
  polling = true;
  void pollOnce()
    .catch(() => IDLE_POLL_MS)
    .then((next) => {
      polling = false;
      if (next !== null && view.swiggy.connected) pollTimer = setTimeout(() => (document.hidden ? waitUntilVisible() : loop()), next);
    });
}
function waitUntilVisible() {
  const on = () => document.visibilityState === "visible" && (document.removeEventListener("visibilitychange", on), loop());
  document.addEventListener("visibilitychange", on);
}

/** Asks the server whether "Connect Swiggy" is on and whether this browser is signed in; starts watching if so. */
export async function initSwiggy(): Promise<void> {
  const status = (await api("/api/swiggy/status").then((r) => (r.ok ? r.json() : null)).catch(() => null)) as SwiggyStatus | null;
  if (!status) return;
  set({ swiggy: status });
  const flag = new URLSearchParams(location.search).get("swiggy");
  if (flag) {
    history.replaceState(history.state, "", location.pathname);
    toast(flag === "connected" && status.connected ? "Swiggy connected. Your live orders will show here." : "Could not connect to Swiggy. Try again.");
  }
  if (status.connected) loop();
}

export const connectSwiggy = () => void (location.href = "/api/swiggy/connect");

export async function disconnectSwiggy(): Promise<void> {
  clearTimeout(pollTimer);
  clearTimeout(hideTimer);
  lastId = null;
  await api("/api/swiggy/disconnect", { method: "POST", headers: { "X-Requested-With": "aajkya" } }).catch(() => null);
  set({ order: null, swiggy: { ...view.swiggy, connected: false } });
  toast("Swiggy disconnected.");
}
