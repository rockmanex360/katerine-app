import { apiFetch } from "./client";
import type { AuthResponse, LoginRequest, Profile, RegisterRequest } from "@/lib/types";

export function register(body: RegisterRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/register", { method: "POST", body, anonymous: true });
}

export function checkEmail(email: string): Promise<{ exists: boolean }> {
  return apiFetch<{ exists: boolean }>("/auth/check-email", { method: "POST", body: { email }, anonymous: true });
}

export function login(body: LoginRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/login", { method: "POST", body, anonymous: true });
}

export function getMe(): Promise<Profile> {
  return apiFetch<Profile>("/me");
}
