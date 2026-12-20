import type { SelectHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  variant?: "panel" | "white";
  fullWidth?: boolean;
}

export function Select({ variant = "panel", fullWidth = false, className, ...props }: SelectProps) {
  return (
    <div className={cx("relative", fullWidth && "block w-full")}>
      <select
        className={cx(
          "appearance-none rounded-sm border border-ink-10 py-2.5 pl-3 pr-9 text-[13.5px] font-semibold text-ink",
          variant === "panel" ? "bg-cream-panel" : "bg-white",
          fullWidth && "w-full",
          className,
        )}
        {...props}
      />
      <svg
        className="pointer-events-none absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2"
        viewBox="0 0 12 12"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M2.5 4.5L6 8l3.5-3.5"
          stroke="#6B665D"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
