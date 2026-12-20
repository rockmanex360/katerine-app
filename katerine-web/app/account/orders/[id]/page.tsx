"use client";

import { Icon } from "@/components/ui/Icon";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useApi } from "@/lib/useApi";
import { getOrder, editSlot as editSlotApi, cancelOrder } from "@/lib/api/orders";
import { getMyAddresses } from "@/lib/api/addresses";
import { getMenu } from "@/lib/api/menu";
import { getAddons } from "@/lib/api/addons";
import { getCompanyProfile } from "@/lib/api/companyProfile";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { ApiError } from "@/lib/api/client";
import { Container } from "@/components/layout/Container";
import { PageLoading, PageError } from "@/components/ui/PageState";
import { StatusChip } from "@/components/ui/StatusChip";
import { SlotRow } from "@/components/account/SlotRow";
import { ORDER_STATUS_LABELS, packsPerDay } from "@/lib/orderSummary";
import { formatEditDeadline } from "@/lib/format";
import type { CreateSelectionRequest } from "@/lib/types";

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const orderId = params.id;
  const user = useRequireAuth("orders");

  const [version, setVersion] = useState(0);
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data: order, loading, error } = useApi(
    () => (user ? getOrder(orderId) : Promise.reject(new Error("not authed"))),
    [user?.id, orderId, version],
  );
  const { data: addresses } = useApi(() => (user ? getMyAddresses() : Promise.resolve([])), [user?.id]);
  const { data: mains } = useApi(() => getMenu("MAIN"));
  const { data: addons } = useApi(getAddons);
  const { data: profile } = useApi(getCompanyProfile);

  async function handleSkipToggle(slotId: string, isSkipped: boolean) {
    setActionError(null);
    try {
      await editSlotApi(orderId, slotId, { isSkipped });
      setVersion((v) => v + 1);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Couldn't update that day.");
    }
  }

  async function handleSaveEdit(slotId: string, mealSelections: CreateSelectionRequest[]) {
    setActionError(null);
    try {
      await editSlotApi(orderId, slotId, { mealSelections });
      setVersion((v) => v + 1);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Couldn't save changes.");
      throw err;
    }
  }

  async function handleCancel() {
    setCancelling(true);
    setActionError(null);
    try {
      await cancelOrder(orderId);
      setVersion((v) => v + 1);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Couldn't cancel this order.");
    } finally {
      setCancelling(false);
    }
  }

  if (!user) return <PageLoading />;
  if (loading) return <PageLoading />;
  if (error || !order) return <PageError message="Couldn't load this order." />;

  const address = (addresses ?? []).find((a) => a.id === order.deliveryAddressId);
  const canCancel = order.status === "CONFIRMED" || order.status === "PENDING_PAYMENT";

  return (
    <Container size="narrow" className="flex flex-col gap-5 pt-[52px] pb-20">
      <Link
        href="/account/orders"
        className="inline-flex min-h-11 w-fit items-center gap-1.5 text-[13.5px] font-semibold text-brand hover:text-brand-hover"
      >
        <Icon name="arrow-left" size={16} />All orders
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-ink">{order.id}</h1>
        <StatusChip label={ORDER_STATUS_LABELS[order.status]} />
        {canCancel && (
          <button
            type="button"
            onClick={handleCancel}
            disabled={cancelling}
            className="ml-auto rounded-pill border border-line-strong px-4 py-2 text-[12.5px] font-semibold text-danger hover:border-danger hover:bg-danger-tint"
          >
            {cancelling ? "Cancelling…" : "Cancel order"}
          </button>
        )}
      </div>
      <p className="-mt-3 text-[14.5px] text-ink-soft">
        {order.preset?.label ?? "Order"} · {packsPerDay(order)} packs/day ·{" "}
        {address ? `${address.label} — ${address.line1}` : "—"}
      </p>

      {actionError && <PageError message={actionError} />}

      <div className="rounded-card bg-surface px-[26px] py-[10px] border border-line">
        {order.slots.map((slot) => (
          <SlotRow
            key={slot.id}
            order={order}
            slot={slot}
            mains={mains ?? []}
            addons={addons ?? []}
            onSkipToggle={handleSkipToggle}
            onSaveEdit={handleSaveEdit}
          />
        ))}
      </div>

      <p className="text-xs text-ink-muted">
        Past deliveries are locked.
        {profile &&
          ` Upcoming days can be edited or skipped until ${formatEditDeadline(profile.cutoffTime, !!order.companyId)}.`}
      </p>
    </Container>
  );
}
