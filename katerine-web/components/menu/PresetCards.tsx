import { cx } from "@/lib/cx";
import { PRESET_NOTES } from "@/lib/presetCopy";
import type { BatchPreset } from "@/lib/types";

interface PresetCardsProps {
  presets: BatchPreset[];
  selectedId: string | null;
  onSelect: (preset: BatchPreset) => void;
}

export function PresetCards({ presets, selectedId, onSelect }: PresetCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
      {presets.map((preset) => {
        const selected = preset.id === selectedId;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelect(preset)}
            className={cx(
              "flex flex-col gap-2 rounded-xl bg-white px-[18px] pt-[18px] pb-4 text-left transition-colors",
              selected ? "border-2 border-sage shadow-preset-selected" : "border-2 border-transparent shadow-card",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-extrabold text-ink">{preset.label}</span>
              <span
                className={cx(
                  "rounded-pill px-2.5 py-1 text-[11px] font-bold whitespace-nowrap",
                  selected ? "bg-sage text-sage-ink" : "bg-amber-badge-bg text-amber-badge-text",
                )}
              >
                {preset.discountPercent}% off
              </span>
            </div>
            <p className="text-[12.5px] text-ink-muted">{PRESET_NOTES[preset.label] ?? ""}</p>
          </button>
        );
      })}
    </div>
  );
}
