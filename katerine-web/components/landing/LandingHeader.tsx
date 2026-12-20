"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { Icon } from "@/components/ui/Icon";
import { buttonClasses } from "@/components/ui/Button";

export function LandingHeader({ showWeek }: { showWeek: boolean }) {
  const user = useAuthStore((s) => s.user);
  const [open, setOpen] = useState(false);

  const links = [
    ...(showWeek ? [{ href: "#menu", label: "This week" }] : []),
    { href: "#app", label: "How it works" },
    { href: "#plans", label: "Plans" },
    { href: "#office", label: "For offices" },
  ];

  return (
    <header
      className="sticky top-0 z-50 border-b border-line bg-canvas"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <div className="mx-auto flex max-w-[1288px] items-center gap-3 px-6 py-2.5 md:gap-7 md:py-3.5">
        <a
          href="#top"
          aria-label="Katerine home"
          className="mr-auto flex min-h-11 items-center gap-2.5 text-ink"
          onClick={() => setOpen(false)}
        >
          <span className="font-display flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-brand text-[17px] font-extrabold text-canvas">
            K
          </span>
          <span className="font-display text-xl font-extrabold tracking-[-0.02em]">Katerine</span>
        </a>

        <nav aria-label="Main" className="hidden gap-[26px] text-[14.5px] font-medium md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="py-2.5 text-ink hover:text-brand-hover">
              {l.label}
            </a>
          ))}
        </nav>

        {user && (
          <Link
            href="/account/orders"
            className="hidden min-h-11 items-center px-1 text-[14.5px] font-semibold text-brand hover:text-brand-hover md:flex"
          >
            My orders
          </Link>
        )}
        <Link href="/order" className={buttonClasses("primary", "nav")}>
          Start a plan
        </Link>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
          aria-expanded={open}
          aria-controls="landing-mobile-nav"
          className="press flex h-11 w-11 items-center justify-center rounded-control text-ink md:hidden"
        >
          <Icon name={open ? "close" : "menu"} size={22} />
        </button>
      </div>

      {open && (
        <nav
          id="landing-mobile-nav"
          aria-label="Mobile"
          className="animate-reveal border-t border-line bg-canvas md:hidden"
        >
          <div className="flex flex-col px-6 pt-2 pb-4">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center text-[15px] font-medium text-ink"
              >
                {l.label}
              </a>
            ))}
            {user && (
              <Link href="/account/orders" className="flex min-h-11 items-center text-[15px] font-semibold text-brand">
                My orders
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
