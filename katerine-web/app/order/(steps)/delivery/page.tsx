"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createAddress, getMyAddresses } from "@/lib/api/addresses";
import { getAddons } from "@/lib/api/addons";
import { getMenu } from "@/lib/api/menu";
import { useApi } from "@/lib/useApi";
import { formatCurrency, formatDateRange } from "@/lib/format";
import { estimate, periodLabel, periodsInUse } from "@/lib/pricing";
import { useOrderStore, type Period } from "@/store/orderStore";
import { DEFAULT_CITY, DEFAULT_LAT, DEFAULT_LNG, DEFAULT_POSTAL_CODE } from "@/components/account/SavedAddresses";
import { OptionRow } from "@/components/order/OptionRow";
import { SummaryCard } from "@/components/order/SummaryCard";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { PageError, PageLoading } from "@/components/ui/PageState";
import { TextInput } from "@/components/ui/TextInput";
import type { DeliveryWindow } from "@/lib/types";

const WINDOWS: Record<Period, (DeliveryWindow & { note: string })[]> = {
  DINNER: [
    { start: "17:00", end: "17:30", note: "Most popular" },
    { start: "17:30", end: "18:00", note: "Later" },
  ],
  LUNCH: [
    { start: "11:00", end: "11:45", note: "Most popular" },
    { start: "12:00", end: "12:45", note: "Later" },
  ],
};

export default function DeliveryPage() {
  const router = useRouter();
  const draft = useOrderStore();
  const { people, dates, deliveryAddressId, windows, setAddress, setWindow } = draft;
  const { data: addresses, loading: l1, error: e1, retry: reloadAddresses } = useApi(getMyAddresses);
  const { data: mains, loading: l2, error: e2 } = useApi(() => getMenu("MAIN"));
  const { data: addons, loading: l3, error: e3 } = useApi(getAddons);
  const [formOpen, setFormOpen] = useState<boolean | null>(null);
  const [label, setLabel] = useState("");
  const [line1, setLine1] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const periods = periodsInUse(people);

  // Pre-select the default address and the first window of each meal period.
  useEffect(() => {
    if (!addresses || addresses.length === 0) return;
    if (!addresses.some((a) => a.id === deliveryAddressId)) {
      setAddress((addresses.find((a) => a.isDefault) ?? addresses[0]).id);
    }
  }, [addresses, deliveryAddressId, setAddress]);

  useEffect(() => {
    for (const p of periods) if (!windows[p]) setWindow(p, { start: WINDOWS[p][0].start, end: WINDOWS[p][0].end });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periods.join(), windows]);

  if (l1 || l2 || l3) return <PageLoading />;
  if (e1 || e2 || e3 || !addresses || !mains || !addons) {
    return <PageError message="Couldn't load delivery options. Try refreshing." />;
  }

  const est = estimate(
    draft,
    draft.discountPercent,
    new Map(mains.map((m) => [m.id, m])),
    new Map(addons.map((a) => [a.id, a])),
  );
  // Open by default when there is nothing to pick from.
  const showForm = formOpen ?? addresses.length === 0;
  const single = periods.length === 1 ? periodLabel(periods[0]).toLowerCase() : null;

  async function saveAddress(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const created = await createAddress({
        label: label.trim(),
        line1: line1.trim(),
        city: DEFAULT_CITY,
        postalCode: DEFAULT_POSTAL_CODE,
        lat: DEFAULT_LAT,
        lng: DEFAULT_LNG,
      });
      setAddress(created.id);
      reloadAddresses(); // clears data, so the pre-select effect waits for the new list
      setLabel("");
      setLine1("");
      setFormOpen(false);
    } catch {
      setFormError("Couldn't add that address. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h1 className="text-ink">Where and when?</h1>
      <div className="grid gap-7 lg:grid-cols-[1fr_298px]">
        <div className="flex flex-col gap-4">
          <Panel className="flex flex-col gap-3.5 p-5">
            <h2 className="text-[19px] leading-tight font-bold text-ink">Deliver to</h2>
            {addresses.map((a) => (
              <OptionRow
                key={a.id}
                name="address"
                title={a.label}
                subtitle={a.line1}
                checked={a.id === deliveryAddressId}
                onSelect={() => setAddress(a.id)}
              />
            ))}
            {showForm ? (
              <form onSubmit={saveAddress} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1.5">
                  <Label className="text-[12.5px] text-ink">Label</Label>
                  <TextInput required placeholder="Home" value={label} onChange={(e) => setLabel(e.target.value)} />
                </label>
                <label className="flex flex-col gap-1.5">
                  <Label className="text-[12.5px] text-ink">Address</Label>
                  <TextInput
                    required
                    placeholder="Jl. Tanjung Barat Raya 12"
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                  />
                </label>
                {formError && (
                  <p role="alert" className="text-[12.5px] font-semibold text-danger">
                    {formError}
                  </p>
                )}
                <Button type="submit" disabled={saving} className="w-fit">
                  Add address
                </Button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="w-fit text-[13px] font-semibold text-brand hover:text-brand-hover"
              >
                Add address
              </button>
            )}
          </Panel>

          {periods.map((period) => (
            <Panel key={period} className="flex flex-col gap-3.5 p-5">
              <h2 className="text-[19px] leading-tight font-bold text-ink">{periodLabel(period)} window</h2>
              {WINDOWS[period].map((w) => (
                <OptionRow
                  key={w.start}
                  name={`window-${period}`}
                  title={`${w.start}–${w.end}`}
                  subtitle={w.note}
                  checked={windows[period]?.start === w.start}
                  onSelect={() => setWindow(period, { start: w.start, end: w.end })}
                />
              ))}
            </Panel>
          ))}
        </div>

        <SummaryCard
          title={single ? `${dates.length}-day ${single} plan` : `${dates.length}-day plan`}
          rows={[
            { label: formatDateRange(dates[0], dates[dates.length - 1]), value: `${est.mealCount} meals` },
            { label: "Delivery", value: "Free" },
          ]}
          total={{ label: "Subtotal", value: formatCurrency(est.subtotalMinor) }}
        >
          <Button className="w-full" disabled={!deliveryAddressId} onClick={() => router.push("/order/review")}>
            Review order
          </Button>
        </SummaryCard>
      </div>
    </>
  );
}
