import { apiFetch } from "./client";
import type { MenuItem } from "@/lib/types";

export function getMenu(category?: string): Promise<MenuItem[]> {
  const query = category ? `?category=${encodeURIComponent(category)}` : "";
  return apiFetch<MenuItem[]>(`/menu${query}`, { anonymous: true });
}

export function getMenuItem(id: string): Promise<MenuItem> {
  return apiFetch<MenuItem>(`/menu/${id}`, { anonymous: true });
}
