import { useMemo, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { Place } from "../../shared/types";
import { PlaceCard } from "./PlaceCard";
import { PickCard } from "./Hero";
import { IconCheck, IconClock, IconFeather, IconRupee, IconSort, IconStar, IconSwap } from "./Icons";
import { meanRating, rankPlaces, ratingCount } from "../lib/rank";
import { PICK_SLOTS, SLOT_LABEL, type PickSlot, slotAt, suitsSlot } from "../lib/slot";
import { affinity, readTaste, recordTaste, useTaste } from "../lib/taste";

type Sort = "trusted" | "rated" | "price";
const SORT_LABEL: Record<Sort, string> = { trusted: "Trusted first", rated: "Most rated", price: "Cheapest first" };
const PAGE = 12;

interface Filters { slot: PickSlot | "any"; light: boolean; cheap: boolean; top: boolean }
const matches = (p: Place, f: Filters) =>
  (f.slot === "any" || suitsSlot(p, f.slot)) && (!f.light || p.light) && (!f.cheap || p.priceBand === "budget") && (!f.top || (p.rating?.value ?? 0) >= 4);

/** A filter toggle: icon, label, and how many places it would leave, so it reads as a control that does something. */
function Toggle({ on, icon, label, count, onClick }: { on: boolean; icon: ComponentChildren; label: string; count: number; onClick: () => void }) {
  return (
    <button class="chip fchip" type="button" aria-pressed={on} onClick={onClick}>
      <IconSwap active={on} off={icon} on={<IconCheck />} />
      {label}
      <span class="fcount" aria-label={`${count} places`}>{count}</span>
    </button>
  );
}

/**
 * The main list. A Spin card and one bar of controls (meal time, light, budget, rating, sort), then every matching place as cards:
 * always a list to choose from, never a single pick. The default order is the trusted rating plus what this phone has shown it likes.
 * `poolRef` receives the current list so the hero's Spin button spins the same places.
 */
export function Browse({ places, onOpen, onSurprise, poolRef }: { places: Place[]; onOpen: (p: Place) => void; onSurprise: (pool: Place[]) => void; poolRef?: { current: Place[] } }) {
  const taste = useTaste();
  // Taste learned during this visit applies next visit, so the list doesn't reshuffle under the visitor's finger.
  const [visitTaste] = useState(readTaste);
  const [slot, setSlot] = useState<PickSlot | "any">(() => slotAt(new Date().getHours()));
  const [light, setLight] = useState(false);
  const [cheap, setCheap] = useState(false);
  const [top, setTop] = useState(false);
  const [sort, setSort] = useState<Sort>("trusted");
  const [shown, setShown] = useState(PAGE);
  const mean = useMemo(() => meanRating(places), [places]);

  const hidden = useMemo(() => new Set(taste.hidden), [taste]);
  const open = places.filter((p) => !p.closed && p.swiggyHere !== "no" && !hidden.has(p.id));
  const f: Filters = { slot, light, cheap, top };
  const countWith = (over: Partial<Filters>) => open.filter((p) => matches(p, { ...f, ...over })).length;
  const pool = open.filter((p) => matches(p, f));
  const ranked =
    sort === "trusted"
      ? rankPlaces(pool, { mean, affinity: (p) => affinity(visitTaste, p), hidden })
      : sort === "rated"
        ? [...pool].sort((a, b) => (ratingCount(b) ?? 0) - (ratingCount(a) ?? 0))
        : [...pool].sort((a, b) => (a.mealPrice ?? Infinity) - (b.mealPrice ?? Infinity));
  if (poolRef) poolRef.current = ranked;
  const clear = () => (setSlot("any"), setLight(false), setCheap(false), setTop(false));
  // The meal time is pre-set from the clock, so it doesn't count as something the visitor turned on.
  const anyOn = light || cheap || top;
  const title = slot === "any" ? "All places" : slot === "late" ? "Late night" : `For ${SLOT_LABEL[slot].toLowerCase()}`;
  const set = <T,>(fn: (v: T) => void) => (e: Event) => { fn((e.currentTarget as HTMLSelectElement).value as T); setShown(PAGE); };
  const flip = (fn: (f: (v: boolean) => boolean) => void) => () => { fn((v) => !v); setShown(PAGE); };

  return (
    <section class="browse" aria-labelledby="browse-h">
      <header class="phead">
        <div>
          <h2 id="browse-h">{title}</h2>
          <p aria-live="polite">{ranked.length} {ranked.length === 1 ? "place" : "places"}{slot === "late" ? ". Many close by 11, so check the app" : ""}</p>
        </div>
      </header>
      <div class="browse-side">
        <PickCard onPick={() => onSurprise(ranked)} hint={ranked.length ? `Spin these ${ranked.length} places for one pick` : "Loosen a filter first"} />
        <div class="filterbar" role="group" aria-labelledby="filters-h">
          <div class="fhead"><b id="filters-h">Filters</b>{anyOn && <button class="linklike" type="button" onClick={clear}>Clear all</button>}</div>
          <label class="chip fchip fsel-wrap" data-on={slot !== "any"}>
            <IconClock />
            <select class="fsel" aria-label="Meal time" value={slot} onChange={set<PickSlot | "any">(setSlot)}>
              <option value="any">Any time</option>
              {PICK_SLOTS.map((s) => <option key={s} value={s}>{SLOT_LABEL[s]}</option>)}
            </select>
          </label>
          <Toggle on={light} icon={<IconFeather />} label="Light" count={countWith({ light: true })} onClick={flip(setLight)} />
          <Toggle on={cheap} icon={<IconRupee />} label="Under ₹200" count={countWith({ cheap: true })} onClick={flip(setCheap)} />
          <Toggle on={top} icon={<IconStar />} label="4.0 and up" count={countWith({ top: true })} onClick={flip(setTop)} />
          <label class="chip fchip fsel-wrap">
            <IconSort />
            <select class="fsel" aria-label="Sort" value={sort} onChange={set<Sort>(setSort)}>
              {(Object.keys(SORT_LABEL) as Sort[]).map((s) => <option key={s} value={s}>{SORT_LABEL[s]}</option>)}
            </select>
          </label>
        </div>
      </div>
      {ranked.length ? (
        <div class="browse-main">
          <div class="grid browse-grid">
            {ranked.slice(0, shown).map((p) => <PlaceCard key={p.id} place={p} onOpen={onOpen} onHide={(x) => recordTaste(x, "hide")} />)}
          </div>
          {ranked.length > shown && <button class="showmore" type="button" onClick={() => setShown((n) => n + PAGE)}>Show {Math.min(PAGE, ranked.length - shown)} more</button>}
        </div>
      ) : (
        <div class="empty browse-main"><b>Nothing fits all of that.</b>Loosen a filter to see more.<br /><button class="showmore" type="button" onClick={clear}>Clear filters</button></div>
      )}
    </section>
  );
}
