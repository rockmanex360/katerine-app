import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";

type Variant = "primary" | "secondary" | "brand" | "ghost" | "outline";
type Size = "header" | "form" | "md" | "cta" | "more" | "nav" | "lg" | "xl";

const base =
  "press inline-flex items-center justify-center gap-2 rounded-pill font-semibold whitespace-nowrap disabled:cursor-not-allowed disabled:border-transparent disabled:bg-surface-sunken disabled:text-ink-muted";

const variantClasses: Record<Variant, string> = {
  primary: "bg-cta text-white hover:bg-cta-hover",
  secondary:
    "border border-line-strong bg-surface text-ink hover:border-line-hover hover:bg-surface-hover",
  brand: "bg-brand text-canvas hover:bg-brand-hover",
  ghost: "text-ink-soft hover:bg-surface-hover",
  outline: "border-[1.5px] border-line-strong text-ink hover:border-brand",
};

const sizeClasses: Record<Size, string> = {
  header: "min-h-11 px-6 py-2.5 text-[14.5px]",
  form: "min-h-[46px] w-full px-6 py-3 text-[15px]",
  md: "min-h-11 px-5 py-2.5 text-sm",
  cta: "min-h-[46px] px-6 py-3 text-[15px] leading-[1.2]",
  more: "min-h-[46px] px-5 py-3 text-[14.5px] leading-[1.2]",
  nav: "min-h-11 px-5 py-[11px] text-[14.5px] leading-[1.6]",
  lg: "min-h-[54px] px-7 py-4 text-base leading-[1.6]",
  xl: "min-h-[58px] px-8 py-[18px] text-[17px] leading-[1.6]",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className = "") {
  return cx(base, variantClasses[variant], sizeClasses[size], className);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function Button({ variant = "primary", size = "md", className, ...props }: ButtonProps) {
  return <button className={buttonClasses(variant, size, className)} {...props} />;
}

interface LinkButtonProps {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
}

export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
}: LinkButtonProps) {
  return (
    <Link href={href} className={buttonClasses(variant, size, className)}>
      {children}
    </Link>
  );
}
