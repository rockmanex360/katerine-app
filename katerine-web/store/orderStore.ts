import { create } from "zustand";
import type { DeliveryWindow, MenuItem, OrderMode } from "@/lib/types";

export interface OrderPersonSelection {
  id: string;
  personLabel: string;
  menuItemId: string;
  addonIds: string[];
  /** Always 1 for SUBSCRIPTION rows; the editable pack count for BULK's single row. */
  quantity: number;
}

export interface OrderSlot {
  deliveryDate: string;
  isSkipped: boolean;
  selections: OrderPersonSelection[];
}

const DEFAULT_PEOPLE_PER_DAY = 2;
export const MIN_BULK_QUANTITY = 20;

function makeSelection(
  index: number,
  mains: MenuItem[],
  overrides: Partial<OrderPersonSelection> = {},
): OrderPersonSelection {
  const rotated = mains.length > 0 ? mains[index % mains.length] : undefined;
  return {
    id: crypto.randomUUID(),
    personLabel: `Person ${index + 1}`,
    menuItemId: rotated?.id ?? "",
    addonIds: [],
    quantity: 1,
    ...overrides,
  };
}

interface OrderState {
  mode: OrderMode;
  presetId: string | null;
  presetDiscountPercent: number;
  startDate: string | null;
  deliveryAddressId: string | null;
  deliveryWindow: DeliveryWindow | null;
  slots: OrderSlot[];

  setPreset: (presetId: string, mode: OrderMode, discountPercent: number) => void;
  setStartDate: (date: string) => void;
  /** Builds fresh slots from preview-schedule's dates, seeding default people/meal from `mains`. */
  initSlots: (dates: string[], mains: MenuItem[]) => void;
  toggleSkip: (slotIndex: number) => void;
  addPerson: (slotIndex: number, mains: MenuItem[]) => void;
  removePerson: (slotIndex: number, selectionId: string) => void;
  updatePersonLabel: (slotIndex: number, selectionId: string, label: string) => void;
  updatePersonMeal: (slotIndex: number, selectionId: string, menuItemId: string) => void;
  randomizeMeal: (slotIndex: number, selectionId: string, mains: MenuItem[]) => void;
  toggleAddon: (slotIndex: number, selectionId: string, addonId: string) => void;
  setBulkQuantity: (quantity: number) => void;
  setDeliveryAddressId: (id: string) => void;
  setDeliveryWindow: (window: DeliveryWindow) => void;
  reset: () => void;
}

const initialState = {
  mode: "SUBSCRIPTION" as OrderMode,
  presetId: null as string | null,
  presetDiscountPercent: 0,
  startDate: null as string | null,
  deliveryAddressId: null as string | null,
  deliveryWindow: null as DeliveryWindow | null,
  slots: [] as OrderSlot[],
};

export const useOrderStore = create<OrderState>((set) => ({
  ...initialState,

  setPreset: (presetId, mode, discountPercent) =>
    set({ presetId, mode, presetDiscountPercent: discountPercent, slots: [], startDate: null }),

  setStartDate: (date) => set({ startDate: date }),

  initSlots: (dates, mains) =>
    set((state) => ({
      slots: dates.map((deliveryDate) =>
        state.mode === "BULK"
          ? {
              deliveryDate,
              isSkipped: false,
              selections: [makeSelection(0, mains, { personLabel: "", quantity: MIN_BULK_QUANTITY })],
            }
          : {
              deliveryDate,
              isSkipped: false,
              selections: Array.from({ length: DEFAULT_PEOPLE_PER_DAY }, (_, i) =>
                makeSelection(i, mains),
              ),
            },
      ),
    })),

  toggleSkip: (slotIndex) =>
    set((state) => ({
      slots: state.slots.map((slot, i) =>
        i === slotIndex ? { ...slot, isSkipped: !slot.isSkipped } : slot,
      ),
    })),

  addPerson: (slotIndex, mains) =>
    set((state) => ({
      slots: state.slots.map((slot, i) =>
        i === slotIndex
          ? { ...slot, selections: [...slot.selections, makeSelection(slot.selections.length, mains)] }
          : slot,
      ),
    })),

  removePerson: (slotIndex, selectionId) =>
    set((state) => ({
      slots: state.slots.map((slot, i) =>
        i === slotIndex
          ? { ...slot, selections: slot.selections.filter((s) => s.id !== selectionId) }
          : slot,
      ),
    })),

  updatePersonLabel: (slotIndex, selectionId, label) =>
    set((state) => ({
      slots: state.slots.map((slot, i) =>
        i === slotIndex
          ? {
              ...slot,
              selections: slot.selections.map((s) =>
                s.id === selectionId ? { ...s, personLabel: label } : s,
              ),
            }
          : slot,
      ),
    })),

  updatePersonMeal: (slotIndex, selectionId, menuItemId) =>
    set((state) => ({
      slots: state.slots.map((slot, i) =>
        i === slotIndex
          ? {
              ...slot,
              selections: slot.selections.map((s) =>
                s.id === selectionId ? { ...s, menuItemId } : s,
              ),
            }
          : slot,
      ),
    })),

  randomizeMeal: (slotIndex, selectionId, mains) =>
    set((state) => {
      if (mains.length === 0) return state;
      return {
        slots: state.slots.map((slot, i) =>
          i === slotIndex
            ? {
                ...slot,
                selections: slot.selections.map((s) => {
                  if (s.id !== selectionId) return s;
                  const choices = mains.filter((m) => m.id !== s.menuItemId);
                  const pool = choices.length > 0 ? choices : mains;
                  const pick = pool[Math.floor(Math.random() * pool.length)];
                  return { ...s, menuItemId: pick.id };
                }),
              }
            : slot,
        ),
      };
    }),

  toggleAddon: (slotIndex, selectionId, addonId) =>
    set((state) => ({
      slots: state.slots.map((slot, i) =>
        i === slotIndex
          ? {
              ...slot,
              selections: slot.selections.map((s) =>
                s.id === selectionId
                  ? {
                      ...s,
                      addonIds: s.addonIds.includes(addonId)
                        ? s.addonIds.filter((id) => id !== addonId)
                        : [...s.addonIds, addonId],
                    }
                  : s,
              ),
            }
          : slot,
      ),
    })),

  setBulkQuantity: (quantity) =>
    set((state) => ({
      slots: state.slots.map((slot) => ({
        ...slot,
        selections: slot.selections.map((s, i) => (i === 0 ? { ...s, quantity } : s)),
      })),
    })),

  setDeliveryAddressId: (id) => set({ deliveryAddressId: id }),
  setDeliveryWindow: (window) => set({ deliveryWindow: window }),

  reset: () => set(initialState),
}));
