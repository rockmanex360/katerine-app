const POSITIVE = "bg-plan-slimming-tint text-plan-slimming-text";
const ACTIVE = "bg-plan-protein-tint text-plan-protein-text";
const PENDING = "bg-plan-everyday-tint text-plan-everyday-text";
const NEUTRAL = "bg-surface-sunken text-ink-soft";

const STATUS_CHIP_STYLES: Record<string, string> = {
  Confirmed: POSITIVE,
  Upcoming: POSITIVE,
  "In Progress": ACTIVE,
  "Pending Payment": PENDING,
  Completed: "bg-brand-tint text-brand",
  Cancelled: NEUTRAL,
  Delivered: NEUTRAL,
  Skipped: "bg-surface-sunken text-ink-muted",
};

export function StatusChip({ label }: { label: string }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-pill px-[11px] py-[4px] text-xs font-semibold ${STATUS_CHIP_STYLES[label] ?? NEUTRAL}`}
    >
      {label}
    </span>
  );
}
