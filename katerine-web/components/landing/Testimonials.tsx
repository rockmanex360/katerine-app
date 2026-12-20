"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Avatar } from "@/components/ui/Avatar";
import { cx } from "@/lib/cx";
import type { Testimonial } from "@/lib/types";

const TRUSTED_BY = ["Havona Studio", "Arka Logistics", "Bumi Kreatif", "Sarana Tech"];

export function Testimonials({ testimonials }: { testimonials: Testimonial[] }) {
  const [index, setIndex] = useState(0);
  if (testimonials.length === 0) return null;
  const current = testimonials[index];

  function go(delta: number) {
    setIndex((i) => (i + delta + testimonials.length) % testimonials.length);
  }

  return (
    <section className="px-8 py-6">
      <Card className="grid grid-cols-1 gap-10 px-8 py-10 lg:grid-cols-[1fr_420px] lg:gap-14 lg:px-14 lg:py-[52px]">
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="text-[17px] tracking-[2px] text-star" aria-hidden="true">
              {"★".repeat(current.rating)}
              <span className="text-ink-14">{"★".repeat(5 - current.rating)}</span>
            </span>
            <span className="text-[13px] text-ink-muted">{current.rating.toFixed(1)} / 5</span>
          </div>

          <p className="text-xl leading-[1.55] font-medium text-ink">“{current.text}”</p>

          <div className="flex items-center gap-3">
            <Avatar name={current.authorName} size={42} />
            <div>
              <p className="text-sm font-bold text-ink">{current.authorName}</p>
              <p className="text-[12.5px] text-ink-muted">{current.authorRole}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous testimonial"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-14 text-ink hover:border-sage"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next testimonial"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-14 text-ink hover:border-sage"
            >
              →
            </button>
            <div className="flex items-center gap-1.5">
              {testimonials.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  aria-label={`Show testimonial ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={cx(
                    "h-2 w-2 rounded-full",
                    i === index ? "bg-sage-deep" : "bg-ink-16",
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Eyebrow>Trusted By Teams At</Eyebrow>
          <div className="grid grid-cols-2 gap-3">
            {TRUSTED_BY.map((name) => (
              <div
                key={name}
                className="rounded-sm bg-cream-panel px-4 py-3.5 text-center text-[13.5px] font-bold text-neutral-text"
              >
                {name}
              </div>
            ))}
          </div>
        </div>
      </Card>
    </section>
  );
}
