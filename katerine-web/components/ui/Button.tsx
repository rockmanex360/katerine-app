import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";

type Variant = "primary" | "secondary";
type Size = "hero" | "header" | "form" | "md";

const base =
  "inline-flex items-center justify-center gap-2 font-bold transition-colors disabled:cursor-not-allowed disabled:bg-disabled-bg disabled:text-ink-faint disabled:border-transparent";

const variantClasses: Record<Variant, string> = {
  primary: "bg-sage text-sage-ink hover:bg-sage-hover",
  secondary: "bg-white text-ink font-semibold border border-ink-14 hover:border-sage",
};

const sizeClasses: Record<Size, string> = {
  hero: "rounded-lg px-[30px] py-4 text-[15.5px]",
  header: "rounded-md px-5 py-[11px] text-[13.5px]",
  form: "w-full rounded-md px-5 py-[15px] text-[15px]",
  md: "rounded-md px-5 py-2.5 text-sm",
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
