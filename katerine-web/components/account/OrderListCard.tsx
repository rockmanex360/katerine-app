import Link from "next/link";
import { StatusChip } from "@/components/ui/StatusChip";
import { formatCurrency } from "@/lib/format";
import { ORDER_STATUS_LABELS, nextDeliveryLine, packsPerDay } from "@/lib/orderSummary";
import type { Order } from "@/lib/types";

export function OrderListCard({ order }: { order: Order }) {
  return (
    <Link
      href={`/account/orders/${order.id}`}
      className="block rounded-xl bg-white px-[26px] py-[22px] shadow-card transition-shadow hover:shadow-hover"
    >
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row">
        <div className="flex min-w-0 flex-col gap-[5px]">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[13px] font-semibold break-all text-neutral-text">
              {order.id}
            </span>
            <StatusChip label={ORDER_STATUS_LABELS[order.status]} />
          </div>
          <p className="text-[15.5px] font-bold text-ink">
            {order.preset?.label ?? (order.mode === "BULK" ? "Bulk order" : "Custom order")} ·{" "}
            {packsPerDay(order)} packs/day
          </p>
          <p className="text-[13px] text-ink-muted">{nextDeliveryLine(order)}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <p className="text-base font-extrabold text-ink">{formatCurrency(order.totalMinor)}</p>
          {order.status === "COMPLETED" && (
            <span className="rounded-pill bg-green-soft px-3.5 py-1.5 text-xs font-bold text-green-deep">
              Reorder
            </span>
          )}
          <span className="text-[12.5px] font-semibold text-green-link">View details →</span>
        </div>
      </div>
    </Link>
  );
}
