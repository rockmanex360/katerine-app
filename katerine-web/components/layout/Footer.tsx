import Link from "next/link";
import { Container } from "./Container";

export function Footer() {
  return (
    <footer className="border-t border-ink-07">
      <Container className="flex flex-wrap items-center justify-between gap-4 py-7">
        <div className="flex items-center gap-2">
          <span className="flex h-[22px] w-[22px] items-center justify-center rounded-[6px] bg-sage text-[11px] font-extrabold text-sage-ink">
            K
          </span>
          <span className="text-[13.5px] font-bold text-ink">Katerine</span>
          <span className="text-[12.5px] text-ink-faint">· Catering, on schedule.</span>
        </div>
        <div className="flex flex-wrap items-center gap-[22px] text-[12.5px] text-ink-muted">
          <span>Jakarta · Mon–Fri</span>
          <span>hello@katerine.id</span>
          <span>+62 21 5550 190</span>
          <Link href="/admin" className="hover:text-ink">
            Admin →
          </Link>
        </div>
      </Container>
    </footer>
  );
}
