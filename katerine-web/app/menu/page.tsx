import { Suspense } from "react";
import { Container } from "@/components/layout/Container";
import { LinkButton } from "@/components/ui/Button";
import { MenuView } from "@/components/menu/MenuView";
import { MenuSkeleton } from "@/components/menu/MenuSkeleton";

export default function MenuPage() {
  return (
    <Container className="flex flex-col gap-7 pt-9 pb-[72px] leading-[1.55]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-ink tracking-[-0.025em] [word-spacing:normal]">This week’s menu</h1>
          <p className="text-[15px] text-ink-subtle">A new dish every day, across four cuisines.</p>
        </div>
        <LinkButton href="/order" size="cta">
          Start a plan
        </LinkButton>
      </div>

      <Suspense fallback={<MenuSkeleton />}>
        <MenuView />
      </Suspense>
    </Container>
  );
}
