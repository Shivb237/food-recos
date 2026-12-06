import { useEffect, useRef } from "preact/hooks";
import { burstAt } from "../lib/fx";
import { STEPS, setCollapsed, useTracker } from "../lib/tracker";
import { IconClose } from "./Icons";

/** "9 mins" -> "9m", for the small tab. */
const short = (eta: string | null) => (eta ? eta.replace(/\s*mins?$/i, "m") : "✓");

/**
 * The live-order card, and the small tab it shrinks to.
 *  - Open: a panel on the right on a laptop, a card under the top bar on a phone.
 *  - Closed (the cross): a small rounded tab. On a laptop it peeks out of the right edge and slides out on hover or focus;
 *    on a phone it is a small pill at the top right. Click or tap opens the card again.
 */
export function OrderTracker() {
  const { order, collapsed } = useTracker();
  const card = useRef<HTMLElement>(null);
  const opened = useRef(false);
  const done = order?.status === "delivered";

  useEffect(() => { if (done && !collapsed && card.current) burstAt(card.current, { n: 70, spread: 1.1 }); }, [done]);
  // After the visitor reopens the card, move focus into it so keyboard and screen-reader users land on it.
  useEffect(() => { if (!collapsed && opened.current) { card.current?.focus(); opened.current = false; } }, [collapsed]);

  if (!order) return null;

  if (collapsed) {
    return (
      <button class="tracker-tab" data-status={order.status} type="button" aria-label={`Show live order from ${order.restaurant}: ${order.title}${order.etaText ? `, about ${order.etaText} away` : ""}`} onClick={() => { opened.current = true; setCollapsed(false); }}>
        <i class="dot" aria-hidden="true" />
        <span class="t-eta">{short(order.etaText)}</span>
        <span class="t-rest">{order.restaurant}</span>
      </button>
    );
  }

  const at = Math.max(0, STEPS.findIndex((s) => s.status === order.status));
  return (
    <aside ref={card} class="tracker" data-status={order.status} aria-label="Live order" tabIndex={-1}>
      <header>
        <span class="live"><i aria-hidden="true" />{done ? "Order complete" : order.status === "cancelled" ? "Order cancelled" : "Live order"}</span>
        {order.demo && <span class="demo">Demo</span>}
        <button class="x" type="button" aria-label="Minimise the order card" onClick={() => setCollapsed(true)}><IconClose /></button>
      </header>
      <h3>{order.title}</h3>
      <p class="rest">{order.restaurant}</p>
      <p class="eta">{order.etaText ? <><b>{order.etaText}</b><span> away</span></> : <b class={done ? "ok" : ""}>{done ? "All done" : "Stopped"}</b>}</p>
      <div class="bar" role="progressbar" aria-label="Order progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={order.progress}>
        <i style={{ transform: `scaleX(${order.progress / 100})` }} />
      </div>
      <ol class="steps">
        {STEPS.map((s, i) => (
          <li key={s.status} data-state={i < at || done ? "done" : i === at ? "now" : "next"}><i aria-hidden="true" />{s.label}</li>
        ))}
      </ol>
      {!done && order.status !== "cancelled" && <a class="map" href={order.trackUrl} target="_blank" rel="noopener">Open live map on Swiggy</a>}
      <p class="note">{order.demo ? "A demo order. Nothing was ordered." : "Powered by Swiggy. The map is on Swiggy's own page."}</p>
      <p class="sr-only" role="status" aria-live="polite">{order.title}{order.etaText ? `, about ${order.etaText} away` : ""}</p>
    </aside>
  );
}
