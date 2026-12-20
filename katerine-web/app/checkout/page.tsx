"use client";

import { Icon } from "@/components/ui/Icon";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOrderStore } from "@/store/orderStore";
import { useAuthStore } from "@/store/authStore";
import { createOrder, payOrder } from "@/lib/api/orders";
import { getMyAddresses } from "@/lib/api/addresses";
import { getMenu } from "@/lib/api/menu";
import { getAddons } from "@/lib/api/addons";
import { ApiError } from "@/lib/api/client";
import { useApi } from "@/lib/useApi";
import { toCreateOrderRequest } from "@/lib/pricing";
import { PageLoading, PageError } from "@/components/ui/PageState";
import { Container } from "@/components/layout/Container";
import { LinkButton } from "@/components/ui/Button";
import { ReviewCard } from "@/components/checkout/ReviewCard";
import { TotalsCard } from "@/components/checkout/TotalsCard";
import type { Order } from "@/lib/types";

export default function CheckoutPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  const mode = useOrderStore((s) => s.mode);
  const presetId = useOrderStore((s) => s.presetId);
  const slots = useOrderStore((s) => s.slots);
  const deliveryAddressId = useOrderStore((s) => s.deliveryAddressId);
  const deliveryWindow = useOrderStore((s) => s.deliveryWindow);
  const resetOrderStore = useOrderStore((s) => s.reset);

  const [order, setOrder] = useState<Order | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const creating = useRef(false);

  const { data: addresses } = useApi(() => (user ? getMyAddresses() : Promise.resolve([])), [user?.id]);
  const { data: menu } = useApi(() => getMenu());
  const { data: addons } = useApi(getAddons);

  useEffect(() => {
    if (!user) router.replace("/auth?next=/checkout&reason=checkout");
  }, [user, router]);

  useEffect(() => {
    if (!user || creating.current || order) return;
    if (slots.length === 0 || !deliveryAddressId || !deliveryWindow) return;
    creating.current = true;
    createOrder(toCreateOrderRequest(mode, presetId, slots, deliveryAddressId, deliveryWindow))
      .then(setOrder)
      .catch((err: unknown) => {
        creating.current = false;
        setCreateError(
          err instanceof ApiError ? err.message : "Couldn't create your order. Try again.",
        );
      });
  }, [user, slots, deliveryAddressId, deliveryWindow, mode, presetId, order]);

  async function handlePay() {
    if (!order) return;
    setPaying(true);
    setPayError(null);
    try {
      await payOrder(order.id);
      resetOrderStore();
      router.push(`/checkout/confirmation?orderId=${order.id}`);
    } catch (err) {
      setPayError(err instanceof ApiError ? err.message : "Payment failed. Try again.");
      setPaying(false);
    }
  }

  if (!user) return <PageLoading />;

  if (slots.length === 0) {
    return (
      <Container size="narrow" className="flex flex-col items-center gap-4 py-24 text-center">
        <p className="text-sm text-ink-muted">Your order is empty. Start from the order builder.</p>
        <LinkButton href="/order">Go to order builder</LinkButton>
      </Container>
    );
  }

  if (!deliveryAddressId || !deliveryWindow) {
    return (
      <Container size="narrow" className="flex flex-col items-center gap-4 py-24 text-center">
        <p className="text-sm text-ink-muted">
          Pick a delivery address and window in the order builder before checking out.
        </p>
        <LinkButton href="/order">Back to order builder</LinkButton>
      </Container>
    );
  }

  if (createError) {
    return (
      <Container size="narrow" className="flex flex-col items-center gap-4 py-24 text-center">
        <PageError message={createError} />
        <LinkButton href="/order">Back to order builder</LinkButton>
      </Container>
    );
  }

  if (!order) return <PageLoading label="Preparing your order…" />;

  const menuById = new Map((menu ?? []).map((m) => [m.id, m]));
  const addonById = new Map((addons ?? []).map((a) => [a.id, a]));
  const address = (addresses ?? []).find((a) => a.id === order.deliveryAddressId) ?? null;

  return (
    <Container size="narrow" className="flex flex-col gap-4 pt-[52px] pb-20">
      <Link
        href="/order"
        className="inline-flex min-h-11 w-fit items-center gap-1.5 text-[13.5px] font-semibold text-brand hover:text-brand-hover"
      >
        <Icon name="arrow-left" size={16} />Back to schedule
      </Link>
      <h1 className="text-ink">Review &amp; pay</h1>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-[1fr_340px]">
        <ReviewCard order={order} address={address} menuById={menuById} addonById={addonById} />
        <TotalsCard order={order} onPay={handlePay} paying={paying} payError={payError} />
      </div>
    </Container>
  );
}
