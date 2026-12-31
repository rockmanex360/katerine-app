"use client";

import { Suspense, useState } from "react";
import type { FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { login, register } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { useAuthStore } from "@/store/authStore";
import { Card } from "@/components/ui/Card";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Label } from "@/components/ui/Label";
import { TextInput } from "@/components/ui/TextInput";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/layout/Container";

const GATE_MESSAGES: Record<string, string> = {
  orders: "Sign in to see your orders.",
  addresses: "Sign in to manage addresses.",
};

export default function AuthPage() {
  return (
    <Suspense fallback={null}>
      <AuthForm />
    </Suspense>
  );
}

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/";
  const reason = searchParams.get("reason");
  const gateMessage = reason ? GATE_MESSAGES[reason] : null;

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const setSession = useAuthStore((s) => s.setSession);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res =
        mode === "login" ? await login({ email, password }) : await register({ email, password, name });
      setSession(res.token, res.user);
      router.push(next);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Container size="auth" className="flex flex-col items-center py-20">
      <Card className="flex w-full flex-col gap-5 px-9 py-[34px]">
        <h1 className="text-ink">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>

        {gateMessage && (
          <p className="rounded-field bg-plan-everyday-tint px-[13px] py-[9px] text-[12.5px] font-semibold text-plan-everyday-text">
            {gateMessage}
          </p>
        )}

        <SegmentedControl
          label="Account"
          options={[
            { value: "login", label: "Log in" },
            { value: "register", label: "Register" },
          ]}
          value={mode}
          onChange={(v) => setMode(v as "login" | "register")}
        />

        <form onSubmit={handleSubmit} autoComplete="off" className="flex flex-col gap-4">
          {mode === "register" && (
            <div className="flex flex-col gap-1.5">
              <Label>Full name</Label>
              <TextInput
                autoComplete="off"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sari Wijaya"
                required
              />
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <Label>Email</Label>
            <TextInput
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Password</Label>
            <TextInput
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={8}
            />
          </div>

          {error && <p className="text-[12.5px] font-semibold text-danger">{error}</p>}

          <Button type="submit" variant="primary" size="form" disabled={submitting}>
            {submitting ? "…" : mode === "login" ? "Log in" : "Register"}
          </Button>
        </form>

        <p className="text-center text-[11.5px] text-ink-muted">
          You stay signed in on this device.
        </p>
      </Card>
    </Container>
  );
}
