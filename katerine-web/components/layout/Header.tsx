"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { Container } from "./Container";
import { LinkButton } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { cx } from "@/lib/cx";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/order", label: "Order Builder", requiresAuth: true },
  { href: "/account/orders", label: "My Orders", requiresAuth: true },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function Header() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [menuOpen, setMenuOpen] = useState(false);
  const visibleNav = NAV.filter((item) => !item.requiresAuth || user);

  return (
    <header className="sticky top-0 z-50 border-b border-ink-07 bg-cream/92 backdrop-blur-[8px]">
      <Container className="flex h-[66px] items-center gap-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-[30px] w-[30px] items-center justify-center rounded-sm bg-sage text-[15px] font-extrabold text-sage-ink">
            K
          </span>
          <span className="text-[19px] font-extrabold tracking-[-0.02em] text-ink">Katerine</span>
        </Link>

        <nav className="hidden flex-1 items-center gap-6 lg:flex">
          {visibleNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="relative py-1 text-sm font-semibold text-ink"
            >
              {item.label}
              {isActive(pathname, item.href) && (
                <span className="absolute right-0 -bottom-[1px] left-0 h-[3px] rounded-full bg-sage" />
              )}
            </Link>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-4 lg:flex">
          {user ? (
            <div className="flex items-center gap-2.5">
              <Avatar name={user.name} size={32} />
              <div className="leading-tight">
                <p className="text-[12.5px] font-bold text-ink">{user.name}</p>
                <button
                  type="button"
                  onClick={logout}
                  className="text-[11px] text-ink-muted hover:text-ink"
                >
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <LinkButton href="/auth" variant="secondary" size="header">
              Sign in
            </LinkButton>
          )}
          <LinkButton href="/menu" variant="primary" size="header">
            Start an Order
          </LinkButton>
        </div>

        <div className="ml-auto flex items-center gap-3 lg:hidden">
          <LinkButton href="/menu" variant="primary" size="header">
            Order
          </LinkButton>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-ink-14 text-ink"
          >
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
      </Container>

      {menuOpen && (
        <div className="border-t border-ink-07 bg-cream px-8 py-4 lg:hidden">
          <nav className="flex flex-col gap-3">
            {visibleNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={cx(
                  "text-sm font-semibold",
                  isActive(pathname, item.href) ? "text-sage-deep" : "text-ink",
                )}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-1 flex items-center justify-between border-t border-ink-06 pt-3">
              {user ? (
                <>
                  <span className="text-sm font-bold text-ink">{user.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMenuOpen(false);
                    }}
                    className="text-xs text-ink-muted hover:text-ink"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <Link
                  href="/auth"
                  onClick={() => setMenuOpen(false)}
                  className="text-sm font-semibold text-green-link hover:text-green-link-hover"
                >
                  Sign in
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
