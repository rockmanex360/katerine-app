import { apiFetch } from "./client";
import type { Addon } from "@/lib/types";

export function getAddons(): Promise<Addon[]> {
  return apiFetch<Addon[]>("/addons", { anonymous: true });
}
