"use client";

import { useState } from "react";
import { cx } from "@/lib/cx";
import { STRIP_DISHES } from "./data";

const TONES = [
  "border border-line bg-surface",
  "bg-plan-protein-tint text-plan-protein-text",
  "border border-line bg-surface",
  "bg-plan-slimming-tint text-plan-slimming-text",
  "border border-line bg-surface",
  "bg-plan-everyday-tint text-plan-everyday-text",
  "border border-line bg-surface",
  "bg-plan-prenatal-tint text-plan-prenatal-text",
  "border border-line bg-surface",
  "bg-plan-office-tint text-plan-office-text",
  "border border-line bg-surface",
  "bg-plan-protein-tint text-plan-protein-text",
];

function Chips() {
  return (
    <ul className="flex gap-3 text-[15px] font-semibold motion-reduce:flex-wrap">
      {STRIP_DISHES.map((name, i) => (
        <li key={name} className={cx("rounded-pill px-[18px] py-2.5 whitespace-nowrap", TONES[i % TONES.length])}>
          {name}
        </li>
      ))}
    </ul>
  );
}

export function DishStrip() {
  const [paused, setPaused] = useState(false);

  return (
    <section
      aria-labelledby="variety-h"
      className="flex flex-col gap-9 border-y border-line pt-12 pb-12 md:pt-16 md:pb-14"
    >
      <div className="mx-auto flex w-full max-w-[1240px] flex-wrap items-end justify-between gap-x-16 gap-y-5 px-6">
        <h2
          id="variety-h"
          className="max-w-[10.6em] text-[clamp(1.75rem,3.4vw,2.875rem)] leading-[1.1] font-extrabold tracking-[-0.03em] text-balance"
        >
          Bored of the same few dishes every week?
        </h2>
        <div className="flex items-center gap-4">
          <p className="text-[17px] text-ink-subtle">40 dishes, four cuisines.</p>
          <button
            type="button"
            aria-pressed={paused}
            onClick={() => setPaused((v) => !v)}
            className="press min-h-11 rounded-pill border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:border-line-hover motion-reduce:hidden"
          >
            {paused ? "Play" : "Pause"}
            <span className="sr-only"> the scrolling dish list</span>
          </button>
        </div>
      </div>
      <div
        className="group overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_6%,black_94%,transparent)] motion-reduce:[mask-image:none]"
        data-paused={paused}
      >
        <div
          className={cx(
            "flex w-max gap-3 animate-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]",
            "motion-reduce:w-auto motion-reduce:animate-none motion-reduce:flex-wrap motion-reduce:px-6",
          )}
          style={paused ? { animationPlayState: "paused" } : undefined}
        >
          <Chips />
          <div aria-hidden="true" className="motion-reduce:hidden">
            <Chips />
          </div>
        </div>
      </div>
    </section>
  );
}
