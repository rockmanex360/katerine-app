"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { PageLoading } from "@/components/ui/PageState";
import { STEPS, Stepper } from "@/components/order/Stepper";
import { allTracksFull, periodsInUse, planValid } from "@/lib/pricing";
import { useAuthStore } from "@/store/authStore";
import { useOrderStore } from "@/store/orderStore";

const ACCOUNT = 3;
const DELIVERY = 4;

export default function StepsLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [hydrated, setHydrated] = useState(false);
  const user = useAuthStore((s) => s.user);
  const authReady = useAuthStore((s) => s.hydrated);
  const draft = useOrderStore();

  // The draft lives in sessionStorage; read it after mount so the first render matches the server's.
  useEffect(() => {
    void Promise.resolve(useOrderStore.persist.rehydrate()).then(() => setHydrated(true));
  }, []);

  const current = Math.max(0, STEPS.findIndex((s) => s.href === pathname));

  // The furthest step the draft allows.
  const reachable = !planValid(draft)
    ? 0
    : !allTracksFull(draft)
      ? 1
      : !user
        ? ACCOUNT
        : !draft.deliveryAddressId || !periodsInUse(draft.people).every((p) => draft.windows[p])
          ? DELIVERY
          : 5;

  const redirectTo = current > reachable ? STEPS[reachable].href : current === ACCOUNT && user ? STEPS[DELIVERY].href : null;

  useEffect(() => {
    if (hydrated && authReady && redirectTo) router.replace(redirectTo);
  }, [hydrated, authReady, redirectTo, router]);

  return (
    <Container className="flex flex-col gap-5 py-9">
      <Stepper current={current} locked={user ? [ACCOUNT] : []} />
      {hydrated && authReady && !redirectTo ? children : <PageLoading />}
    </Container>
  );
}
