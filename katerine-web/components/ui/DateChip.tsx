import { dateChipParts } from "@/lib/format";
import { cx } from "@/lib/cx";

export function DateChip({ date, skipped = false }: { date: string; skipped?: boolean }) {
  const { dow, day, month } = dateChipParts(date);
  return (
    <div
      className={cx(
        "flex w-[58px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-control py-2 font-mono",
        skipped ? "bg-skip-chip-bg text-skip-chip-text" : "bg-brand-tint text-brand",
      )}
    >
      <span className="text-[11px] font-extrabold tracking-[0.1em]">{dow}</span>
      <span className="text-2xl font-extrabold leading-none">{day}</span>
      <span className="text-[11px] font-semibold">{month}</span>
    </div>
  );
}
