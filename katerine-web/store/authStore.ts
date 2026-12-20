import { create } from "zustand";
import type { AuthUser } from "@/lib/types";

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  setSession: (token: string, user: AuthUser) => void;
  logout: () => void;
}

// Session lives in memory only (no persist middleware) — reloading the page
// signs the user out, per the design spec's "Session is kept in memory, not
// localStorage" footnote on the auth page.
export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  setSession: (token, user) => set({ token, user }),
  logout: () => set({ token: null, user: null }),
}));
