import { useAuthStore } from "@/store/authStore";
import { useOrderStore } from "@/store/orderStore";

export class ApiError extends Error {
  status: number;
  code: string;
  details: unknown[];

  constructor(status: number, code: string, message: string, details: unknown[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface ApiEnvelopeOk<T> {
  success: true;
  data: T;
}

interface ApiEnvelopeErr {
  success: false;
  error: { code: string; message: string; details?: unknown[] };
}

interface ApiFetchOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  /** Skip attaching the current session's Authorization header (public endpoints). */
  anonymous?: boolean;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { method = "GET", body, anonymous = false } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const token = anonymous ? null : useAuthStore.getState().token;
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // An expired or revoked session: sign out so the auth guards send the user to sign in.
  // Only when this request carried the token that is still current, so a stale request can't end a new session.
  // The order draft is per tab, so clear it too (same as the Header's Sign out) or the next user inherits it.
  if (res.status === 401 && token && useAuthStore.getState().token === token) {
    useOrderStore.getState().reset();
    useAuthStore.getState().logout();
  }

  const json = (await res.json().catch(() => null)) as
    | ApiEnvelopeOk<T>
    | ApiEnvelopeErr
    | null;

  if (!res.ok || !json || json.success === false) {
    const err = json && json.success === false ? json.error : null;
    throw new ApiError(
      res.status,
      err?.code ?? "UNKNOWN",
      err?.message ?? res.statusText,
      err?.details ?? [],
    );
  }

  return json.data;
}
