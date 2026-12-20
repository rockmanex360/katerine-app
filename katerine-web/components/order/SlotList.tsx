import type { OrderSlot } from "@/store/orderStore";
import { SlotCard } from "./SlotCard";
import { SkippedSlotCard } from "./SkippedSlotCard";
import { WeekendSeparator } from "./WeekendSeparator";
import { datesBetween } from "@/lib/format";
import type { Addon, MenuItem } from "@/lib/types";

export function SlotList({
  slots,
  mains,
  addons,
}: {
  slots: OrderSlot[];
  mains: MenuItem[];
  addons: Addon[];
}) {
  return (
    <div className="flex flex-col gap-3">
      {slots.map((slot, i) => {
        const prev = slots[i - 1];
        const gap = prev ? datesBetween(prev.deliveryDate, slot.deliveryDate) : [];
        return (
          <div key={slot.deliveryDate} className="flex flex-col gap-3">
            {gap.length > 0 && <WeekendSeparator dates={gap} />}
            {slot.isSkipped ? (
              <SkippedSlotCard slotIndex={i} deliveryDate={slot.deliveryDate} />
            ) : (
              <SlotCard slot={slot} slotIndex={i} mains={mains} addons={addons} />
            )}
          </div>
        );
      })}
    </div>
  );
}
