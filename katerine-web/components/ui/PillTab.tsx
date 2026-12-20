import type { ButtonHTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import { PLAN_STYLES, type Plan } from "./PlanTag";

interface PillTabProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active: boolean;
  /** Optional plan colour dot shown before the label. */
  dot?: Plan;
}

export function PillTab({ active, dot, className, children, ...props }: PillTabProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cx(
        "press inline-flex min-h-9 items-center gap-[7px] rounded-pill border px-3.5 py-[7px] text-[13px] font-semibold",
        active
          ? "border-brand bg-brand text-canvas"
          : "border-line bg-surface text-ink-soft hover:border-line-hover",
        className,
      )}
      {...props}
    >
      {dot && (
        <span aria-hidden="true" className={cx("h-[7px] w-[7px] rounded-full", PLAN_STYLES[dot].dot)} />
      )}
      {children}
    </button>
  );
}
