import { useState } from "preact/hooks";
import type { Place } from "../../shared/types";
import { IconBookmark, IconClose, IconMore } from "./Icons";
import { toast } from "../lib/toast";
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
 * `onHide` adds a "⋯" menu with "Not for me", used in the main list so the app can learn what to stop showing.
 */
export function PlaceCard({ place, onOpen, onHide }: { place: Place; onOpen: (p: Place) => void; onHide?: (p: Place) => void }) {
  const saved = useSaved().includes(place.id);
  const [menu, setMenu] = useState(false);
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
      {onHide && (
        <>
          <button class="more-btn" type="button" aria-label={`More options for ${place.name}`} aria-expanded={menu} onClick={() => setMenu((v) => !v)}><IconMore /></button>
          {menu && (
            <div class="card-menu" role="group" aria-label={`Options for ${place.name}`}>
              <button class="cm-hide" type="button" onClick={() => { setMenu(false); onHide(place); toast(`Hidden. We'll show fewer like ${place.name}.`); }}>
                <IconClose />Not for me
              </button>
              <button class="cm-cancel" type="button" onClick={() => setMenu(false)}>Cancel</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
