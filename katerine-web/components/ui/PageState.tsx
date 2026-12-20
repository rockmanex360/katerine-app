import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

export function PageLoading({ label = "Loading…" }: { label?: string }) {
  return <div className="px-8 py-24 text-center text-[14.5px] text-ink-muted">{label}</div>;
}

export function PageError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="mx-8 my-24 flex flex-col items-center gap-4 rounded-control border border-danger/20 bg-danger-tint px-5 py-4 text-center text-[13.5px] text-danger"
    >
      <p>{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function PageEmpty({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-20 text-center">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        <p className="text-[14.5px] text-ink-muted">{message}</p>
      </div>
      {action}
    </div>
  );
}
