"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { checkEmail, login, register } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { useAuthStore } from "@/store/authStore";
import { Panel } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/Label";
import { TextInput } from "@/components/ui/TextInput";

type Stage = "email" | "new" | "existing";

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5">
      <Label className="text-[12.5px] text-ink">{label}</Label>
      <TextInput {...props} />
    </label>
  );
}

// Google sign-in is left out: there is no OAuth backend (see design/BUILD-NOTES.md).
export default function AccountPage() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [stage, setStage] = useState<Stage>("email");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (stage === "email") {
        const { exists } = await checkEmail(email);
        setStage(exists ? "existing" : "new");
      } else {
        const res =
          stage === "new"
            ? await register({ email, password, name, phone: phone.trim() || undefined })
            : await login({ email, password });
        setSession(res.token, res.user);
        router.replace("/order/delivery");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const copy = {
    email: { title: "Continue to checkout", text: "Your meal picks are saved.", cta: "Continue with email" },
    new: { title: "Create your account", text: `No account for ${email} yet.`, cta: "Create account and continue" },
    existing: { title: "Welcome back", text: email, cta: "Sign in and continue" },
  }[stage];

  return (
    <Panel className="mx-auto flex w-full max-w-[440px] flex-col gap-3.5 p-7">
      <h1 className="text-2xl leading-[1.26] text-ink">{copy.title}</h1>
      <p className="text-sm text-ink-muted">{copy.text}</p>
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        {stage === "email" && (
          <Field
            label="Email"
            autoFocus
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}
        {stage === "new" && (
          <>
            <Field
              label="Full name"
              autoFocus
              required
              autoComplete="name"
              placeholder="Sari Wulandari"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Field
              label="WhatsApp number"
              type="tel"
              maxLength={20}
              autoComplete="tel"
              placeholder="+62 812 0000 0000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </>
        )}
        {stage !== "email" && (
          <Field
            label="Password"
            autoFocus={stage === "existing"}
            type="password"
            required
            minLength={stage === "new" ? 8 : undefined}
            autoComplete={stage === "new" ? "new-password" : "current-password"}
            placeholder={stage === "new" ? "At least 8 characters" : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
        {error && (
          <p role="alert" className="text-[12.5px] font-semibold text-danger">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={busy}>
          {copy.cta}
        </Button>
        {stage !== "email" && (
          <button
            type="button"
            onClick={() => {
              setStage("email");
              setPassword("");
              setError(null);
            }}
            className="w-fit text-[13px] font-semibold text-brand hover:text-brand-hover"
          >
            Use a different email
          </button>
        )}
      </form>
    </Panel>
  );
}
