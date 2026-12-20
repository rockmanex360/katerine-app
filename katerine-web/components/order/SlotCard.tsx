"use client";

import { useOrderStore } from "@/store/orderStore";
import type { OrderSlot } from "@/store/orderStore";
import { Card } from "@/components/ui/Card";
import { DateChip } from "@/components/ui/DateChip";
import { PersonRow } from "./PersonRow";
import { formatCurrency } from "@/lib/format";
import type { Addon, MenuItem } from "@/lib/types";

interface SlotCardProps {
  slot: OrderSlot;
  slotIndex: number;
  mains: MenuItem[];
  addons: Addon[];
}

export function SlotCard({ slot, slotIndex, mains, addons }: SlotCardProps) {
  const addPerson = useOrderStore((s) => s.addPerson);
  const toggleSkip = useOrderStore((s) => s.toggleSkip);

  const dayTotal = slot.selections.reduce((sum, sel) => {
    const menuPrice = mains.find((m) => m.id === sel.menuItemId)?.priceMinor ?? 0;
    const addonsTotal = sel.addonIds.reduce(
      (s, id) => s + (addons.find((a) => a.id === id)?.priceMinor ?? 0),
      0,
    );
    return sum + (menuPrice + addonsTotal) * sel.quantity;
  }, 0);

  return (
    <Card className="flex flex-col gap-4 px-5 py-[18px] sm:flex-row sm:gap-[18px]">
      <div className="flex items-center justify-between gap-3 sm:contents">
        <DateChip date={slot.deliveryDate} />
        <div className="flex items-center gap-3 sm:hidden">
          <div className="text-right">
            <p className="tabular-nums text-[15.5px] font-extrabold text-ink">{formatCurrency(dayTotal)}</p>
            <p className="text-[11.5px] text-ink-muted">
              {slot.selections.length} meal{slot.selections.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5">
        {slot.selections.map((sel) => (
          <PersonRow
            key={sel.id}
            slotIndex={slotIndex}
            selection={sel}
            mains={mains}
            addons={addons}
            canRemove={slot.selections.length > 1}
          />
        ))}
        <button
          type="button"
          onClick={() => addPerson(slotIndex, mains)}
          className="w-fit rounded-field border-[1.5px] border-dashed border-line-strong px-3 py-2 text-[12.5px] font-bold text-brand hover:border-brand hover:bg-brand-tint"
        >
          + Add person
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 sm:w-[112px] sm:shrink-0 sm:flex-col sm:items-end sm:justify-between sm:text-right">
        <div className="hidden sm:block">
          <p className="tabular-nums text-[15.5px] font-extrabold text-ink">{formatCurrency(dayTotal)}</p>
          <p className="text-[11.5px] text-ink-muted">
            {slot.selections.length} meal{slot.selections.length === 1 ? "" : "s"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => toggleSkip(slotIndex)}
          className="w-full rounded-pill border border-line-strong px-3 py-1.5 text-[11.5px] font-semibold text-ink hover:border-danger hover:text-danger sm:w-auto"
        >
          Skip this day
        </button>
      </div>
    </Card>
  );
}
