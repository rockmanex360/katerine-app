import type { SelectHTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./Icon";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  fullWidth?: boolean;
}

export function Select({ fullWidth = false, className, ...props }: SelectProps) {
  return (
    <div className={cx("relative", fullWidth && "block w-full")}>
      <select
        className={cx(
          "min-h-11 appearance-none rounded-field border border-line-strong bg-surface py-[11px] pl-3 pr-9 text-sm text-ink transition-colors duration-150 ease-out-soft hover:border-line-hover",
          fullWidth && "w-full",
          className,
        )}
        {...props}
      />
      <Icon
        name="chevron"
        size={14}
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted"
      />
    </div>
  );
}
