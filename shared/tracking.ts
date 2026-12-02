/** One live order as the screen needs it, whether it came from Swiggy or from the scripted demo. */
export type OrderStatus = "confirmed" | "preparing" | "picked_up" | "delivered" | "cancelled";

export interface TrackedOrder {
  orderId: string;
  restaurant: string;
  status: OrderStatus;
  /** Swiggy's own headline for the order ("Out for delivery"). */
  title: string;
  /** "9 mins", or null once there is nothing left to wait for. */
  etaText: string | null;
  /** 0 to 100. */
  progress: number;
  trackUrl: string;
  demo: boolean;
}

export const TITLE: Record<OrderStatus, string> = {
  confirmed: "Order confirmed",
  preparing: "Preparing your food",
  picked_up: "Out for delivery",
  delivered: "Delivered. Enjoy!",
  cancelled: "Order cancelled",
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const text = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Turn one entry of Swiggy's `track_food_order` answer into a TrackedOrder. Null when it has no usable order id. */
export function fromSwiggy(o: Record<string, unknown>): TrackedOrder | null {
  const orderId = text(o.orderId, 40);
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(orderId)) return null;
  const progress = Math.round(clamp(Number(o.progressPercentage) || 0, 0, 100));
  const raw = text(o.orderStatus).toLowerCase();
  const status: OrderStatus = /cancel/.test(raw)
    ? "cancelled"
    : raw === "delivered" || progress >= 100
      ? "delivered"
      : /picked|out_for|out for|on_the_way|dispatch/.test(raw)
        ? "picked_up"
        : progress < 20
          ? "confirmed"
          : progress < 55
            ? "preparing"
            : "picked_up";
  return {
    orderId,
    restaurant: text(o.subtitle) || "Your order",
    status,
    title: text(o.title) || TITLE[status],
    etaText: status === "delivered" || status === "cancelled" ? null : text(o.etaText, 30) || null,
    progress,
    trackUrl: `https://www.swiggy.com/track-order/${orderId}`,
    demo: false,
  };
}

/** "30s" -> 30. Never faster than every 15 seconds, whatever Swiggy suggests. */
export const pollSecondsFrom = (v: unknown) => Math.max(15, parseInt(String(v ?? ""), 10) || 30);
