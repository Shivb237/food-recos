import type { Rating } from "../../shared/types";
import { formatCount, parseCount } from "../lib/rank";

/** "4.7 ★ 143": the average with how many people gave it, because one without the other proves little. */
export function RatingChip({ rating }: { rating: Rating }) {
  const n = parseCount(rating.count);
  return (
    <span class={`rchip ${rating.value < 4 ? "mid" : ""}`} title={`${rating.source}, ${rating.count} ratings`} aria-label={`Rated ${rating.value.toFixed(1)} on ${rating.source}, ${rating.count} ratings`}>
      {rating.value.toFixed(1)} ★{n != null && <span class="rcount"> {formatCount(n)}</span>}
    </span>
  );
}
