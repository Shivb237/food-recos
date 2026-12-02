import { useEffect, useState } from "preact/hooks";

/**
 * Live order tracking. The screen reads one TrackedOrder from a provider.
 *
 * Today only the demo provider exists (a scripted order, so the screen can be shown and tested). The real provider is planned:
 * it would call Swiggy's `track_food_order` and `get_food_delivery_status` (both read-only, no personal details), poll no faster
 * than the interval Swiggy returns, stop at delivered or cancelled, and link to Swiggy's own track page for the map, because the
 * API has no rider position. It will stay off until Swiggy approves the integration.
 */
export type OrderStatus = "confirmed" | "preparing" | "picked_up" | "delivered" | "cancelled";

export interface TrackedOrder {
  orderId: string;
  restaurant: string;
  status: OrderStatus;
  title: string;
  /** "9 mins", or null once there is nothing left to wait for. */
  etaText: string | null;
  /** 0 to 100. */
  progress: number;
  trackUrl: string;
  demo: boolean;
}

export const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "confirmed", label: "Confirmed" },
  { status: "preparing", label: "Preparing" },
  { status: "picked_up", label: "On the way" },
  { status: "delivered", label: "Delivered" },
];

export const TITLE: Record<OrderStatus, string> = {
  confirmed: "Order confirmed",
  preparing: "Preparing your food",
  picked_up: "Out for delivery",
  delivered: "Delivered. Enjoy!",
  cancelled: "Order cancelled",
};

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

// ---- the one order on screen ----
let current: TrackedOrder | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();
const publish = (o: TrackedOrder | null) => ((current = o), listeners.forEach((l) => l()));

export function startDemoOrder(restaurant: string): void {
  clearInterval(timer);
  const t0 = Date.now();
  const tick = () => {
    const order = demoAt((Date.now() - t0) / 1000, restaurant);
    publish(order);
    if (order.status === "delivered") clearInterval(timer);
  };
  tick();
  timer = setInterval(tick, 500);
}

export function dismissOrder(): void {
  clearInterval(timer);
  publish(null);
}

export function useTrackedOrder(): TrackedOrder | null {
  const [, tick] = useState(0);
  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return current;
}
