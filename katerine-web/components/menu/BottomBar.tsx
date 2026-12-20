import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { LinkButton } from "@/components/ui/Button";
import { isBulkPreset } from "@/lib/presetCopy";
import type { BatchPreset } from "@/lib/types";

export function BottomBar({ preset }: { preset: BatchPreset }) {
  const bulk = isBulkPreset(preset.minPacksPerSlot);

  return (
    <Card className="flex flex-wrap items-center justify-between gap-4 px-7 py-[22px]">
      <div>
        <p className="text-[15.5px] font-bold text-ink">
          {preset.label} selected · {preset.discountPercent}% off
        </p>
        <p className="text-[13px] text-ink-muted">
          {bulk
            ? "Single-date event · minimum 20 packs · pick date and quantity next."
            : "Next step: pick a start date — we build the weekday schedule automatically."}
        </p>
      </div>
      <LinkButton href="/order" size="header">
        Start order <Icon name="arrow-right" size={16} />
      </LinkButton>
    </Card>
  );
}
