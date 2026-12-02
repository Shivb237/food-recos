import type { Place } from "../../shared/types";
import { IconBookmark, IconClose } from "./Icons";
import { PlaceMedia } from "./PlaceMedia";
import { photoExpected } from "../lib/coverage";
import { FEW_RATINGS, ratingCount } from "../lib/rank";
import { useSaved } from "../lib/storage";
import { HeartChip } from "./Social";
import { mealText } from "./PriceBand";
import { BAND_LABEL } from "../../shared/price";

const TIER = ["", "₹", "₹₹", "₹₹₹"];

/**
 * One place, as a card. Generated art already prints the name, cuisine and price tier,
 * so under it we show the price in words; under a photo we show the name and cuisine.
 * `onHide` adds a small "Not for me" cross, used in the main list so the app can learn what to stop showing.
 */
export function PlaceCard({ place, onOpen, onHide }: { place: Place; onOpen: (p: Place) => void; onHide?: (p: Place) => void }) {
  const saved = useSaved().includes(place.id);
  const photo = photoExpected(place);
  const meal = mealText(place);
  const meta = photo
    ? [place.cuisine, place.priceTier ? TIER[place.priceTier] : null].filter(Boolean).join(" · ")
    : [place.priceBand ? BAND_LABEL[place.priceBand] : null, meal].filter(Boolean).join(" · ") || null;
  const n = ratingCount(place);
  return (
    <div class="cardwrap">
      <button class="card" type="button" onClick={() => onOpen(place)}>
        <PlaceMedia
          place={place}
          corner={<><HeartChip slug={place.id} />{saved ? <span class="saved-dot" title="Saved"><IconBookmark filled /></span> : null}</>}
        />
        <span class="card-body">
          {photo && <span class="card-name">{place.name}</span>}
          {meta && <span class="card-meta">{meta}</span>}
          {photo && meal && <span class="card-meta">{meal}</span>}
          {!place.rating ? <span class="gtk">New, not rated yet</span> : n != null && n < FEW_RATINGS ? <span class="gtk">Few ratings</span> : null}
          {place.flag && <span class="gtk">Good to know</span>}
        </span>
      </button>
      {onHide && <button class="hide-btn" type="button" aria-label={`Not for me: ${place.name}`} title="Not for me" onClick={() => onHide(place)}><IconClose /></button>}
    </div>
  );
}
