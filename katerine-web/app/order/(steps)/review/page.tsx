"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getMyAddresses } from "@/lib/api/addresses";
import { getAddons } from "@/lib/api/addons";
import { ApiError } from "@/lib/api/client";
import { getCompanyProfile } from "@/lib/api/companyProfile";
import { getMe } from "@/lib/api/auth";
import { getMenu } from "@/lib/api/menu";
import { cancelOrder, createOrder, getOrder } from "@/lib/api/orders";
import { useApi } from "@/lib/useApi";
import { formatCurrency, formatDayShort, formatDiscount } from "@/lib/format";
import { effectivePicks, estimate, periodLabel, periodsInUse, toCreateOrderRequests, tracks } from "@/lib/pricing";
import { useAuthStore } from "@/store/authStore";
import { useOrderStore, type PaymentMethod, type Period } from "@/store/orderStore";
import { OptionRow } from "@/components/order/OptionRow";
import { SummaryCard } from "@/components/order/SummaryCard";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Card";
import { PageError, PageLoading } from "@/components/ui/PageState";

const PAYMENT: { value: PaymentMethod; title: string; subtitle: string }[] = [
  { value: "QRIS", title: "QRIS", subtitle: "Any bank or e-wallet app" },
  { value: "BANK", title: "Bank transfer", subtitle: "BCA, Mandiri, BNI or BRI virtual account" },
  { value: "CARD", title: "Card", subtitle: "Visa or Mastercard" },
];

const textLink = "w-fit text-[13px] font-semibold text-brand hover:text-brand-hover";

export default function ReviewPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const draft = useOrderStore();
  const { people, dates, addons: picked, deliveryAddressId, windows, paymentMethod, setPaymentMethod } = draft;
  const { data: mains, loading: l1, error: e1 } = useApi(() => getMenu("MAIN"));
  const { data: addons, loading: l2, error: e2 } = useApi(getAddons);
  const { data: addresses, loading: l3, error: e3 } = useApi(getMyAddresses);
  const { data: profile, loading: l4, error: e4 } = useApi(getCompanyProfile);
  const { data: me, loading: l5, error: e5 } = useApi(() => (user ? getMe() : Promise.resolve(null)), [user?.id]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (l1 || l2 || l3 || l4 || l5) return <PageLoading />;
  if (e1 || e2 || e3 || e4 || e5 || !mains || !addons || !addresses || !profile) {
    return <PageError message="Couldn't load your order. Try refreshing." />;
  }

  const menuById = new Map(mains.map((m) => [m.id, m]));
  const addonById = new Map(addons.map((a) => [a.id, a]));
  const est = estimate(draft, draft.discountPercent, menuById, addonById);
  const all = tracks(people);
  const periods = periodsInUse(people);
  const mixed = periods.length > 1;
  const address = addresses.find((a) => a.id === deliveryAddressId);
  const title = mixed ? `${dates.length}-day plan` : `${dates.length}-day ${periodLabel(periods[0]).toLowerCase()} plan`;
  const cols = `90px repeat(${all.length}, minmax(0, 1fr))`;

  async function pay() {
    setBusy(true);
    setError(null);
    try {
      // Orders made by an earlier attempt live in the draft, but the server decides what they are now:
      // paid ones are skipped, a PENDING_PAYMENT one is reused if it was made from the same request, else cancelled and
      // replaced; missing or cancelled ones count as not placed. A paid order is never cancelled from here.
      // Payment itself happens on /order/payment; here we only make sure each period has a PENDING_PAYMENT order.
      const store = useOrderStore.getState();
      const fresh = (id: string) =>
        getOrder(id).catch((err: unknown) => {
          if (err instanceof ApiError && err.status === 404) return null;
          throw err;
        });
      const reqs = toCreateOrderRequests(draft);
      const wanted = new Set<string>(reqs.map((r) => r.mealPeriod!));

      // Periods dropped from the plan: cancel their unpaid order.
      for (const [period, entry] of Object.entries(store.placed) as [Period, (typeof store.placed)[Period]][]) {
        if (!entry || wanted.has(period)) continue;
        const o = await fresh(entry.orderId);
        if (o?.status !== "PENDING_PAYMENT") continue;
        await cancelOrder(o.id);
        store.setPlaced(period, undefined);
      }

      const ids: string[] = [];
      for (const req of reqs) {
        const period = req.mealPeriod!;
        const sig = JSON.stringify(req);
        const entry = store.placed[period];
        const o = entry ? await fresh(entry.orderId) : null;
        if (entry && o && o.status !== "PENDING_PAYMENT" && o.status !== "CANCELLED") {
          if (!entry.paid) store.setPlaced(period, { ...entry, paid: true });
          continue;
        }
        if (entry && o?.status === "PENDING_PAYMENT" && entry.sig === sig) {
          ids.push(entry.orderId);
          continue;
        }
        if (o?.status === "PENDING_PAYMENT") await cancelOrder(o.id);
        const orderId = (await createOrder(req)).id;
        store.setPlaced(period, { orderId, sig, paid: false });
        ids.push(orderId);
      }
      // Known limit: orders are created one by one with no cross-order transaction; a multi-period order on the server would remove the partial-failure case.
      if (ids.length) router.push(`/order/payment?orderIds=${ids.join(",")}`);
      else router.push(`/order/success?orderId=${Object.values(useOrderStore.getState().placed)[0]?.orderId}`);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? [err.message, ...err.details.map((d) => (typeof d === "string" ? d : JSON.stringify(d)))].join(" · ")
          : "Couldn't place your order. Try again.",
      );
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-ink">Review &amp; pay</h1>
      <div className="grid gap-7 lg:grid-cols-[1fr_298px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Panel className="flex flex-col gap-3.5 p-5">
            <h2 className="text-[19px] leading-tight font-bold text-ink">What you ordered</h2>
            <div className="overflow-x-auto">
              <div className="flex min-w-[420px] flex-col text-[13px] text-ink">
                <div className="grid gap-4 border-b border-line pb-3.5 font-bold" style={{ gridTemplateColumns: cols }}>
                  <span>Day</span>
                  {all.map((t) => (
                    <span key={t.key}>{mixed ? t.label : t.person.label}</span>
                  ))}
                </div>
                {dates.map((date, i) => (
                  <div key={date} className="grid gap-4 border-b border-line py-3.5" style={{ gridTemplateColumns: cols }}>
                    <span className="font-bold text-brand">{formatDayShort(date)}</span>
                    {all.map((t) => {
                      const id = effectivePicks(draft, t)[i];
                      return <span key={t.key}>{(id && menuById.get(id)?.name) || "—"}</span>;
                    })}
                  </div>
                ))}
              </div>
            </div>
            {people
              .filter((p) => (picked[p.id] ?? []).length > 0)
              .map((p) => (
                <div key={p.id} className="flex items-baseline justify-between gap-3 text-[13.5px]">
                  <span className="text-ink-muted">Every day, {p.label}</span>
                  <span className="text-right font-semibold text-ink">
                    {(picked[p.id] ?? []).map((id) => addonById.get(id)?.name).join(", ")}
                  </span>
                </div>
              ))}
            <Link href="/order/meals" className={textLink}>
              Edit meals
            </Link>
          </Panel>

          <Panel className="flex flex-col gap-1.5 p-5">
            <h2 className="text-[19px] leading-tight font-bold text-ink">Deliver to</h2>
            {address && (
              <p className="text-sm text-ink">
                {address.label} · {address.line1}
              </p>
            )}
            {periods.map((p) => (
              <p key={p} className="text-[13px] text-ink-muted">
                {periodLabel(p)}, {windows[p]?.start}–{windows[p]?.end}
              </p>
            ))}
            <Link href="/order/delivery" className={textLink}>
              Change
            </Link>
          </Panel>

          <Panel className="flex flex-col gap-3.5 p-5">
            <h2 className="text-[19px] leading-tight font-bold text-ink">Pay with</h2>
            {PAYMENT.map((o) => (
              <OptionRow
                key={o.value}
                name="payment"
                title={o.title}
                subtitle={o.subtitle}
                checked={paymentMethod === o.value}
                onSelect={() => setPaymentMethod(o.value)}
              />
            ))}
          </Panel>
        </div>

        <SummaryCard
          title={title}
          rows={[
            { label: `${est.mealCount} meals`, value: formatCurrency(est.mealsMinor) },
            ...(est.addonsMinor > 0 ? [{ label: "Add-ons", value: formatCurrency(est.addonsMinor) }] : []),
            ...(est.discountMinor > 0
              ? [{ label: `${dates.length}-day discount (all items)`, value: formatDiscount(est.discountMinor) }]
              : []),
            { label: "Delivery", value: "Free" },
          ]}
          total={{ label: "Total", value: formatCurrency(est.totalMinor) }}
        >
          <Button className="w-full" disabled={busy} onClick={pay}>
            Pay {formatCurrency(est.totalMinor)}
          </Button>
          {error && (
            <p role="alert" className="text-[12.5px] font-semibold text-danger">
              {error}{" "}
              <Link href="/order" className="underline">
                Back to plan
              </Link>
            </p>
          )}
          <p className="text-xs text-ink-muted">
            Skip or swap until {profile.cutoffTime} the {me?.companyId ? "working day before" : "day before"}.
          </p>
        </SummaryCard>
      </div>
    </>
  );
}
