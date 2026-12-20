"use client";

import { Icon } from "@/components/ui/Icon";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useApi } from "@/lib/useApi";
import { getOrder } from "@/lib/api/orders";
import { getMyAddresses } from "@/lib/api/addresses";
import { useAuthStore } from "@/store/authStore";
import { PageLoading, PageError } from "@/components/ui/PageState";
import { Container } from "@/components/layout/Container";
import { Card } from "@/components/ui/Card";
import { StatusChip } from "@/components/ui/StatusChip";
import { LinkButton } from "@/components/ui/Button";
import { formatMonoDate } from "@/lib/format";

function ConfirmationContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const user = useAuthStore((s) => s.user);

  const { data: order, loading, error } = useApi(
    () => (orderId ? getOrder(orderId) : Promise.reject(new Error("Missing order id"))),
    [orderId],
  );
  const { data: addresses } = useApi(() => (user ? getMyAddresses() : Promise.resolve([])), [user?.id]);

  if (loading) return <PageLoading />;
  if (error || !order) {
    return <PageError message="Couldn't load your confirmation. Check My Orders instead." />;
  }

  const activeSlots = order.slots.filter((s) => !s.isSkipped);
  const mealCount = activeSlots.reduce(
    (sum, s) => sum + s.mealSelections.reduce((a, m) => a + m.quantity, 0),
    0,
  );
  const address = (addresses ?? []).find((a) => a.id === order.deliveryAddressId);

  return (
    <Container size="confirmation" className="flex justify-center py-20">
      <Card className="flex w-full flex-col items-center gap-4 px-11 py-11 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-tint text-brand">
          <Icon name="check" size={30} />
        </div>
        <h1 className="text-ink">Order confirmed</h1>
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-sm font-semibold text-ink-muted">{order.id}</span>
          <StatusChip label="Confirmed" />
        </div>
        <p className="text-[14.5px] leading-relaxed text-ink-soft">
          Payment received. {mealCount} meal{mealCount === 1 ? "" : "s"} across {activeSlots.length}{" "}
          delivery date{activeSlots.length === 1 ? "" : "s"}. Deliveries {order.deliveryStart}–
          {order.deliveryEnd} to {address ? `${address.label} — ${address.line1}` : "your address"}.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {activeSlots.map((slot) => (
            <span
              key={slot.id}
              className="rounded-pill bg-surface-sunken px-3.5 py-1.5 font-mono text-[11.5px] font-semibold text-ink-muted"
            >
              {formatMonoDate(slot.deliveryDate)}
            </span>
          ))}
        </div>
        <div className="flex gap-3 pt-2">
          <LinkButton href="/account/orders" size="header">
            Go to My Orders
          </LinkButton>
          <LinkButton href="/menu" variant="secondary" size="header">
            Order again
          </LinkButton>
        </div>
      </Card>
    </Container>
  );
}

export default function ConfirmationPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ConfirmationContent />
    </Suspense>
  );
}
