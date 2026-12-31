"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import { getOrder, payOrder } from "@/lib/api/orders";
import { formatCurrency } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { useAuthStore } from "@/store/authStore";
import { useOrderStore, type PaymentMethod } from "@/store/orderStore";
import { Container } from "@/components/layout/Container";
import { Button, LinkButton } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Card";
import { PageLoading } from "@/components/ui/PageState";

const WINDOW_SECONDS = 120;
const METHOD: Record<PaymentMethod, string> = { QRIS: "QRIS", BANK: "Bank transfer", CARD: "Card" };

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function PaymentContent() {
  const router = useRouter();
  const user = useRequireAuth("orders");
  const authReady = useAuthStore((s) => s.hydrated);
  const ids = (useSearchParams().get("orderIds") ?? "").split(",").filter(Boolean);
  const idsKey = ids.join(",");
  const method = useOrderStore((s) => s.paymentMethod);
  const [draftReady, setDraftReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // ponytail: purely visual, restarts on reload; the server has no payment expiry yet.
  const [endsAt] = useState(() => Date.now() + WINDOW_SECONDS * 1000);
  const [left, setLeft] = useState(WINDOW_SECONDS);

  // The draft (payment method, placed orders) lives in sessionStorage; read it after mount.
  useEffect(() => {
    void Promise.resolve(useOrderStore.persist.rehydrate()).then(() => setDraftReady(true));
  }, []);

  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))), 1000);
    return () => clearInterval(t);
  }, [endsAt]);

  const { data: orders, error: loadError } = useApi(
    () => (user && ids.length ? Promise.all(ids.map(getOrder)) : Promise.resolve(null)),
    [user?.id, idsKey],
  );

  // Signed out (e.g. an expired session): useRequireAuth sends the user to sign in instead.
  const missing = authReady && !!user && (!ids.length || !!loadError);
  const confirmed = !!orders && orders.every((o) => o.status === "CONFIRMED");

  useEffect(() => {
    if (missing) router.replace("/order/review");
    else if (confirmed) router.replace(`/order/success?orderId=${ids[0]}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missing, confirmed, router, idsKey]);

  async function complete() {
    if (!orders) return;
    setBusy(true);
    setError(null);
    try {
      const store = useOrderStore.getState();
      // Re-read each order: an earlier attempt may have paid some of them already.
      for (const o of await Promise.all(ids.map(getOrder))) {
        if (o.status === "PENDING_PAYMENT") await payOrder(o.id);
        else if (o.status === "CANCELLED") throw new ApiError(409, "NOT_PAYABLE", `Order ${o.id} can no longer be paid. Go back to review.`);
        const entry = store.placed[o.mealPeriod];
        if (entry?.orderId === o.id) store.setPlaced(o.mealPeriod, { ...entry, paid: true });
      }
      router.push(`/order/success?orderId=${ids[0]}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Payment failed. Try again.");
      setBusy(false);
    }
  }

  if (!orders || !draftReady || confirmed) return <PageLoading />;

  const expired = left === 0;
  const total = orders.reduce((sum, o) => sum + o.totalMinor, 0);

  return (
    <Container className="py-9">
      <Panel className="mx-auto flex w-full max-w-[480px] flex-col gap-4 p-8">
        <h1 className="text-2xl leading-[1.26] text-ink">{expired ? "Payment time is up." : "Waiting for payment"}</h1>
        <p className="text-sm text-ink-muted">
          {expired
            ? "Your order is still saved. Go back to review and pay again."
            : "Your order is reserved while we wait for the payment provider. This takes about 2 minutes."}
        </p>

        <p role="timer" aria-label="Time left to pay" className="font-display text-[40px] leading-none font-extrabold text-brand">
          {mmss(left)}
        </p>

        <dl className="flex flex-col gap-2 border-y border-line py-3.5 text-[13.5px]">
          <div className="flex justify-between gap-3">
            <dt className="text-ink-muted">Total to pay</dt>
            <dd className="font-bold text-ink">{formatCurrency(total)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-ink-muted">Pay with</dt>
            <dd className="font-semibold text-ink">{METHOD[method]}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-ink-muted">Order reference</dt>
            <dd className="text-right font-mono text-[12px] break-all text-ink">{orders.map((o) => o.id).join(", ")}</dd>
          </div>
        </dl>

        {expired ? (
          <LinkButton href="/order/review" className="w-full">
            Back to review
          </LinkButton>
        ) : (
          <div className="flex flex-col gap-1.5">
            <Button className="w-full" disabled={busy} onClick={complete}>
              Complete payment
            </Button>
            <p className="text-center text-xs text-ink-muted">Stub: simulates the payment provider confirming your payment.</p>
          </div>
        )}
        {error && (
          <p role="alert" className="text-[12.5px] font-semibold text-danger">
            {error}
          </p>
        )}
      </Panel>
    </Container>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={null}>
      <PaymentContent />
    </Suspense>
  );
}
