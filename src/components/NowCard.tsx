import type { Place } from "../../shared/types";
import { swiggyLink } from "../lib/links";
import { mealText } from "./PriceBand";
import { PlaceMedia } from "./PlaceMedia";

/** One answer to "what now?": a single place, why it fits, and the two things you can do with it. */
export function NowCard({ place, lead, onOpen, onAnother }: { place: Place; lead: string[]; onOpen: (p: Place) => void; onAnother: () => void }) {
  const reason = [...lead, mealText(place), place.rating ? `★ ${place.rating.value}` : null].filter(Boolean).join(" · ");
  return (
    <article class="now-card">
      <button class="now-media" type="button" onClick={() => onOpen(place)} aria-label={`Open ${place.name}`}>
        <PlaceMedia place={place} wide />
      </button>
      <h3>{place.name}</h3>
      <p class="now-reason">{reason}</p>
      <div class="now-actions">
        <a class="cta sw" href={swiggyLink(place)} target="_blank" rel="noopener">{place.swiggyUrl ? "Order on Swiggy" : "Find on Swiggy"}</a>
        <button class="cta ghost" type="button" onClick={onAnother}>Show another</button>
      </div>
    </article>
  );
}
