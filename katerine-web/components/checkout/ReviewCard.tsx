import { Card } from "@/components/ui/Card";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { formatCurrency, formatMonoDate } from "@/lib/format";
import type { Address, Addon, MenuItem, Order } from "@/lib/types";

interface ReviewCardProps {
  order: Order;
  address: Address | null;
  menuById: Map<string, MenuItem>;
  addonById: Map<string, Addon>;
}

export function ReviewCard({ order, address, menuById, addonById }: ReviewCardProps) {
  const activeSlots = order.slots.filter((s) => !s.isSkipped);

  return (
    <Card className="flex flex-col px-7 py-[26px]">
      <div className="flex items-baseline justify-between pb-3">
        <span className="text-[16.5px] font-extrabold text-ink">{order.preset?.label ?? "Order"}</span>
        <span className="text-[12.5px] text-ink-muted">
          {order.mode === "BULK"
            ? "1 delivery date"
            : `${activeSlots.length} of ${order.slots.length} days active`}
        </span>
      </div>

      {activeSlots.map((slot) => {
        const mealCount = slot.mealSelections.reduce((sum, m) => sum + m.quantity, 0);
        const lineTotal = slot.mealSelections.reduce((sum, m) => {
          const addonsTotal = m.addons.reduce((a, sa) => a + sa.priceMinor, 0);
          return sum + (m.menuItemPriceMinor + addonsTotal) * m.quantity;
        }, 0);

        return (
          <div key={slot.id} className="border-t border-ink-06 py-[11px]">
            <div className="flex items-center gap-3">
              <span className="w-[86px] shrink-0 font-mono text-xs text-ink-muted">
                {formatMonoDate(slot.deliveryDate)}
              </span>
              <span className="flex-1 text-[13.5px] font-bold text-ink">
                {mealCount} meal{mealCount === 1 ? "" : "s"}
              </span>
              <span className="text-[13.5px] font-bold text-ink">{formatCurrency(lineTotal)}</span>
            </div>
            <div className="mt-1.5 flex flex-col gap-0.5 pl-[98px]">
              {slot.mealSelections.map((m) => {
                const menuName = menuById.get(m.menuItemId)?.name ?? "Meal";
                const addonNames = m.addons
                  .map((a) => addonById.get(a.addonId)?.name)
                  .filter((name): name is string => Boolean(name));
                const addonSuffix = addonNames.length > 0 ? ` + ${addonNames.join(", ")}` : "";
                return (
                  <p key={m.id} className="text-[12.5px] text-ink-soft">
                    {m.personLabel
                      ? `${m.personLabel} — ${menuName}${addonSuffix}`
                      : `${m.quantity} × ${menuName}${addonSuffix}`}
                  </p>
                );
              })}
            </div>
          </div>
        );
      })}

      <div className="mt-3 flex flex-col gap-1 rounded-md bg-cream-panel px-4 py-3.5">
        <Eyebrow>
          Deliver To · {order.deliveryStart}–{order.deliveryEnd}
        </Eyebrow>
        <p className="text-[13.5px] font-semibold text-ink">
          {address ? `${address.label} — ${address.line1}` : "—"}
        </p>
      </div>
    </Card>
  );
}
