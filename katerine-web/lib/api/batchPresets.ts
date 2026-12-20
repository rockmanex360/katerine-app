import { apiFetch } from "./client";
import type { BatchPreset } from "@/lib/types";

export function getBatchPresets(): Promise<BatchPreset[]> {
  return apiFetch<BatchPreset[]>("/batch-presets", { anonymous: true });
}
