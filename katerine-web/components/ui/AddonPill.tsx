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
        "inline-flex cursor-pointer items-center gap-1.5 rounded-pill border px-[11px] py-[5px] text-[11.5px] font-semibold",
        checked ? "border-sage bg-green-soft" : "border-ink-12 bg-white",
      )}
    >
      <input type="checkbox" checked={checked} onChange={onChange} className="h-3 w-3" />
      {label} <span className="font-normal text-ink-muted">+{formatAmount(priceMinor)}</span>
    </label>
  );
}
