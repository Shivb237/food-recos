import { useEffect, useRef } from "preact/hooks";
import { burstAt } from "../lib/fx";
import { STEPS, dismissOrder, useTrackedOrder } from "../lib/tracker";
import { IconClose } from "./Icons";

/**
 * The live-order card. A panel on the right on a laptop, a card above the bottom edge on a phone.
 * It shows what the order is doing in plain words, an honest ETA, and four steps; the map stays on Swiggy's own page.
 */
export function OrderTracker() {
  const order = useTrackedOrder();
  const ref = useRef<HTMLElement>(null);
  const done = order?.status === "delivered";

  useEffect(() => {
    document.documentElement.classList.toggle("has-tracker", !!order);
    return () => document.documentElement.classList.remove("has-tracker");
  }, [!!order]);
  useEffect(() => { if (done && ref.current) burstAt(ref.current, { n: 70, spread: 1.1 }); }, [done]);

  if (!order) return null;
  const at = Math.max(0, STEPS.findIndex((s) => s.status === order.status));
  return (
    <aside ref={ref} class="tracker" data-status={order.status} aria-label="Live order">
      <header>
        <span class="live"><i aria-hidden="true" />{done ? "Order complete" : "Live order"}</span>
        {order.demo && <span class="demo">Demo</span>}
        <button class="x" type="button" aria-label="Hide the order card" onClick={dismissOrder}><IconClose /></button>
      </header>
      <h3>{order.title}</h3>
      <p class="rest">{order.restaurant}</p>
      <p class="eta">
        {order.etaText ? <><b>{order.etaText}</b><span> away</span></> : <b class="ok">All done</b>}
      </p>
      <div class="bar" role="progressbar" aria-label="Order progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={order.progress}>
        <i style={{ transform: `scaleX(${order.progress / 100})` }} />
      </div>
      <ol class="steps">
        {STEPS.map((s, i) => (
          <li key={s.status} data-state={i < at || done ? "done" : i === at ? "now" : "next"}><i aria-hidden="true" />{s.label}</li>
        ))}
      </ol>
      <a class="map" href={order.trackUrl} target="_blank" rel="noopener">Open live map on Swiggy</a>
      {order.demo && <p class="note">A demo order. Nothing was ordered.</p>}
      <p class="sr-only" role="status" aria-live="polite">{order.title}{order.etaText ? `, about ${order.etaText} away` : ""}</p>
    </aside>
  );
}
