import { formatAmount } from "@/lib/format";
import { cx } from "@/lib/cx";

interface AddonPillProps {
  checked: boolean;
  label: string;
  priceMinor: number;
  onChange: () => void;
}

export function AddonPill({ checked, label, priceMinor, onChange }: AddonPillProps) {
  return (
    <label
      className={cx(
        "inline-flex cursor-pointer items-center gap-1.5 rounded-pill border px-[11px] py-[5px] text-xs font-semibold transition-colors duration-150 ease-out-soft",
        checked ? "border-brand bg-brand-tint" : "border-line-strong bg-surface",
      )}
    >
      <input type="checkbox" checked={checked} onChange={onChange} className="h-3 w-3" />
      {label} <span className="tabular-nums font-normal text-ink-muted">+{formatAmount(priceMinor)}</span>
    </label>
  );
}
