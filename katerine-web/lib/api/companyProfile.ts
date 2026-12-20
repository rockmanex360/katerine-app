import { apiFetch } from "./client";
import type { CompanyProfile } from "@/lib/types";

export function getCompanyProfile(): Promise<CompanyProfile> {
  return apiFetch<CompanyProfile>("/company-profile", { anonymous: true });
}
