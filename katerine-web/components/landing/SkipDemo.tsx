"use client";

import { useState } from "react";
import { cx } from "@/lib/cx";

export interface DemoDay {
  date: string;
  dow: string;
  day: number;
  dish: string;
}

export function SkipDemo({ days }: { days: DemoDay[] }) {
  const [skipped, setSkipped] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState("");

  function toggle(d: DemoDay) {
    const off = !skipped[d.date];
    setSkipped((s) => ({ ...s, [d.date]: off }));
    setMessage(
      off
        ? `${d.dow} ${d.day} skipped. It moved to the end of your plan.`
        : `${d.dow} ${d.day} is back in your plan.`,
    );
  }

  return (
    <div className="flex flex-col gap-3.5 rounded-[38px] bg-canvas px-[18px] pt-7 pb-[22px]">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-bold">Your week</h3>
        <span className="rounded-pill bg-brand-tint px-2.5 py-1 text-xs font-semibold text-brand">10-day plan</span>
      </div>
      <ul className="flex flex-col gap-3.5">
        {days.map((d) => {
          const off = !!skipped[d.date];
          const label = `${d.dow} ${d.day}`;
          return (
            <li
              key={d.date}
              className="flex items-center gap-2.5 rounded-[16px] border border-line bg-surface py-2.5 pr-2.5 pl-3"
            >
              <span className="flex w-10 flex-none flex-col items-center leading-[1.1]">
                <span className="text-[10.5px] font-bold text-ink-muted">{d.dow}</span>
                <span className="font-display text-lg font-extrabold">{d.day}</span>
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span
                  className={cx(
                    "truncate text-[13px] leading-[1.3] font-semibold transition-[color,opacity] duration-150",
                    off ? "text-ink-muted line-through opacity-80" : "text-ink",
                  )}
                >
                  {d.dish}
                </span>
                <span
                  className={cx(
                    "truncate text-[11px] transition-colors duration-150",
                    off ? "text-cta-hover" : "text-ink-muted",
                  )}
                >
                  {off ? "Skipped · moved to the end of your plan" : "Delivered by 17:30"}
                </span>
              </span>
              <button
                type="button"
                onClick={() => toggle(d)}
                aria-label={off ? `Undo skip for ${label}` : `Skip ${label}`}
                className="press min-h-11 min-w-11 rounded-[10px] border border-line bg-surface px-2.5 text-xs font-semibold text-ink hover:bg-surface-hover"
              >
                {off ? "Undo" : "Skip"}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-0.5 text-center text-[11.5px] text-ink-muted">Try it: tap Skip.</p>
      <p role="status" className="sr-only">
        {message}
      </p>
    </div>
  );
}
