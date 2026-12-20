export function PageLoading({ label = "Loading…" }: { label?: string }) {
  return <div className="px-8 py-24 text-center text-[14.5px] text-ink-muted">{label}</div>;
}

export function PageError({ message }: { message: string }) {
  return (
    <div className="mx-8 my-24 rounded-control border border-danger/20 bg-danger-tint px-5 py-4 text-center text-[13.5px] text-danger">
      {message}
    </div>
  );
}
