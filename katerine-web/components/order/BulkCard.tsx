"use client";

import { useOrderStore, MIN_BULK_QUANTITY } from "@/store/orderStore";
import { Card } from "@/components/ui/Card";
import { DateChip } from "@/components/ui/DateChip";
import { formatCurrency } from "@/lib/format";
import type { MenuItem } from "@/lib/types";

export function BulkCard({ mains }: { mains: MenuItem[] }) {
  const slots = useOrderStore((s) => s.slots);
  const updatePersonMeal = useOrderStore((s) => s.updatePersonMeal);
  const setBulkQuantity = useOrderStore((s) => s.setBulkQuantity);

  const slot = slots[0];
  const selection = slot?.selections[0];
  if (!slot || !selection) return null;

  const belowMin = selection.quantity < MIN_BULK_QUANTITY;

  return (
    <Card className="flex flex-col gap-5 px-6 py-6">
      <div className="flex items-center gap-4">
        <DateChip date={slot.deliveryDate} />
        <div>
          <p className="text-base font-extrabold text-ink">Single event delivery</p>
          <p className="text-[12.5px] text-ink-muted">One date, one menu, minimum {MIN_BULK_QUANTITY} packs</p>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[13px] font-semibold text-ink">Meal</label>
        <div className="relative max-w-[340px]">
          <select
            value={selection.menuItemId}
            onChange={(e) => updatePersonMeal(0, selection.id, e.target.value)}
            className="w-full appearance-none rounded-sm border border-ink-10 bg-cream-panel py-2.5 pr-9 pl-3 text-[13.5px] font-semibold text-ink"
          >
            {mains.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {formatCurrency(m.priceMinor)}
              </option>
            ))}
          </select>
          <svg
            className="pointer-events-none absolute top-1/2 right-3 h-3 w-3 -translate-y-1/2"
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M2.5 4.5L6 8l3.5-3.5"
              stroke="#6B665D"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[13px] font-semibold text-ink">Packs</label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setBulkQuantity(Math.max(0, selection.quantity - 1))}
            aria-label="Decrease packs"
            className="flex h-[34px] w-[34px] items-center justify-center rounded-sm border border-ink-14 text-lg font-bold text-ink hover:border-sage"
          >
            −
          </button>
          <span className="w-10 text-center text-[17px] font-extrabold text-ink">{selection.quantity}</span>
          <button
            type="button"
            onClick={() => setBulkQuantity(selection.quantity + 1)}
            aria-label="Increase packs"
            className="flex h-[34px] w-[34px] items-center justify-center rounded-sm border border-ink-14 text-lg font-bold text-ink hover:border-sage"
          >
            +
          </button>
          <span className="text-[12.5px] text-ink-muted">min {MIN_BULK_QUANTITY} packs</span>
        </div>
      </div>

      {belowMin && (
        <p className="rounded-sm bg-red-soft px-3.5 py-2.5 text-[12.5px] font-semibold text-red-text">
          Bulk events require at least {MIN_BULK_QUANTITY} packs — add {MIN_BULK_QUANTITY - selection.quantity} more
          to continue.
        </p>
      )}
    </Card>
  );
}
