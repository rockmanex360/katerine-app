"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useApi } from "@/lib/useApi";
import { getMenu } from "@/lib/api/menu";
import { Button } from "@/components/ui/Button";
import { PageEmpty, PageError } from "@/components/ui/PageState";
import { PillTab } from "@/components/ui/PillTab";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { MenuGrid } from "@/components/menu/MenuGrid";
import { MenuSkeleton } from "@/components/menu/MenuSkeleton";
import {
  CUISINES,
  GOALS,
  PAGE_SIZE,
  TYPES,
  buildQuery,
  filterItems,
  parseFilters,
  type MenuFilters,
} from "@/lib/menuFilters";

const ROW_CLASSES =
  "-mx-6 -my-1 flex gap-2 overflow-x-auto px-6 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden";

export function MenuView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);

  const { data, error, loading, retry } = useApi(() => getMenu());

  const [showAll, setShowAll] = useState(false);
  const focusAfterExpand = useRef(false);
  const focusRef = useRef<HTMLElement>(null);

  // Filters live in the URL. pushState keeps back/forward working without a navigation or a scroll.
  function update(next: MenuFilters) {
    const query = buildQuery(next);
    window.history.pushState(null, "", query ? `${pathname}?${query}` : pathname);
  }

  const type = TYPES.find((t) => t.value === filters.type) ?? TYPES[0];
  const byType = useMemo(() => {
    const groups: Record<string, typeof data> = { MAIN: [], SIDE: [], DRINK: [] };
    for (const item of data ?? []) groups[item.category]?.push(item);
    return groups as Record<string, NonNullable<typeof data>>;
  }, [data]);

  const all = useMemo(() => byType[type.category] ?? [], [byType, type.category]);
  const filtered = useMemo(() => filterItems(all, filters), [all, filters]);

  const paged = filters.type === "mains" && !showAll;
  const visible = paged ? filtered.slice(0, PAGE_SIZE) : filtered;
  const entries = visible.map((item) => ({ item, index: all.indexOf(item) }));
  const hiddenCount = filtered.length - visible.length;

  useEffect(() => {
    if (showAll && focusAfterExpand.current) {
      focusAfterExpand.current = false;
      focusRef.current?.focus({ preventScroll: true });
    }
  }, [showAll]);

  if (error) return <PageError message="Couldn't load the menu. Check your connection and try again." onRetry={retry} />;
  if (loading || !data) return <MenuSkeleton />;

  const cuisineLabel = CUISINES.find((c) => c.value === filters.cuisine)?.label;
  const goalLabel = GOALS.find((g) => g.value === filters.goal)?.label;
  const activeLabels = [cuisineLabel, goalLabel].filter(Boolean) as string[];
  const countText = `${filtered.length} ${filtered.length === 1 ? type.noun.replace(/s$/, "") : type.noun}${
    activeLabels.length ? `, ${activeLabels.join(", ")}` : ""
  }`;

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-3">
        <SegmentedControl
          label="Menu section"
          options={TYPES.map((t) => ({ value: t.value, label: `${t.label} · ${byType[t.category]?.length ?? 0}` }))}
          value={filters.type}
          onChange={(value) => update({ type: value as MenuFilters["type"], cuisine: null, goal: null })}
          className="self-start"
        />

        {filters.type === "mains" && (
          <>
            <div role="group" aria-label="Cuisine" className={ROW_CLASSES}>
              <PillTab active={!filters.cuisine} onClick={() => update({ ...filters, cuisine: null })}>
                All cuisines
              </PillTab>
              {CUISINES.map((c) => (
                <PillTab
                  key={c.value}
                  active={filters.cuisine === c.value}
                  onClick={() => update({ ...filters, cuisine: c.value })}
                >
                  {c.label}
                </PillTab>
              ))}
            </div>
            <div role="group" aria-label="Plan goal" className={ROW_CLASSES}>
              {GOALS.map((g) => (
                <PillTab
                  key={g.value}
                  dot={g.plan}
                  active={filters.goal === g.value}
                  onClick={() => update({ ...filters, goal: filters.goal === g.value ? null : g.value })}
                >
                  {g.label}
                </PillTab>
              ))}
            </div>
          </>
        )}
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {countText}
      </p>

      {filtered.length === 0 ? (
        <PageEmpty
          title="Nothing matches"
          message={
            activeLabels.length
              ? `No ${type.noun} match ${activeLabels.join(" and ")}.`
              : `There are no ${type.noun} on the menu yet.`
          }
          action={
            activeLabels.length > 0 && (
              <Button variant="secondary" onClick={() => update({ type: filters.type, cuisine: null, goal: null })}>
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <MenuGrid entries={entries} focusIndex={showAll ? PAGE_SIZE : null} focusRef={focusRef} />
      )}

      {paged && hiddenCount > 0 && (
        <div className="flex justify-center">
          <Button
            variant="secondary"
            size="more"
            onClick={() => {
              setShowAll(true);
              focusAfterExpand.current = true;
            }}
          >
            Show all {filtered.length} mains
          </Button>
        </div>
      )}
    </div>
  );
}
