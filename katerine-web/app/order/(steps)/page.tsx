"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getCompanyProfile } from "@/lib/api/companyProfile";
import { getBatchPresets } from "@/lib/api/batchPresets";
import { getEarliestStart, previewSchedule } from "@/lib/api/scheduling";
import { getMe } from "@/lib/api/auth";
import { useApi } from "@/lib/useApi";
import { formatLeadTime, snapWeekendToMonday } from "@/lib/format";
import { periodLabel, planValid } from "@/lib/pricing";
import { useAuthStore } from "@/store/authStore";
import { useOrderStore, type Period } from "@/store/orderStore";
import { SummaryCard } from "@/components/order/SummaryCard";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Label } from "@/components/ui/Label";
import { PageError, PageLoading } from "@/components/ui/PageState";
import { PillTab } from "@/components/ui/PillTab";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { TextInput } from "@/components/ui/TextInput";

const PERIODS: Period[] = ["LUNCH", "DINNER"];

export default function PlanPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const draft = useOrderStore();
  const { presetId, startDate, dates, people, setPreset, setSchedule, addPerson, removePerson, togglePeriod } = draft;

  const { data: profile, loading: l1, error: e1 } = useApi(getCompanyProfile);
  const { data: allPresets, loading: l2, error: e2 } = useApi(getBatchPresets);
  const { data: earliest, loading: l3, error: e3 } = useApi(getEarliestStart);
  const { data: me, loading: l4, error: e4 } = useApi(() => (user ? getMe() : Promise.resolve(null)), [user?.id]);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const started = useRef(false);
  const buildId = useRef(0);

  // Bulk events are not part of this builder.
  const presets = (allPresets ?? []).filter((p) => p.minPacksPerSlot === 1).sort((a, b) => a.workingDays - b.workingDays);
  const minDate = earliest ? (me?.companyId ? earliest.office : earliest.personal) : "";

  // The plan length and its dates change together, and only the latest request may apply.
  async function build(next: { id: string; discountPercent: number }, date: string) {
    const snapped = snapWeekendToMonday(date < minDate ? minDate : date);
    const id = ++buildId.current;
    try {
      const { deliveryDates } = await previewSchedule({ presetId: next.id, startDate: snapped });
      if (id !== buildId.current) return;
      setScheduleError(null);
      setPreset(next.id, next.discountPercent);
      setSchedule(snapped, deliveryDates);
    } catch {
      if (id === buildId.current) setScheduleError("Couldn't build a schedule for that date. Try another.");
    }
  }

  // First visit: the shortest plan, from the earliest start. A kept draft is left alone.
  useEffect(() => {
    if (started.current || presets.length === 0 || !minDate) return;
    started.current = true;
    if (presetId && startDate && startDate >= minDate && dates.length > 0) return;
    // Same sequence as build(): a length picked while this is in flight wins, so the preset and dates always match.
    const preset = presets.find((p) => p.id === presetId) ?? presets[0];
    const first = snapWeekendToMonday(startDate && startDate > minDate ? startDate : minDate);
    const id = ++buildId.current;
    previewSchedule({ presetId: preset.id, startDate: first })
      .then(({ deliveryDates }) => {
        if (id !== buildId.current) return;
        setPreset(preset.id, preset.discountPercent);
        setSchedule(first, deliveryDates);
      })
      .catch(() => {
        if (id === buildId.current) setScheduleError("Couldn't build a schedule for that date. Try another.");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presets.length, minDate]);

  if (l1 || l2 || l3 || l4) return <PageLoading />;
  if (e1 || e2 || e3 || e4 || !profile || presets.length === 0 || !earliest) {
    return <PageError message="Couldn't load the order builder. Try refreshing." />;
  }

  const preset = presets.find((p) => p.id === presetId) ?? presets[0];
  const days = dates.length || preset.workingDays;
  const mealsPerDay = people.reduce((n, p) => n + p.periods.length, 0);

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-ink">Build your plan</h1>
        <p className="text-[15px] text-ink-muted">
          Weekends are skipped. First delivery is {formatLeadTime(profile.leadTimeDays)} ahead or later.
        </p>
      </div>

      <div className="grid gap-7 lg:grid-cols-[1fr_298px]">
        <div className="flex flex-col gap-4">
          <Panel className="flex flex-wrap items-end gap-7 p-5">
            <div className="flex min-w-0 flex-col gap-2">
              <Label className="text-[12.5px] text-ink">Length</Label>
              <SegmentedControl
                label="Length"
                options={presets.map((p) => ({ value: p.id, label: `${p.workingDays} days · ${p.discountPercent}% off` }))}
                value={preset.id}
                onChange={(id) => {
                  const next = presets.find((p) => p.id === id);
                  if (!next || next.id === presetId) return;
                  void build(next, startDate ?? minDate);
                }}
                className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              />
            </div>
            <label className="flex w-[220px] flex-col gap-1.5">
              <Label className="text-[12.5px] text-ink">Starts</Label>
              <TextInput
                type="date"
                min={minDate}
                value={startDate ?? ""}
                onChange={(e) => e.target.value && void build(preset, e.target.value)}
              />
            </label>
          </Panel>
          {scheduleError && (
            <p role="alert" className="text-[12.5px] font-semibold text-danger">
              {scheduleError}
            </p>
          )}

          <Panel className="flex flex-col gap-3.5 p-5">
            <h2 className="text-[19px] leading-tight font-bold text-ink">Who is eating, and when?</h2>
            {people.map((p, i) => (
              <div key={p.id} role="group" aria-label={p.label} className="flex flex-wrap items-center gap-3 rounded-field bg-canvas px-4 py-3">
                <span className="min-w-[80px] flex-1 text-sm font-semibold text-ink">{p.label}</span>
                {PERIODS.map((period) => (
                  <PillTab
                    key={period}
                    active={p.periods.includes(period)}
                    onClick={() => togglePeriod(p.id, period)}
                    className="min-h-[34px] px-3.5 py-2"
                  >
                    {periodLabel(period)}
                  </PillTab>
                ))}
                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => removePerson(p.id)}
                    aria-label={`Remove ${p.label}`}
                    className="text-[12.5px] font-semibold text-ink-muted hover:text-ink"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addPerson}
              className="press flex min-h-9 w-fit items-center gap-1.5 rounded-pill border border-line px-3.5 text-[13px] font-semibold text-ink hover:border-line-hover"
            >
              <Icon name="plus" size={14} />
              Add person
            </button>
          </Panel>
        </div>

        <SummaryCard
          title={`${days}-day plan`}
          rows={[
            { label: "People", value: String(people.length) },
            { label: "Meals per day", value: String(mealsPerDay) },
          ]}
          total={{ label: "Total meals", value: String(mealsPerDay * days) }}
        >
          <Button className="w-full" disabled={!planValid(draft)} onClick={() => router.push("/order/meals")}>
            Choose meals
          </Button>
        </SummaryCard>
      </div>
    </>
  );
}
