"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { TextInput } from "@/components/ui/TextInput";
import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/format";
import type { Order } from "@/lib/types";

const COUPON_CODE = "KATERINE10";
const COUPON_DISCOUNT_PERCENT = 10;

interface TotalsCardProps {
  order: Order;
  onPay: () => void;
  paying: boolean;
  payError: string | null;
}

export function TotalsCard({ order, onPay, paying, payError }: TotalsCardProps) {
  const [coupon, setCoupon] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  function applyCoupon() {
    if (coupon.trim().toUpperCase() === COUPON_CODE) {
      setAppliedCoupon(COUPON_CODE);
      setCouponError(null);
    } else {
      setAppliedCoupon(null);
      setCouponError("Code not recognized. Try KATERINE10.");
    }
  }

  const couponDiscountMinor = appliedCoupon
    ? Math.floor((order.totalMinor * COUPON_DISCOUNT_PERCENT) / 100)
    : 0;
  const toPayMinor = order.totalMinor - couponDiscountMinor;

  return (
    <Card className="flex flex-col gap-4 px-[26px] py-[26px] lg:sticky lg:top-[90px]">
      <h2 className="text-[17px] font-extrabold text-ink">Total</h2>

      <div className="flex flex-col gap-2 text-[13.5px]">
        <div className="flex justify-between">
          <span className="text-ink-soft">Subtotal</span>
          <span className="tabular-nums font-semibold text-ink">{formatCurrency(order.subtotalMinor)}</span>
        </div>
        <div className="flex justify-between">
          <span className="font-semibold text-brand">
            Discount ({order.preset?.discountPercent ?? 0}%)
          </span>
          <span className="tabular-nums font-semibold text-brand">−{formatCurrency(order.discountMinor)}</span>
        </div>
        {appliedCoupon && (
          <div className="flex justify-between">
            <span className="font-semibold text-brand">Coupon {appliedCoupon}</span>
            <span className="tabular-nums font-semibold text-brand">−{formatCurrency(couponDiscountMinor)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-ink-soft">Delivery</span>
          <span className="font-semibold text-ink">Free</span>
        </div>
      </div>

      <div className="flex items-baseline justify-between border-t border-line pt-3.5">
        <span className="text-[15px] font-extrabold text-ink">To pay</span>
        <span className="tabular-nums text-[21px] font-extrabold text-ink">{formatCurrency(toPayMinor)}</span>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex gap-2">
          <TextInput
            value={coupon}
            onChange={(e) => setCoupon(e.target.value)}
            placeholder="Coupon code"
            className="flex-1"
          />
          <Button type="button" variant="secondary" size="md" onClick={applyCoupon}>
            Apply
          </Button>
        </div>
        {couponError && <p className="text-[11.5px] font-semibold text-danger">{couponError}</p>}
      </div>

      <div className="flex flex-col gap-1 rounded-control bg-surface-sunken px-4 py-3.5">
        <Label>Payment</Label>
        <p className="text-[13.5px] font-semibold text-ink">Bank transfer · BCA Virtual Account</p>
      </div>

      {payError && <p className="text-[12.5px] font-semibold text-danger">{payError}</p>}

      <Button type="button" variant="primary" size="form" onClick={onPay} disabled={paying}>
        {paying ? "Processing…" : `Pay ${formatCurrency(toPayMinor)}`}
      </Button>
      <p className="text-center text-[11px] text-ink-muted">
        Payment is a demo stub — no real charge. Final totals are server-computed.
      </p>
    </Card>
  );
}
