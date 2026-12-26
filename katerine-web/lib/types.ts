export type Role = "CUSTOMER" | "ADMIN";
export type OrderMode = "SUBSCRIPTION" | "BULK" | "CUSTOM";
export type OrderStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";
export type SlotStatus =
  | "SCHEDULED"
  | "LOCKED"
  | "PACKED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "FAILED"
  | "SKIPPED";
export type PlanStatus = "ACTIVE" | "PAUSED" | "ENDED";
export type MealPeriod = "LUNCH" | "DINNER";
export type PlanGoal = "HIGH_PROTEIN" | "SLIMMING" | "PRENATAL" | "EVERYDAY";
export type Cuisine = "INDONESIAN" | "WESTERN" | "JAPANESE" | "CHINESE";
export type MenuCategory = "MAIN" | "SIDE" | "DRINK";

export interface CompanyProfile {
  id: string;
  name: string;
  tagline: string;
  description: string;
  benefits: { icon: string; title: string; text: string }[];
  pricing: { startingFromMinor: number; currency: string; note: string };
  address: {
    line1: string;
    city: string;
    province?: string;
    postalCode: string;
    country?: string;
    lat: number;
    lng: number;
  };
  contact: { email: string; phone: string; whatsapp: string };
  operatingDays: string[];
  leadTimeDays: number;
  /** Jakarta time, 24-hour HH:MM. */
  cutoffTime: string;
  photos: { kitchen: SitePhoto | null; officeLunch: SitePhoto | null };
}

export interface SitePhoto {
  src: string;
  srcSet: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: MenuCategory | string;
  cuisine: Cuisine | null;
  planGoal: PlanGoal | null;
  priceMinor: number;
  imageUrl: string | null;
  imageSrcSet: string | null;
  tags: string[];
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  isAvailable: boolean;
}

export interface Addon {
  id: string;
  name: string;
  priceMinor: number;
  category: string;
  isAvailable: boolean;
}

export interface BatchPreset {
  id: string;
  label: string;
  workingDays: number;
  discountPercent: number;
  minPacksPerSlot: number;
}

export interface Address {
  id: string;
  label: string;
  line1: string;
  city: string;
  postalCode: string;
  lat: number;
  lng: number;
  isDefault: boolean;
  companyId?: string | null;
  userId?: string | null;
}

export interface CreateAddressRequest {
  label: string;
  line1: string;
  city: string;
  postalCode: string;
  lat: number;
  lng: number;
  isDefault?: boolean;
}

export type UpdateAddressRequest = Partial<CreateAddressRequest>;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  phone?: string;
  companyName?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface Profile {
  id: string;
  email: string;
  name: string;
  role: Role;
  companyId: string | null;
  company: { id: string; name: string; addresses: Address[] } | null;
  createdAt: string;
}

export interface PreviewScheduleRequest {
  presetId: string;
  startDate: string;
}

export interface PreviewScheduleResponse {
  deliveryDates: string[];
}

export interface EarliestStartResponse {
  personal: string;
  office: string;
}

export interface DeliveryWindow {
  start: string;
  end: string;
}

export interface SelectionAddon {
  id: string;
  mealSelectionId: string;
  addonId: string;
  priceMinor: number;
}

export interface MealSelection {
  id: string;
  slotId: string;
  personLabel: string | null;
  quantity: number;
  menuItemId: string;
  menuItemPriceMinor: number;
  addons: SelectionAddon[];
}

export interface DeliverySlot {
  id: string;
  orderId: string;
  deliveryDate: string;
  status: SlotStatus;
  isSkipped: boolean;
  /** ISO instant when this day locks. Decided by the server. */
  locksAt: string;
  /** Whether the customer can still change this day. Decided by the server. */
  isEditable: boolean;
  mealSelections: MealSelection[];
}

export interface Order {
  id: string;
  userId: string;
  companyId: string | null;
  mode: OrderMode;
  mealPeriod: MealPeriod;
  planGoal: PlanGoal | null;
  startDate: string;
  planStatus: PlanStatus;
  presetId: string | null;
  preset: { id: string; label: string; discountPercent: number } | null;
  deliveryAddressId: string;
  deliveryStart: string;
  deliveryEnd: string;
  status: OrderStatus;
  currency: string;
  subtotalMinor: number;
  discountMinor: number;
  totalMinor: number;
  createdAt: string;
  slots: DeliverySlot[];
}

export interface CreateSelectionRequest {
  personLabel?: string;
  quantity: number;
  menuItemId: string;
  addonIds: string[];
}

export interface CreateSlotRequest {
  deliveryDate: string;
  isSkipped?: boolean;
  mealSelections: CreateSelectionRequest[];
}

export interface CreateOrderRequest {
  mode: OrderMode;
  mealPeriod?: MealPeriod;
  planGoal?: PlanGoal;
  presetId?: string;
  deliveryAddressId: string;
  deliveryWindow: DeliveryWindow;
  deliverySlots: CreateSlotRequest[];
}

export interface UpdateSlotRequest {
  isSkipped?: boolean;
  mealSelections?: CreateSelectionRequest[];
}
