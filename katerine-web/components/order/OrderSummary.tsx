"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useOrderStore, MIN_BULK_QUANTITY } from "@/store/orderStore";
import { useAuthStore } from "@/store/authStore";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { estimateTotal } from "@/lib/pricing";
import { formatCurrency } from "@/lib/format";
import type { Address, Addon, MenuItem, OrderMode } from "@/lib/types";

const DELIVERY_WINDOWS = [
  { start: "11:00", end: "11:45" },
  { start: "12:00", end: "12:45" },
];

interface OrderSummaryProps {
  presetLabel: string;
  discountPercent: number;
  mode: OrderMode;
  mains: MenuItem[];
  addons: Addon[];
  addresses: Address[];
}

export function OrderSummary({
  presetLabel,
  discountPercent,
  mode,
  mains,
  addons,
  addresses,
}: OrderSummaryProps) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const slots = useOrderStore((s) => s.slots);
  const deliveryAddressId = useOrderStore((s) => s.deliveryAddressId);
  const deliveryWindow = useOrderStore((s) => s.deliveryWindow);
  const setDeliveryAddressId = useOrderStore((s) => s.setDeliveryAddressId);
  const setDeliveryWindow = useOrderStore((s) => s.setDeliveryWindow);

  useEffect(() => {
    if (!deliveryWindow) setDeliveryWindow(DELIVERY_WINDOWS[0]);
  }, [deliveryWindow, setDeliveryWindow]);

  useEffect(() => {
    if (deliveryAddressId || addresses.length === 0) return;
    const fallback = addresses.find((a) => a.isDefault) ?? addresses[0];
    setDeliveryAddressId(fallback.id);
  }, [addresses, deliveryAddressId, setDeliveryAddressId]);

  const menuById = new Map(mains.map((m) => [m.id, m]));
  const addonById = new Map(addons.map((a) => [a.id, a]));
  const estimate = estimateTotal(slots, menuById, addonById, discountPercent);
  const totalDays = slots.length;

  const bulkQuantity = mode === "BULK" ? (slots[0]?.selections[0]?.quantity ?? 0) : 0;
  const bulkBelowMin = mode === "BULK" && bulkQuantity < MIN_BULK_QUANTITY;

  function handleReview() {
    if (!user) {
      router.push("/auth?next=/checkout&reason=checkout");
      return;
    }
    router.push("/checkout");
  }

  return (
    <Card className="flex flex-col gap-[18px] px-[26px] pt-[26px] pb-7 lg:sticky lg:top-[90px]">
      <h2 className="text-lg font-extrabold text-ink">Order summary</h2>

      <div className="flex items-center justify-between gap-3 rounded-md bg-cream-panel px-4 py-3">
        <div>
          <p className="text-[13.5px] font-bold text-ink">{presetLabel}</p>
          <p className="text-xs text-ink-muted">
            {mode === "BULK"
              ? `${bulkQuantity} packs · single date`
              : `${estimate.activeSlotCount} of ${totalDays} days · ${estimate.mealCount} meals`}
          </p>
        </div>
        <span className="rounded-pill bg-amber-badge-bg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-amber-badge-text">
          {discountPercent}% off
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-ink">Deliver to</label>
        {user ? (
          <div className="relative">
            <select
              value={deliveryAddressId ?? ""}
              onChange={(e) => setDeliveryAddressId(e.target.value)}
              className="w-full appearance-none rounded-sm border border-ink-10 bg-cream-panel py-2.5 pr-9 pl-3 text-[13.5px] font-semibold text-ink"
            >
              {addresses.length === 0 && <option value="">No saved addresses yet</option>}
              {addresses.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label} — {a.line1}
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
        ) : (
          <div className="rounded-sm border border-ink-10 bg-cream-panel px-3 py-2.5 text-[13.5px] font-semibold text-ink-faint">
            Sign in to choose an address
          </div>
        )}
        <p className="text-[11.5px] text-ink-muted">
          Manage saved addresses in{" "}
          <Link href="/account/orders" className="font-semibold text-green-link hover:text-green-link-hover">
            My Orders
          </Link>
          .
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-ink">Delivery window</label>
        <div className="relative">
          <select
            value={deliveryWindow ? `${deliveryWindow.start}-${deliveryWindow.end}` : ""}
            onChange={(e) => {
              const [start, end] = e.target.value.split("-");
              setDeliveryWindow({ start, end });
            }}
            className="w-full appearance-none rounded-sm border border-ink-10 bg-cream-panel py-2.5 pr-9 pl-3 text-[13.5px] font-semibold text-ink"
          >
            {DELIVERY_WINDOWS.map((w) => (
              <option key={w.start} value={`${w.start}-${w.end}`}>
                {w.start}–{w.end}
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

      <div className="flex flex-col gap-[9px] border-t border-ink-08 pt-4 text-[13.5px]">
        <div className="flex justify-between">
          <span className="text-ink-soft">
            Subtotal · {mode === "BULK" ? `${bulkQuantity} packs` : `${estimate.mealCount} meals over ${estimate.activeSlotCount} days`}
          </span>
          <span className="font-semibold text-ink">{formatCurrency(estimate.subtotalMinor)}</span>
        </div>
        <div className="flex justify-between">
          <span className="font-semibold text-green-text">Plan discount ({discountPercent}%)</span>
          <span className="font-semibold text-green-text">−{formatCurrency(estimate.discountMinor)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-soft">Delivery</span>
          <span className="font-semibold text-ink">Free</span>
        </div>
        <div className="flex items-baseline justify-between border-t border-ink-08 pt-3">
          <span className="text-[15px] font-extrabold text-ink">Estimated total</span>
          <span className="text-xl font-extrabold text-ink">{formatCurrency(estimate.totalMinor)}</span>
        </div>
        <p className="text-[11px] text-ink-faint">
          Estimate only — the final total is computed by the server at checkout.
        </p>
      </div>

      <Button
        variant="primary"
        size="form"
        disabled={bulkBelowMin}
        onClick={handleReview}
      >
        Review order →
      </Button>
      {bulkBelowMin && (
        <p className="-mt-2 text-center text-[11.5px] font-semibold text-red-text">
          Add {MIN_BULK_QUANTITY - bulkQuantity} more pack{MIN_BULK_QUANTITY - bulkQuantity === 1 ? "" : "s"} to
          continue.
        </p>
      )}
      <p className="-mt-1 text-center text-[11.5px] text-ink-faint">
        You can still edit or skip any day until 6 pm the evening before.
      </p>
    </Card>
  );
}
