import { cx } from "@/lib/cx";

interface OptionRowProps {
  name: string;
  title: string;
  subtitle?: string;
  checked: boolean;
  onSelect: () => void;
}

/** A radio card. The native input stays in the DOM for keyboard and screen readers. */
export function OptionRow({ name, title, subtitle, checked, onSelect }: OptionRowProps) {
  return (
    <label
      className={cx(
        "flex cursor-pointer items-center gap-3.5 rounded-field border bg-surface px-4 py-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand",
        checked ? "border-brand" : "border-line hover:border-line-hover",
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="sr-only" />
      <span
        aria-hidden="true"
        className={cx(
          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border bg-surface",
          checked ? "border-brand" : "border-line-hover",
        )}
      >
        {checked && <span className="h-2 w-2 rounded-full bg-brand" />}
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-sm leading-tight font-semibold text-ink">{title}</span>
        {subtitle && <span className="text-[12.5px] leading-tight text-ink-muted">{subtitle}</span>}
      </span>
    </label>
  );
}
