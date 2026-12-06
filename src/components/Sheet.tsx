import { useEffect, useRef, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { Place } from "../../shared/types";
import { sectionById } from "../data";
import { IconBookmark, IconClose, IconExternal, IconPin, IconShare, IconShuffle, IconSwap } from "./Icons";
import { PlaceMedia } from "./PlaceMedia";
import { VegBadge } from "./VegBadge";
import { hasRealZomato, swiggyLink, zomatoLink } from "../lib/links";
import { burstAt, reducedMotion } from "../lib/fx";
import { pushRecent, toggleSaved, useSaved } from "../lib/storage";
import { toast } from "../lib/toast";
import { Comments, ReportProblem, SocialBar } from "./Social";
import { PriceBand, mealText } from "./PriceBand";
import { setLike, useSocial } from "../lib/social";
import { recordTaste } from "../lib/taste";

const FOCUSABLE = 'a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])';

/** Bottom sheet: scrim, focus trap, Esc, swipe down to close. The page behind is made inert. */
export function SheetShell({ onClose, labelledBy, children }: { onClose: () => void; labelledBy: string; children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const closing = useRef(false);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setShown(false);
    setTimeout(onClose, reducedMotion() ? 0 : 260);
  };

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const main = document.getElementById("main-root");
    main?.setAttribute("inert", "");
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    const focus = setTimeout(() => ref.current?.querySelector<HTMLElement>(".sclose")?.focus({ preventScroll: true }), 60);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(focus);
      main?.removeAttribute("inert");
      document.body.style.overflow = "";
      if (before && document.contains(before)) before.focus({ preventScroll: true });
    };
  }, []);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") return close();
    if (e.key !== "Tab") return;
    const items = [...(ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0]!, last = items[items.length - 1]!;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  // Swipe down from the top of the sheet to close.
  const drag = useRef<{ y: number; dy: number } | null>(null);
  const onTouchStart = (e: TouchEvent) => {
    const sheet = ref.current;
    if (!sheet || sheet.scrollTop > 0 || (e.target as HTMLElement).closest("a,button,input")) return;
    drag.current = { y: e.touches[0]!.clientY, dy: 0 };
    sheet.style.transition = "none";
  };
  const onTouchMove = (e: TouchEvent) => {
    if (!drag.current || !ref.current) return;
    drag.current.dy = Math.max(0, e.touches[0]!.clientY - drag.current.y);
    ref.current.style.transform = `translateY(${drag.current.dy}px)`;
  };
  const onTouchEnd = () => {
    if (!drag.current || !ref.current) return;
    const { dy } = drag.current;
    drag.current = null;
    ref.current.style.transition = "";
    ref.current.style.transform = "";
    if (dy > 110) close();
  };

  return (
    <>
      <div class={`scrim ${shown ? "on" : ""}`} onClick={close} />
      <div
        ref={ref}
        class={`sheet ${shown ? "on" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        onKeyDown={onKey}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <div class="grab" aria-hidden="true" />
        <button class="sclose" type="button" onClick={close} aria-label="Close"><IconClose /></button>
        {children}
      </div>
    </>
  );
}

function shareUrl(place: Place) {
  return `${location.origin}/?p=${place.id}`;
}

async function share(place: Place) {
  const url = shareUrl(place);
  const data = { title: place.name, text: `${place.name}: a pick on Aaj Kya near Manikonda`, url };
  try {
    if (navigator.share) return void (await navigator.share(data));
    await navigator.clipboard.writeText(url);
    toast("Link copied");
  } catch (e) {
    if ((e as DOMException)?.name !== "AbortError") toast("Couldn't share that. Copy the page link instead.");
  }
}

export function PlaceDetail({ place, label, onAgain }: { place: Place; label?: string | null; onAgain?: () => void }) {
  const saved = useSaved().includes(place.id);
  const social = useSocial();
  const section = sectionById[place.section];
  const lastTap = useRef(0);
  const tapLike = (e: TouchEvent) => {
    if ((e.target as HTMLElement).closest("a,button,.slides")) return;
    const t = Date.now();
    if (t - lastTap.current < 320) {
      e.preventDefault();
      doubleTapLike(place.id, social.status === "ready");
      lastTap.current = 0;
    } else lastTap.current = t;
  };
  useEffect(() => pushRecent(place.id), [place.id]);

  return (
    <div class="detail" style={{ "--c": `var(--c-${place.section})`, "--s": `var(--s-${place.section})` } as Record<string, string>}>
      <div class="likezone" onDblClick={() => doubleTapLike(place.id, social.status === "ready")} onTouchEnd={tapLike}>
        <PlaceMedia place={place} wide artOnly gallery />
        <div class="burst" id="burst" aria-hidden="true"><svg viewBox="0 0 256 256" fill="currentColor"><path d="M240,102c0,70-103.79,126.66-108.21,129a8,8,0,0,1-7.58,0C119.79,228.66,16,172,16,102A62.07,62.07,0,0,1,78,40c20.65,0,38.73,8.88,50,23.89C139.27,48.88,157.35,40,178,40A62.07,62.07,0,0,1,240,102Z" /></svg></div>
      </div>
      {label && <div class="slabel">{label}</div>}
      <h2 class="sname" id="sheet-title">{place.name}</h2>
      <div class="sline">
        <VegBadge veg={place.veg} />
        {place.cuisine && <span>{place.cuisine}</span>}
        {/* Budget, Mid-range and Premium sections just repeat the price band, so show only one of them. */}
        {!["budget", "mid", "premium"].includes(place.section) && <span class="secpill">{section.title}</span>}
        <PriceBand place={place} />
      </div>

      <SocialBar place={place} />

      {place.closed && <div class="sflag closed"><b>Check the app first</b>{place.flag}</div>}

      {(place.rating || place.price || place.mealPrice) && (
        <div class="facts">
          {place.rating && (
            <div class="fact"><span>Rating · {place.rating.source}</span><b>{place.rating.value.toFixed(1)} ★</b> <small>({place.rating.count})</small></div>
          )}
          {place.mealPrice && <div class="fact"><span>Ordering</span><b>{mealText(place)}</b></div>}
          {place.price && <div class="fact"><span>Dining out</span><b>{place.price}</b></div>}
        </div>
      )}
      {place.mealPrice && <p class="pricenote">Ordering prices are from delivery menus, October 2026{place.priceConfidence === "estimate" ? ", and this one is an estimate" : ""}. Dining-out prices are usually different.</p>}
      {place.note && <p class="snote">{place.note}</p>}
      {place.flag && !place.closed && <div class="sflag"><b>Good to know</b>{place.flag}</div>}

      {/* Pinned to the bottom of the sheet until the visitor scrolls to it, so ordering is always one tap away. */}
      <div class="orderbar">
        <a class="cta sw" href={swiggyLink(place)} target="_blank" rel="noopener" onClick={() => recordTaste(place, "order")}>{place.swiggyUrl ? "Order on Swiggy" : "Find on Swiggy"}</a>
        <a class="cta zo" href={zomatoLink(place)} target="_blank" rel="noopener" onClick={() => recordTaste(place, "order")}>{hasRealZomato(place) ? "Order on Zomato" : "Find on Zomato"}</a>
      </div>
      <div class="actions">
        {place.swiggyHere !== "yes" && place.swiggyChecked && (
          <p class="linknote">
            {place.swiggyHere === "no" ? "Swiggy said it does not deliver to Manikonda" : "We could not find it on Swiggy for Manikonda"} when we checked on {new Date(place.swiggyChecked).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}. Check the app before you plan on it.
          </p>
        )}
        {(!place.swiggyUrl || !hasRealZomato(place)) && <p class="linknote">{[!place.swiggyUrl && "Swiggy", !hasRealZomato(place) && "Zomato"].filter(Boolean).join(" and ")} open{place.swiggyUrl && hasRealZomato(place) ? "" : !place.swiggyUrl && !hasRealZomato(place) ? "" : "s"} a search for this place.</p>}
        <ReportProblem place={place} />
        {onAgain && <button class="cta again" type="button" onClick={onAgain}><IconShuffle />Pick another</button>}
        <div class="subactions">
          <button
            class="subbtn"
            type="button"
            aria-pressed={saved}
            onClick={(e) => {
              const on = toggleSaved(place.id);
              if (on) recordTaste(place, "save");
              toast(on ? "Saved to your list" : "Removed from your list");
              if (on) burstAt(e.currentTarget, { n: 18, spread: 0.8 });
            }}
          >
            <IconSwap active={saved} off={<IconBookmark />} on={<IconBookmark filled />} />{saved ? "Saved" : "Save for later"}
          </button>
          <button class="subbtn" type="button" onClick={() => share(place)}><IconShare />Share</button>
          {place.googleMapsUrl && <a class="subbtn" href={place.googleMapsUrl} target="_blank" rel="noopener"><IconPin />Map<IconExternal /></a>}
        </div>
      </div>
      <Comments place={place} />
    </div>
  );
}

/** Double-tap the picture: heart burst, and a like (never an un-like, like Instagram). */
function doubleTapLike(id: string, enabled: boolean) {
  if (!enabled) return;
  const b = document.getElementById("burst");
  if (b && !reducedMotion()) {
    b.classList.remove("go");
    void b.offsetWidth;
    b.classList.add("go");
  }
  burstAt(document.querySelector(".likezone"), { n: 22, hearts: true, spread: 1.6, up: 0.7 });
  void setLike(id, true);
}

/** What the sheet shows while the pick shuffles. */
export function RollingView({ current }: { current: Place }) {
  return (
    <div class="detail rolling">
      <PlaceMedia place={current} wide />
      <div class="slabel">Picking for you…</div>
      <h2 class="sname" id="sheet-title">{current.name}</h2>
    </div>
  );
}
