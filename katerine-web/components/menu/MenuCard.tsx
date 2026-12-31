"use client";

import { forwardRef } from "react";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { Photo } from "@/components/ui/Photo";
import { PlanTag } from "@/components/ui/PlanTag";
import { TagPill } from "@/components/ui/TagPill";
import { formatCurrency } from "@/lib/format";
import { CUISINES, GOALS } from "@/lib/menuFilters";
import type { MenuItem } from "@/lib/types";

const PILL =
  "rounded-control px-2 py-1 text-[12px] leading-none font-semibold text-ink tabular-nums ring-1 ring-white/50 backdrop-blur-sm";

const TONES = ["clay", "mist", "sand", "fog", "oat", "linen"] as const;

interface MenuCardProps {
  item: MenuItem;
  /** Position in the full list of this category, so a dish keeps its colour while filtering. */
  index: number;
}

export const MenuCard = forwardRef<HTMLElement, MenuCardProps>(function MenuCard({ item, index }, ref) {
  const goal = GOALS.find((g) => g.value === item.planGoal);
  const cuisine = CUISINES.find((c) => c.value === item.cuisine);
  const isMain = item.category === "MAIN";

  return (
    <article ref={ref} tabIndex={-1} className="flex flex-col gap-3 rounded-card outline-offset-4 max-sm:gap-2.5">
      <div className="relative">
      <Photo
        src={item.imageUrl}
        srcSet={item.imageSrcSet}
        sizes="(max-width: 859px) 55vw, (max-width: 1139px) 38vw, 330px"
        alt={item.name}
        imgClassName="scale-[1.15]"
        className="aspect-[4/3] w-full rounded-card max-sm:rounded-control"
        fallback={
          <ImagePlaceholder
            className="aspect-[4/3] w-full max-sm:rounded-control max-sm:p-2.5"
            caption={item.name}
            tone={TONES[index % TONES.length]}
          />
        }
      />
      {item.caloriesKcal > 0 && (
        <>
          <div className="pointer-events-none absolute top-2.5 left-2.5 flex w-fit flex-col items-start gap-1" aria-hidden="true">
            <span className={`${PILL} bg-white/85`}>{item.caloriesKcal} kcal</span>
            {item.proteinG > 0 && <span className={`${PILL} bg-white/70`}>{item.proteinG} g protein</span>}
            {item.carbsG > 0 && <span className={`${PILL} bg-white/70`}>{item.carbsG} g carbs</span>}
          </div>
          <span className="sr-only">
            {[`${item.caloriesKcal} kcal`, item.proteinG > 0 && `${item.proteinG} g protein`, item.carbsG > 0 && `${item.carbsG} g carbs`]
              .filter(Boolean)
              .join(", ")}
          </span>
        </>
      )}
      </div>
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
