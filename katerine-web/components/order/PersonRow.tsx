"use client";

import { Icon } from "@/components/ui/Icon";
import { useOrderStore } from "@/store/orderStore";
import type { OrderPersonSelection } from "@/store/orderStore";
import { AddonPill } from "@/components/ui/AddonPill";
import { formatCurrency } from "@/lib/format";
import type { Addon, MenuItem } from "@/lib/types";

interface PersonRowProps {
  slotIndex: number;
  selection: OrderPersonSelection;
  mains: MenuItem[];
  addons: Addon[];
  canRemove: boolean;
}

export function PersonRow({ slotIndex, selection, mains, addons, canRemove }: PersonRowProps) {
  const updatePersonLabel = useOrderStore((s) => s.updatePersonLabel);
  const updatePersonMeal = useOrderStore((s) => s.updatePersonMeal);
  const randomizeMeal = useOrderStore((s) => s.randomizeMeal);
  const toggleAddon = useOrderStore((s) => s.toggleAddon);
  const removePerson = useOrderStore((s) => s.removePerson);

  const menuPrice = mains.find((m) => m.id === selection.menuItemId)?.priceMinor ?? 0;
  const addonsTotal = selection.addonIds.reduce(
    (sum, id) => sum + (addons.find((a) => a.id === id)?.priceMinor ?? 0),
    0,
  );

  return (
    <div className="flex flex-col gap-2 rounded-control bg-surface-sunken px-3 py-2.5">
      <div className="flex items-center gap-2">
        <input
          value={selection.personLabel}
          onChange={(e) => updatePersonLabel(slotIndex, selection.id, e.target.value)}
          className="w-20 shrink-0 rounded-segment border border-line bg-surface px-1.5 py-1.5 text-[12.5px] font-bold text-ink"
        />
        <div className="relative flex-1">
          <select
            value={selection.menuItemId}
            onChange={(e) => updatePersonMeal(slotIndex, selection.id, e.target.value)}
            className="w-full appearance-none rounded-segment border border-line bg-surface py-1.5 pr-7 pl-2 text-[12.5px] font-semibold text-ink"
          >
            {mains.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {formatCurrency(m.priceMinor)}
              </option>
            ))}
          </select>
          <Icon name="chevron" size={14} className="pointer-events-none absolute top-1/2 right-2 h-2.5 w-2.5 -translate-y-1/2 text-ink-muted" />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => randomizeMeal(slotIndex, selection.id, mains)}
          className="text-[11.5px] font-bold text-brand hover:text-brand-hover"
        >
          Random
        </button>
        <span className="ml-auto text-[13px] font-extrabold tabular-nums text-ink">
          {formatCurrency(menuPrice + addonsTotal)}
        </span>
        {canRemove && (
          <button
            type="button"
            onClick={() => removePerson(slotIndex, selection.id)}
            aria-label={`Remove ${selection.personLabel}`}
            className="flex h-8 w-8 items-center justify-center text-ink-muted hover:text-danger"
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {addons.map((addon) => (
          <AddonPill
            key={addon.id}
            checked={selection.addonIds.includes(addon.id)}
            label={addon.name}
            priceMinor={addon.priceMinor}
            onChange={() => toggleAddon(slotIndex, selection.id, addon.id)}
          />
        ))}
      </div>
    </div>
  );
}
