import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { DeliveryWindow, MealPeriod } from "@/lib/types";

export type Period = MealPeriod;
export type TrackKey = `${string}:${Period}`;
export type PaymentMethod = "QRIS" | "BANK" | "CARD";

export interface Person {
  id: string;
  label: string;
  periods: Period[];
}

export const trackKey = (personId: string, period: Period): TrackKey => `${personId}:${period}`;
const periodOf = (key: TrackKey) => key.split(":")[1] as Period;

const relabel = (people: Person[]): Person[] => people.map((p, i) => ({ ...p, label: `Person ${i + 1}` }));
const blank = (n: number): (string | null)[] => Array.from({ length: n }, () => null);

interface OrderDraft {
  presetId: string | null;
  discountPercent: number;
  startDate: string | null;
  /** From preview-schedule; its length is the plan length. */
  dates: string[];
  people: Person[];
  /** menuItemId per delivery date, per (person, period). */
  picks: Record<string, (string | null)[]>;
  /** Only read for people after the first. Missing means on. */
  sameAsFirst: Record<string, boolean>;
  /** personId -> add-on ids, applied on every delivery day. */
  addons: Record<string, string[]>;
  deliveryAddressId: string | null;
  windows: Partial<Record<Period, DeliveryWindow>>;
  paymentMethod: PaymentMethod;
  /** Orders already created at Pay, per meal period, so a retry never duplicates them. `sig` is the request they were made from. */
  placed: Partial<Record<Period, { orderId: string; sig: string; paid: boolean }>>;
}

interface OrderActions {
  setPreset: (presetId: string, discountPercent: number) => void;
  setSchedule: (startDate: string, dates: string[]) => void;
  addPerson: () => void;
  removePerson: (personId: string) => void;
  togglePeriod: (personId: string, period: Period) => void;
  /** Puts the dish on the first empty day. */
  addPick: (track: TrackKey, menuItemId: string) => void;
  clearPick: (track: TrackKey, index: number) => void;
  /** Fills the empty days with random dishes from `pool`. */
  fillRandom: (track: TrackKey, pool: string[]) => void;
  setSameAsFirst: (track: TrackKey, on: boolean) => void;
  toggleAddon: (personId: string, addonId: string) => void;
  clearAddons: () => void;
  setAddress: (id: string) => void;
  setWindow: (period: Period, window: DeliveryWindow) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setPlaced: (period: Period, entry: OrderDraft["placed"][Period]) => void;
  reset: () => void;
}

const initial: OrderDraft = {
  presetId: null,
  discountPercent: 0,
  startDate: null,
  dates: [],
  people: [{ id: "p1", label: "Person 1", periods: ["DINNER"] }],
  picks: {},
  sameAsFirst: {},
  addons: {},
  deliveryAddressId: null,
  windows: {},
  paymentMethod: "QRIS",
  placed: {},
};

export const useOrderStore = create<OrderDraft & OrderActions>()(
  persist(
    (set) => ({
      ...initial,

      // A different plan length changes the schedule, so the dates are rebuilt by the caller.
      setPreset: (presetId, discountPercent) => set({ presetId, discountPercent }),

      setSchedule: (startDate, dates) =>
        set((s) => ({
          startDate,
          dates,
          picks: Object.fromEntries(
            Object.entries(s.picks).map(([k, arr]) => [k, [...arr, ...blank(dates.length)].slice(0, dates.length)]),
          ),
        })),

      addPerson: () =>
        set((s) =>
          s.people.length >= 6
            ? s
            : { people: relabel([...s.people, { id: crypto.randomUUID(), label: "", periods: ["DINNER"] }]) },
        ),

      removePerson: (personId) =>
        set((s) => {
          if (s.people.length < 2 || s.people[0].id === personId) return s;
          const keep = (k: string) => !k.startsWith(`${personId}:`);
          return {
            people: relabel(s.people.filter((p) => p.id !== personId)),
            picks: Object.fromEntries(Object.entries(s.picks).filter(([k]) => keep(k))),
            sameAsFirst: Object.fromEntries(Object.entries(s.sameAsFirst).filter(([k]) => keep(k))),
            addons: Object.fromEntries(Object.entries(s.addons).filter(([k]) => k !== personId)),
          };
        }),

      togglePeriod: (personId, period) =>
        set((s) => ({
          people: s.people.map((p) =>
            p.id !== personId
              ? p
              : {
                  ...p,
                  periods: p.periods.includes(period)
                    ? p.periods.filter((x) => x !== period)
                    : (["LUNCH", "DINNER"] as Period[]).filter((x) => x === period || p.periods.includes(x)),
                },
          ),
        })),

      addPick: (track, menuItemId) =>
        set((s) => {
          const arr = [...(s.picks[track] ?? blank(s.dates.length))];
          const at = arr.indexOf(null);
          if (at < 0) return s;
          arr[at] = menuItemId;
          return { picks: { ...s.picks, [track]: arr } };
        }),

      clearPick: (track, index) =>
        set((s) => {
          const arr = [...(s.picks[track] ?? blank(s.dates.length))];
          arr[index] = null;
          return { picks: { ...s.picks, [track]: arr } };
        }),

      fillRandom: (track, pool) =>
        set((s) => {
          if (pool.length === 0) return s;
          const arr = (s.picks[track] ?? blank(s.dates.length)).map(
            (v) => v ?? pool[Math.floor(Math.random() * pool.length)],
          );
          return { picks: { ...s.picks, [track]: arr } };
        }),

      setSameAsFirst: (track, on) =>
        set((s) => {
          if (on) return { sameAsFirst: { ...s.sameAsFirst, [track]: true } };
          // Off starts from a copy of Person 1's current picks.
          const firstTrack = trackKey(s.people[0].id, periodOf(track));
          return {
            sameAsFirst: { ...s.sameAsFirst, [track]: false },
            picks: { ...s.picks, [track]: [...(s.picks[firstTrack] ?? blank(s.dates.length))] },
          };
        }),

      toggleAddon: (personId, addonId) =>
        set((s) => {
          const cur = s.addons[personId] ?? [];
          return {
            addons: {
              ...s.addons,
              [personId]: cur.includes(addonId) ? cur.filter((id) => id !== addonId) : [...cur, addonId],
            },
          };
        }),

      clearAddons: () => set({ addons: {} }),
      setAddress: (id) => set({ deliveryAddressId: id }),
      setWindow: (period, window) => set((s) => ({ windows: { ...s.windows, [period]: window } })),
      setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
      setPlaced: (period, entry) => set((s) => ({ placed: { ...s.placed, [period]: entry } })),
      reset: () => set(initial),
    }),
    {
      name: "katerine-order-draft",
      storage: createJSONStorage(() => sessionStorage),
      // Rehydrated by the order layout after mount, so the server and first client render agree.
      skipHydration: true,
    },
  ),
);

export type OrderState = OrderDraft & OrderActions;
