"use client";

import { useOrderStore } from "@/store/orderStore";
import { DateChip } from "@/components/ui/DateChip";

export function SkippedSlotCard({
  slotIndex,
  deliveryDate,
}: {
  slotIndex: number;
  deliveryDate: string;
}) {
  const toggleSkip = useOrderStore((s) => s.toggleSkip);

  return (
    <div className="flex items-center gap-[18px] rounded-card border border-line bg-surface-sunken px-5 py-[18px] opacity-80">
      <DateChip date={deliveryDate} skipped />
      <p className="flex-1 text-sm font-semibold text-ink-muted">Skipped — no delivery this day</p>
      <button
        type="button"
        onClick={() => toggleSkip(slotIndex)}
        className="rounded-pill border border-brand px-3 py-1.5 text-[11.5px] font-semibold text-brand hover:bg-brand-tint"
      >
        Restore day
      </button>
    </div>
  );
}
