import type { ButtonHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

interface PillTabProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active: boolean;
}

export function PillTab({ active, className, ...props }: PillTabProps) {
  return (
    <button
      type="button"
      className={cx(
        "rounded-pill px-[22px] py-[10px] text-[13.5px] transition-colors",
        active
          ? "bg-ink text-cream font-bold"
          : "bg-white text-ink-soft font-semibold border border-ink-12 hover:border-sage",
        className,
      )}
      {...props}
    />
  );
}
