import { MenuCard } from "@/components/menu/MenuCard";
import type { MenuItem } from "@/lib/types";

/** Two compact columns on phones, then as many 260px+ columns as fit. */
export const GRID_CLASSES =
  "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] sm:gap-x-[22px] sm:gap-y-8";

interface MenuGridProps {
  /** Dishes to show, each with its position in the full category list. */
  entries: { item: MenuItem; index: number }[];
  /** Index (within `entries`) of the card that receives focus, if any. */
  focusIndex: number | null;
  focusRef: React.Ref<HTMLElement>;
}

export function MenuGrid({ entries, focusIndex, focusRef }: MenuGridProps) {
  return (
    <div className={GRID_CLASSES}>
      {entries.map(({ item, index }, i) => (
        <MenuCard key={item.id} item={item} index={index} ref={i === focusIndex ? focusRef : undefined} />
      ))}
    </div>
  );
}
