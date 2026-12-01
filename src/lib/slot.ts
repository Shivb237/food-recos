import type { Slot } from "../../shared/types";

export const SLOT_LABEL: Record<Slot, string> = { breakfast: "Breakfast", lunch: "Lunch", snack: "Evening snack", dinner: "Dinner" };

/** Which meal it is at a given hour (0-23): breakfast to 11, lunch to 15, snack to 19, dinner after, including late night. */
export function slotAt(hour: number): Slot {
  return hour >= 6 && hour < 11 ? "breakfast" : hour >= 11 && hour < 15 ? "lunch" : hour >= 15 && hour < 19 ? "snack" : "dinner";
}
