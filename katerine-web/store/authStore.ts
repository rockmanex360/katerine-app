import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthUser } from "@/lib/types";

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  /** True once the persisted session has been read from localStorage (client only). */
  hydrated: boolean;
  setSession: (token: string, user: AuthUser) => void;
  logout: () => void;
}

// The session is kept in localStorage so it survives reloads until sign-out. It is rehydrated
// after mount (AuthHydrator) so the server and first client render agree; gate redirects on `hydrated`.
// ponytail: token in localStorage is readable by any XSS; move to an httpOnly cookie if that matters.
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      hydrated: false,
      setSession: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }), // persist writes the cleared state
    }),
    {
      name: "katerine-auth",
      partialize: (s) => ({ token: s.token, user: s.user }),
      skipHydration: true,
      onRehydrateStorage: () => () => useAuthStore.setState({ hydrated: true }),
    },
  ),
);
