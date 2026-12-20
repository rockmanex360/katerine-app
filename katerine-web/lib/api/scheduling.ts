import { apiFetch } from "./client";
import type { EarliestStartResponse, PreviewScheduleRequest, PreviewScheduleResponse } from "@/lib/types";

export function previewSchedule(
  body: PreviewScheduleRequest,
): Promise<PreviewScheduleResponse> {
  return apiFetch<PreviewScheduleResponse>("/orders/preview-schedule", {
    method: "POST",
    body,
    anonymous: true,
  });
}

export function getEarliestStart(): Promise<EarliestStartResponse> {
  return apiFetch<EarliestStartResponse>("/scheduling/earliest-start", { anonymous: true });
}
