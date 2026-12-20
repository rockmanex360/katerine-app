import { cx } from "@/lib/cx";

interface SegmentedControlProps {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function SegmentedControl({ label, options, value, onChange, className }: SegmentedControlProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cx("inline-flex max-w-full gap-1 rounded-control bg-surface-sunken p-1", className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            "press min-h-[38px] flex-1 whitespace-nowrap max-sm:min-h-11 rounded-segment px-3.5 py-2 text-[13.5px] font-semibold",
            o.value === value ? "bg-surface text-ink shadow-raised" : "text-ink-subtle hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
