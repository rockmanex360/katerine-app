import { formatCurrency } from "@/lib/format";
import type { MenuItem } from "@/lib/types";

export function formatFromPrice(priceMinor: number): string {
  return formatCurrency(priceMinor);
}

const GOALS: Record<string, string> = {
  HIGH_PROTEIN: "High Protein",
  SLIMMING: "Slimming",
  PRENATAL: "Prenatal",
  EVERYDAY: "Everyday",
};

export function goalLabel(goal: MenuItem["planGoal"]): string {
  return goal ? (GOALS[goal] ?? "") : "";
}

export function cuisineLabel(cuisine: MenuItem["cuisine"]): string {
  return cuisine ? cuisine.charAt(0) + cuisine.slice(1).toLowerCase() : "";
}

/** Dishes shown when no weekly menu is published (from the design). */
export const FALLBACK_WEEK = [
  "Nasi Ayam Bakar",
  "Salmon Teriyaki Don",
  "Ayam Kung Pao",
  "Grilled Chicken, Quinoa & Greens",
  "Beef Rendang Bowl",
];

export const STRIP_DISHES = [
  "Beef Rendang Bowl",
  "Gyudon",
  "Ayam Kung Pao",
  "Pepes Ikan Kemangi",
  "Baked Salmon & Mash",
  "Chicken Katsu Curry",
  "Nasi Hainan Ayam",
  "Soto Ayam Lamongan",
  "Beef Lasagna",
  "Sapi Lada Hitam",
  "Tofu & Edamame Poke",
  "Sop Buntut",
];
