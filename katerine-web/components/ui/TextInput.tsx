import type { InputHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        "min-h-11 rounded-field border border-line-strong bg-surface px-3 py-[11px] text-sm text-ink transition-colors duration-150 ease-out-soft placeholder:text-ink-muted hover:border-line-hover",
        className,
      )}
      {...props}
    />
  );
}
