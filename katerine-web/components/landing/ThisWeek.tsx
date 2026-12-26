import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { Photo } from "@/components/ui/Photo";
import { dateChipParts, formatCurrency } from "@/lib/format";
import type { WeeklyDinner } from "@/lib/landing";
import { cuisineLabel } from "./data";

const TONES = ["linen", "mist", "sand", "fog", "oat"] as const;

export function ThisWeek({ dinners }: { dinners: WeeklyDinner[] }) {
  return (
    <section
      id="menu"
      aria-labelledby="menu-h"
      className="mx-auto flex max-w-[1288px] scroll-mt-20 flex-col gap-10 px-6 py-16 md:pt-[104px] md:pb-24"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h2 id="menu-h" className="text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.08] font-extrabold tracking-[-0.03em]">
          This week, at a glance.
        </h2>
        <Link href="/menu" className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-brand hover:text-brand-hover">
          Full menu <Icon name="chevron-right" size={16} strokeWidth={2.2} />
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-[repeat(auto-fit,minmax(min(210px,100%),1fr))] sm:gap-[18px]">
        {dinners.map(({ date, pick }, i) => {
          const chip = dateChipParts(date);
          return (
            <li key={date} className="flex flex-col gap-3.5">
              {/* The food sits left of centre, so the narrow crop leans left. It also needs a wide source. */}
              <Photo
                src={pick.imageUrl}
                srcSet={pick.imageSrcSet}
                sizes="(max-width: 767px) 85vw, (max-width: 1279px) 50vw, 430px"
                alt={pick.name}
                imgClassName="object-[25%_50%] scale-[1.15]"
                className="aspect-[4/5] w-full rounded-[22px]"
                fallback={
                  <ImagePlaceholder
                    tone={TONES[i % TONES.length]}
                    caption={pick.name}
                    className="aspect-[4/5] w-full !rounded-[22px] !p-3.5"
                  />
                }
              />
              <article className="flex flex-col gap-1">
                <span className="text-[12.5px] font-semibold tracking-[0.02em] text-ink-muted">
                  {chip.dow} {chip.day}
                </span>
                <h3 className="text-lg leading-[1.3] font-bold">{pick.name}</h3>
                <span className="text-sm text-ink-subtle">
                  {cuisineLabel(pick.cuisine) && `${cuisineLabel(pick.cuisine)} · `}
                  <span className="whitespace-nowrap">{formatCurrency(pick.priceMinor)}</span>
                </span>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
