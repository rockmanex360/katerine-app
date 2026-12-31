"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useOrderStore } from "@/store/orderStore";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/lib/cx";

const NAV = [
  { href: "/menu", label: "Menu" },
  { href: "/order", label: "Order builder" },
  { href: "/account/orders", label: "My orders" },
];

function isActive(pathname: string, href: string) {
  return pathname.startsWith(href);
}

export function Header() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const authLogout = useAuthStore((s) => s.logout);
  // The draft (picks, placed orders) is per tab, not per user: clear it so the next sign-in starts clean.
  const logout = () => {
    useOrderStore.getState().reset();
    authLogout();
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const firstName = user?.name.trim().split(/\s+/)[0];

  return (
    <header
      className="sticky top-0 z-50 border-b border-line bg-surface"
      onKeyDown={(e) => e.key === "Escape" && setMenuOpen(false)}
    >
      <div className="flex h-16 items-center gap-3 px-5 md:gap-7 md:px-6">
        <Link href="/" aria-label="Katerine home" className="flex shrink-0 items-center gap-2.5">
          <span className="font-display flex h-8 w-8 items-center justify-center rounded-segment bg-brand text-base font-extrabold text-canvas">
            K
          </span>
          <span className="font-display text-[19px] font-bold text-ink">Katerine</span>
        </Link>

        <nav aria-label="Main" className="mr-auto hidden h-full items-stretch gap-[26px] md:flex">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex items-center text-[14.5px] transition-colors",
                  active
                    ? "font-semibold text-brand shadow-[inset_0_-2px_0_var(--color-brand)]"
                    : "font-medium text-ink-soft hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          {user ? (
            <>
              <Link
                href="/account/orders"
                className="flex min-h-11 items-center gap-2.5 rounded-pill pr-2 text-sm font-semibold text-ink"
              >
                <Avatar name={user.name} size={34} />
                {firstName}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="hidden min-h-11 rounded-pill px-3 text-[13px] text-ink-muted hover:text-ink md:block"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              href="/auth"
              className="flex min-h-11 items-center rounded-pill px-3 text-sm font-semibold text-ink"
            >
              Sign in
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            className="press flex h-11 w-11 items-center justify-center rounded-control text-ink md:hidden"
          >
            <Icon name={menuOpen ? "close" : "menu"} size={22} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-line bg-surface md:hidden">
          <div className="flex flex-col px-5 py-2">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "flex min-h-11 items-center text-[15px]",
                    active ? "font-semibold text-brand" : "font-medium text-ink-soft",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            {user && (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMenuOpen(false);
                }}
                className="flex min-h-11 items-center text-[15px] text-ink-muted"
              >
                Sign out
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
