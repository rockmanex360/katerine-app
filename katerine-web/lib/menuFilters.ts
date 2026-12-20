import type { Cuisine, MenuItem, PlanGoal } from "@/lib/types";
import type { Plan } from "@/components/ui/PlanTag";

export type MenuType = "mains" | "sides" | "drinks";

export const TYPES: { value: MenuType; category: string; label: string; noun: string }[] = [
  { value: "mains", category: "MAIN", label: "Mains", noun: "mains" },
  { value: "sides", category: "SIDE", label: "Sides", noun: "sides" },
  { value: "drinks", category: "DRINK", label: "Drinks", noun: "drinks" },
];

export const CUISINES: { value: Cuisine; slug: string; label: string }[] = [
  { value: "INDONESIAN", slug: "indonesian", label: "Indonesian" },
  { value: "WESTERN", slug: "western", label: "Western" },
  { value: "JAPANESE", slug: "japanese", label: "Japanese" },
  { value: "CHINESE", slug: "chinese", label: "Chinese" },
];

export const GOALS: { value: PlanGoal; slug: string; label: string; plan: Plan }[] = [
  { value: "HIGH_PROTEIN", slug: "high-protein", label: "High Protein", plan: "protein" },
  { value: "SLIMMING", slug: "slimming", label: "Slimming", plan: "slimming" },
  { value: "PRENATAL", slug: "prenatal", label: "Prenatal", plan: "prenatal" },
  { value: "EVERYDAY", slug: "everyday", label: "Everyday", plan: "everyday" },
];

export const PAGE_SIZE = 12;

export interface MenuFilters {
  type: MenuType;
  cuisine: Cuisine | null;
  goal: PlanGoal | null;
}

type Params = { get(name: string): string | null };

/** Reads filters from the URL; anything unrecognised falls back to the default. */
export function parseFilters(params: Params): MenuFilters {
  const type = TYPES.find((t) => t.value === params.get("type"))?.value ?? "mains";
  if (type !== "mains") return { type, cuisine: null, goal: null };
  return {
    type,
    cuisine: CUISINES.find((c) => c.slug === params.get("cuisine"))?.value ?? null,
    goal: GOALS.find((g) => g.slug === params.get("goal"))?.value ?? null,
  };
}

/** Query string for the filters, defaults omitted. Empty string when nothing is set. */
export function buildQuery(filters: MenuFilters): string {
  const params = new URLSearchParams();
  if (filters.type !== "mains") params.set("type", filters.type);
  const cuisine = CUISINES.find((c) => c.value === filters.cuisine);
  if (filters.type === "mains" && cuisine) params.set("cuisine", cuisine.slug);
  const goal = GOALS.find((g) => g.value === filters.goal);
  if (filters.type === "mains" && goal) params.set("goal", goal.slug);
  return params.toString();
}

export function filterItems(items: MenuItem[], filters: MenuFilters): MenuItem[] {
  return items.filter(
    (item) =>
      (!filters.cuisine || item.cuisine === filters.cuisine) &&
      (!filters.goal || item.planGoal === filters.goal),
  );
}
