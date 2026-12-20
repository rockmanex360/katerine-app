"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

/** Redirects to the auth-gate page when signed out, carrying the current route back as `next`. */
export function useRequireAuth(reason: string) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!user) router.replace(`/auth?next=${encodeURIComponent(pathname)}&reason=${reason}`);
  }, [user, router, pathname, reason]);

  return user;
}
