"use client";

import { forwardRef, useCallback, useState } from "react";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { PlanTag } from "@/components/ui/PlanTag";
import { TagPill } from "@/components/ui/TagPill";
import { formatCurrency } from "@/lib/format";
import { CUISINES, GOALS } from "@/lib/menuFilters";
import type { MenuItem } from "@/lib/types";

const TONES = ["clay", "mist", "sand", "fog", "oat", "linen"] as const;

interface MenuCardProps {
  item: MenuItem;
  /** Position in the full list of this category, so a dish keeps its colour while filtering. */
  index: number;
}

export const MenuCard = forwardRef<HTMLElement, MenuCardProps>(function MenuCard({ item, index }, ref) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPhoto = Boolean(item.imageUrl) && failedUrl !== item.imageUrl;
  const goal = GOALS.find((g) => g.value === item.planGoal);
  const cuisine = CUISINES.find((c) => c.value === item.cuisine);
  const isMain = item.category === "MAIN";

  // A broken image can fail before React attaches onError, so also check once it mounts.
  const photoRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (img && img.complete && img.naturalWidth === 0) setFailedUrl(item.imageUrl);
    },
    [item.imageUrl],
  );

  return (
    <article ref={ref} tabIndex={-1} className="flex flex-col gap-3 rounded-card outline-offset-4 max-sm:gap-2.5">
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- dish photos come from arbitrary hosts
        <img
          ref={photoRef}
          src={item.imageUrl ?? undefined}
          alt={`Photo of ${item.name}`}
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(item.imageUrl)}
          className="aspect-[4/3] w-full rounded-card bg-surface-sunken object-cover max-sm:rounded-control"
        />
      ) : (
        <ImagePlaceholder
          className="aspect-[4/3] w-full max-sm:rounded-control max-sm:p-2.5"
          caption={item.name}
          tone={TONES[index % TONES.length]}
        />
      )}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
        <h2 className="font-sans text-[16px] leading-[1.35] font-semibold tracking-normal text-ink [word-spacing:normal] max-sm:text-[14.5px]">
          {item.name}
        </h2>
        <span className="text-[14.5px] font-semibold whitespace-nowrap text-ink tabular-nums">
          {formatCurrency(item.priceMinor)}
        </span>
      </div>
      {isMain ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {goal && <PlanTag plan={goal.plan} label={goal.label} className="leading-[1.55]" />}
          {cuisine && <span className="text-[13px] text-ink-muted">{cuisine.label}</span>}
        </div>
      ) : (
        item.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {item.tags.map((tag) => (
              <TagPill key={tag} tag={tag} />
            ))}
          </div>
        )
      )}
    </article>
  );
});
