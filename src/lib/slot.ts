import type { Place, Slot } from "../../shared/types";

/** The meals the data is tagged with, plus "late" (11 pm to 6 am), which is not a tag: it borrows snack and dinner places. */
export type PickSlot = Slot | "late";
export const PICK_SLOTS: PickSlot[] = ["breakfast", "lunch", "snack", "dinner", "late"];
export const SLOT_LABEL: Record<PickSlot, string> = { breakfast: "Breakfast", lunch: "Lunch", snack: "Evening snack", dinner: "Dinner", late: "Late night" };

/** Which meal it is at a given hour (0-23): breakfast to 11, lunch to 15, snack to 19, dinner to 23, then late night. */
export function slotAt(hour: number): PickSlot {
  return hour >= 6 && hour < 11 ? "breakfast" : hour >= 11 && hour < 15 ? "lunch" : hour >= 15 && hour < 19 ? "snack" : hour >= 19 && hour < 23 ? "dinner" : "late";
}

export const suitsSlot = (p: Place, slot: PickSlot) => (slot === "late" ? p.slots.includes("snack") || p.slots.includes("dinner") : p.slots.includes(slot));
