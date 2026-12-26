export function LandingFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1288px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-8 text-sm text-ink-muted">
        <span className="flex items-center gap-2.5 text-ink">
          <span
            aria-hidden="true"
            className="font-display flex h-[26px] w-[26px] items-center justify-center rounded-[8px] bg-brand text-[13px] font-extrabold text-canvas"
          >
            K
          </span>
          <strong className="font-display">Katerine</strong>
        </span>
        <span>
          Jakarta Selatan ·{" "}
          <a href="mailto:hello@katerine.id" className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-ink">
            hello@katerine.id
          </a>
        </span>
        <span>© {new Date().getFullYear()} Katerine</span>
        <span className="w-full text-[13px]">Photos are AI-generated for this demo.</span>
      </div>
    </footer>
  );
}
