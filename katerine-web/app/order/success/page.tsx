"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getOrder } from "@/lib/api/orders";
import { useApi } from "@/lib/useApi";
import { formatDayMonth } from "@/lib/format";
import { useOrderStore } from "@/store/orderStore";
import { Container } from "@/components/layout/Container";
import { LinkButton } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Panel } from "@/components/ui/Card";

function SuccessContent() {
  const router = useRouter();
  const orderId = useSearchParams().get("orderId");
  const { data: order } = useApi(() => (orderId ? getOrder(orderId) : Promise.reject(new Error("Missing order"))), [orderId]);

  // The draft is cleared here, not on Pay, so the step guard can't bounce the user mid-navigation.
  useEffect(() => {
    if (order) useOrderStore.getState().reset();
  }, [order]);

  useEffect(() => {
    const t = setTimeout(() => router.push("/account/orders"), 4000);
    return () => clearTimeout(t);
  }, [router]);

  const first = order?.slots.filter((s) => !s.isSkipped).sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate))[0];

  return (
    <Container className="py-9">
      <Panel className="mx-auto flex w-full max-w-[480px] flex-col items-center gap-3.5 p-8 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white">
          <Icon name="check" size={26} strokeWidth={2.5} />
        </span>
        <h1 className="text-2xl leading-[1.26] text-ink">Payment received</h1>
        {order && first && (
          <p className="text-sm text-ink-muted">
            First {order.mealPeriod === "LUNCH" ? "lunch" : "dinner"}: {formatDayMonth(first.deliveryDate)},{" "}
            {order.deliveryStart}–{order.deliveryEnd}
          </p>
        )}
        <p className="text-[13px] text-ink-muted">Taking you to My orders…</p>
        <LinkButton href="/account/orders" className="w-full">
          Go to My orders
        </LinkButton>
      </Panel>
    </Container>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={null}>
      <SuccessContent />
    </Suspense>
  );
}
