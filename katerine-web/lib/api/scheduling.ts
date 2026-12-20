import { apiFetch } from "./client";
import type { PreviewScheduleRequest, PreviewScheduleResponse } from "@/lib/types";

export function previewSchedule(
  body: PreviewScheduleRequest,
): Promise<PreviewScheduleResponse> {
  return apiFetch<PreviewScheduleResponse>("/orders/preview-schedule", {
    method: "POST",
    body,
    anonymous: true,
  });
}
