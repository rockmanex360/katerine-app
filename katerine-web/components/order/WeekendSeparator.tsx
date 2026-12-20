import { formatSkippedRange } from "@/lib/format";

export function WeekendSeparator({ dates }: { dates: string[] }) {
  if (dates.length === 0) return null;
  return (
    <div className="flex items-center gap-3 rounded-[14px] border-[1.5px] border-dashed border-ink-16 px-5 py-2.5">
      <span className="font-mono text-xs font-semibold text-ink-faint">{formatSkippedRange(dates)}</span>
      <span className="h-0 flex-1 border-t-[1.5px] border-dashed border-ink-16" />
      <span className="text-[13px] text-ink-faint">Weekend — no delivery</span>
    </div>
  );
}
