"use client";

import { Icon } from "@/components/ui/Icon";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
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
            <span className="flex gap-0.5 text-plan-everyday" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <Icon key={n} name="star" size={16} className={n > current.rating ? "text-line-strong" : ""} />
              ))}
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
              className="flex press h-11 w-11 items-center justify-center rounded-full border border-line-strong text-ink hover:border-brand"
            >
              <Icon name="arrow-left" size={16} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next testimonial"
              className="flex press h-11 w-11 items-center justify-center rounded-full border border-line-strong text-ink hover:border-brand"
            >
              <Icon name="arrow-right" size={16} />
            </button>
            <div className="flex items-center gap-1.5">
              {testimonials.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  aria-label={`Show testimonial ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={cx(
                    "h-2.5 w-2.5 rounded-full",
                    i === index ? "bg-brand" : "bg-line-strong",
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Label>Trusted by teams at</Label>
          <div className="grid grid-cols-2 gap-3">
            {TRUSTED_BY.map((name) => (
              <div
                key={name}
                className="rounded-field bg-surface-sunken px-4 py-3.5 text-center text-[13.5px] font-bold text-ink-muted"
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
