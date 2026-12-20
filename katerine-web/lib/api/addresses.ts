import { apiFetch } from "./client";
import type { Address, CreateAddressRequest, UpdateAddressRequest } from "@/lib/types";

export function getMyAddresses(): Promise<Address[]> {
  return apiFetch<Address[]>("/me/addresses");
}

export function createAddress(body: CreateAddressRequest): Promise<Address> {
  return apiFetch<Address>("/me/addresses", { method: "POST", body });
}

export function updateAddress(id: string, body: UpdateAddressRequest): Promise<Address> {
  return apiFetch<Address>(`/me/addresses/${id}`, { method: "PATCH", body });
}

export function deleteAddress(id: string): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>(`/me/addresses/${id}`, { method: "DELETE" });
}
