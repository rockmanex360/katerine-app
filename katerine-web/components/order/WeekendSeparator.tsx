import { formatSkippedRange } from "@/lib/format";

export function WeekendSeparator({ dates }: { dates: string[] }) {
  if (dates.length === 0) return null;
  return (
    <div className="flex items-center gap-3 rounded-card border-[1.5px] border-dashed border-line-strong px-5 py-2.5">
      <span className="font-mono text-xs font-semibold text-ink-muted">{formatSkippedRange(dates)}</span>
      <span className="h-0 flex-1 border-t-[1.5px] border-dashed border-line-strong" />
      <span className="text-[13px] text-ink-muted">Weekend — no delivery</span>
    </div>
  );
}
