"use client";

import { useEffect, useState } from "react";
import { useApi } from "@/lib/useApi";
import { getBatchPresets } from "@/lib/api/batchPresets";
import { getMenu } from "@/lib/api/menu";
import { getAddons } from "@/lib/api/addons";
import { getCompanyProfile } from "@/lib/api/companyProfile";
import { getMyAddresses } from "@/lib/api/addresses";
import { getEarliestStart, previewSchedule } from "@/lib/api/scheduling";
import { getMe } from "@/lib/api/auth";
import { useOrderStore } from "@/store/orderStore";
import { useAuthStore } from "@/store/authStore";
import { PageLoading, PageError } from "@/components/ui/PageState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Container } from "@/components/layout/Container";
import { StartDateCard } from "@/components/order/StartDateCard";
import { SlotList } from "@/components/order/SlotList";
import { BulkCard } from "@/components/order/BulkCard";
import { OrderSummary } from "@/components/order/OrderSummary";
import { snapWeekendToMonday } from "@/lib/format";
import { isBulkPreset } from "@/lib/presetCopy";
import type { BatchPreset } from "@/lib/types";

const DEFAULT_PRESET_LABEL = "10-Day Plan";

export default function OrderBuilderPage() {
  const { data: profile, loading: profileLoading, error: profileError } = useApi(getCompanyProfile);
  const { data: presets, loading: presetsLoading, error: presetsError } = useApi(getBatchPresets);
  const { data: mains, loading: mainsLoading } = useApi(() => getMenu("MAIN"));
  const { data: addons, loading: addonsLoading } = useApi(getAddons);

  const user = useAuthStore((s) => s.user);
  const { data: addresses } = useApi(() => (user ? getMyAddresses() : Promise.resolve([])), [user?.id]);
  const { data: me, loading: meLoading, error: meError } = useApi(
    () => (user ? getMe() : Promise.resolve(null)),
    [user?.id],
  );
  const { data: earliestStart, loading: startLoading, error: startError } = useApi(getEarliestStart);

  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const mode = useOrderStore((s) => s.mode);
  const presetId = useOrderStore((s) => s.presetId);
  const startDate = useOrderStore((s) => s.startDate);
  const slots = useOrderStore((s) => s.slots);
  const setPreset = useOrderStore((s) => s.setPreset);
  const setStartDate = useOrderStore((s) => s.setStartDate);
  const initSlots = useOrderStore((s) => s.initSlots);

  function applyPreset(preset: BatchPreset) {
    setPreset(preset.id, isBulkPreset(preset.minPacksPerSlot) ? "BULK" : "SUBSCRIPTION", preset.discountPercent);
  }

  useEffect(() => {
    if (!presets || presetId) return;
    const fallback = presets.find((p) => p.label === DEFAULT_PRESET_LABEL) ?? presets[0];
    if (fallback) applyPreset(fallback);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presets]);

  async function buildSchedule(forPresetId: string, date: string) {
    const snapped = snapWeekendToMonday(date);
    setStartDate(snapped);
    setScheduleError(null);
    try {
      const { deliveryDates } = await previewSchedule({ presetId: forPresetId, startDate: snapped });
      initSlots(deliveryDates, mains ?? []);
    } catch {
      setScheduleError("Couldn't build a schedule for that date. Try another.");
    }
  }

  function handleDateChange(date: string) {
    if (presetId) return buildSchedule(presetId, date);
  }

  /** Switching plan length keeps the chosen start date and rebuilds the schedule for it. */
  function handlePresetChange(preset: BatchPreset) {
    if (preset.id === presetId) return;
    const keptDate = startDate;
    applyPreset(preset);
    if (keptDate) void buildSchedule(preset.id, keptDate);
  }

  const loading = profileLoading || presetsLoading || mainsLoading || addonsLoading || meLoading || startLoading;

  if (loading) return <PageLoading />;
  if (profileError || presetsError || meError || startError || !profile || !presets || !earliestStart) {
    return <PageError message="Couldn't load the order builder. Try refreshing." />;
  }

  const selectedPreset = presets.find((p) => p.id === presetId) ?? presets[0];
  const isOffice = !!me?.companyId;
  const minDate = isOffice ? earliestStart.office : earliestStart.personal;

  return (
    <Container className="flex flex-col gap-6 pt-[52px] pb-20">
      <div className="flex flex-col gap-2">
        <h1 className="text-ink">Your delivery schedule</h1>
        <p className="text-[15px] text-ink-soft italic">
          {mode === "BULK"
            ? "One event date, one menu, minimum 20 packs."
            : `${selectedPreset.label} · a meal per person, per weekday. Weekends are skipped automatically.`}
        </p>
        <SegmentedControl
          label="Plan length"
          options={presets.map((p) => ({ value: p.id, label: p.label }))}
          value={selectedPreset.id}
          onChange={(id) => {
            const next = presets.find((p) => p.id === id);
            if (next) handlePresetChange(next);
          }}
          className="mt-2 self-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        />
      </div>

      <StartDateCard
        value={startDate}
        minDate={minDate}
        leadTimeDays={profile.leadTimeDays}
        onChange={handleDateChange}
      />

      {scheduleError && <PageError message={scheduleError} />}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_372px]">
        <div>
          {slots.length === 0 ? (
            <div className="rounded-card bg-surface px-6 py-12 text-center text-sm text-ink-muted border border-line">
              Pick a start date above to build your delivery schedule.
            </div>
          ) : mode === "BULK" ? (
            <BulkCard mains={mains ?? []} />
          ) : (
            <SlotList slots={slots} mains={mains ?? []} addons={addons ?? []} />
          )}
        </div>

        <OrderSummary
          presetLabel={selectedPreset.label}
          discountPercent={selectedPreset.discountPercent}
          mode={mode}
          mains={mains ?? []}
          addons={addons ?? []}
          addresses={addresses ?? []}
          cutoffTime={profile.cutoffTime}
          isOffice={isOffice}
        />
      </div>
    </Container>
  );
}
