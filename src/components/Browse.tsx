import { useMemo, useState } from "preact/hooks";
import type { Place } from "../../shared/types";
import { PlaceCard } from "./PlaceCard";
import { meanRating, rankPlaces, ratingCount } from "../lib/rank";
import { PICK_SLOTS, SLOT_LABEL, type PickSlot, slotAt, suitsSlot } from "../lib/slot";
import { affinity, recordTaste, useTaste } from "../lib/taste";

type Sort = "trusted" | "rated" | "price";
const SORT_LABEL: Record<Sort, string> = { trusted: "Trusted first", rated: "Most rated", price: "Cheapest first" };
const PAGE = 12;

/**
 * The main list. One sticky bar of controls (meal time, light, budget, rating, sort), then every matching place as cards:
 * always a list to choose from, never a single pick. The default order is the trusted rating plus what this phone has shown it likes.
 */
export function Browse({ places, onOpen, onSurprise }: { places: Place[]; onOpen: (p: Place) => void; onSurprise: (pool: Place[]) => void }) {
  const taste = useTaste();
  const [slot, setSlot] = useState<PickSlot | "any">(() => slotAt(new Date().getHours()));
  const [light, setLight] = useState(false);
  const [cheap, setCheap] = useState(false);
  const [top, setTop] = useState(false);
  const [sort, setSort] = useState<Sort>("trusted");
  const [shown, setShown] = useState(PAGE);
  const mean = useMemo(() => meanRating(places), [places]);

  const hidden = useMemo(() => new Set(taste.hidden), [taste]);
  const pool = places.filter(
    (p) =>
      !p.closed && p.swiggyHere !== "no" && !hidden.has(p.id) &&
      (slot === "any" || suitsSlot(p, slot)) && (!light || p.light) && (!cheap || p.priceBand === "budget") && (!top || (p.rating?.value ?? 0) >= 4),
  );
  const ranked =
    sort === "trusted"
      ? rankPlaces(pool, { mean, affinity: (p) => affinity(taste, p), hidden })
      : sort === "rated"
        ? [...pool].sort((a, b) => (ratingCount(b) ?? 0) - (ratingCount(a) ?? 0))
        : [...pool].sort((a, b) => (a.mealPrice ?? Infinity) - (b.mealPrice ?? Infinity));
  const clear = () => (setSlot("any"), setLight(false), setCheap(false), setTop(false));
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
      <div class="filterbar" role="group" aria-label="Filters">
        <select class="chip fsel" aria-label="Meal time" value={slot} onChange={set<PickSlot | "any">(setSlot)}>
          <option value="any">Any time</option>
          {PICK_SLOTS.map((s) => <option key={s} value={s}>{SLOT_LABEL[s]}</option>)}
        </select>
        <button class="chip" type="button" aria-pressed={light} onClick={flip(setLight)}>Light</button>
        <button class="chip" type="button" aria-pressed={cheap} onClick={flip(setCheap)}>Under ₹200</button>
        <button class="chip" type="button" aria-pressed={top} onClick={flip(setTop)}>4.0 and up</button>
        <select class="chip fsel" aria-label="Sort" value={sort} onChange={set<Sort>(setSort)}>
          {(Object.keys(SORT_LABEL) as Sort[]).map((s) => <option key={s} value={s}>{SORT_LABEL[s]}</option>)}
        </select>
        <button class="chip" type="button" disabled={!ranked.length} onClick={() => onSurprise(ranked)}>Surprise me</button>
      </div>
      {ranked.length ? (
        <>
          <div class="grid browse-grid">
            {ranked.slice(0, shown).map((p) => <PlaceCard key={p.id} place={p} onOpen={onOpen} onHide={(x) => recordTaste(x, "hide")} />)}
          </div>
          {ranked.length > shown && <button class="showmore" type="button" onClick={() => setShown((n) => n + PAGE)}>Show {Math.min(PAGE, ranked.length - shown)} more</button>}
        </>
      ) : (
        <div class="empty"><b>Nothing fits all of that.</b>Loosen a filter to see more.<br /><button class="showmore" type="button" onClick={clear}>Clear filters</button></div>
      )}
    </section>
  );
}
