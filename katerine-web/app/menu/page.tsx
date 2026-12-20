"use client";

import { useEffect, useState } from "react";
import { useApi } from "@/lib/useApi";
import { getBatchPresets } from "@/lib/api/batchPresets";
import { getMenu } from "@/lib/api/menu";
import { useOrderStore } from "@/store/orderStore";
import { PageLoading, PageError } from "@/components/ui/PageState";
import { Container } from "@/components/layout/Container";
import { PresetCards } from "@/components/menu/PresetCards";
import { CategoryTabs } from "@/components/menu/CategoryTabs";
import { MenuGrid } from "@/components/menu/MenuGrid";
import { BottomBar } from "@/components/menu/BottomBar";
import { isBulkPreset } from "@/lib/presetCopy";
import type { BatchPreset } from "@/lib/types";

const DEFAULT_PRESET_LABEL = "10-Day Plan";

export default function MenuPage() {
  const { data: presets, loading: presetsLoading, error: presetsError } = useApi(getBatchPresets);
  const [category, setCategory] = useState("MAIN");
  const { data: items, loading: itemsLoading } = useApi(() => getMenu(category), [category]);

  const presetId = useOrderStore((s) => s.presetId);
  const setPreset = useOrderStore((s) => s.setPreset);

  function selectPreset(preset: BatchPreset) {
    setPreset(preset.id, isBulkPreset(preset.minPacksPerSlot) ? "BULK" : "SUBSCRIPTION", preset.discountPercent);
  }

  useEffect(() => {
    if (!presets || presetId) return;
    const fallback = presets.find((p) => p.label === DEFAULT_PRESET_LABEL) ?? presets[0];
    if (fallback) selectPreset(fallback);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presets]);

  if (presetsLoading) return <PageLoading />;
  if (presetsError || !presets) {
    return <PageError message="Couldn't load the menu. Try refreshing." />;
  }

  const selectedPreset = presets.find((p) => p.id === presetId) ?? presets[0] ?? null;

  return (
    <Container className="flex flex-col gap-8 pt-[52px] pb-20">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-extrabold text-ink">Menu &amp; plans</h1>
        <p className="text-[15px] text-ink-soft">
          Choose a batch plan, then pick your meals. Prices are per pack, per day.
        </p>
      </div>

      <PresetCards presets={presets} selectedId={selectedPreset?.id ?? null} onSelect={selectPreset} />

      <div className="flex flex-col gap-5">
        <CategoryTabs value={category} onChange={setCategory} />
        {itemsLoading || !items ? <PageLoading /> : <MenuGrid items={items} />}
      </div>

      {selectedPreset && <BottomBar preset={selectedPreset} />}
    </Container>
  );
}
