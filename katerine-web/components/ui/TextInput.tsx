import type { InputHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        "rounded-sm border border-ink-14 bg-cream-input px-[14px] py-[13px] text-sm font-semibold text-ink placeholder:font-normal placeholder:text-ink-faint",
        className,
      )}
      {...props}
    />
  );
}
