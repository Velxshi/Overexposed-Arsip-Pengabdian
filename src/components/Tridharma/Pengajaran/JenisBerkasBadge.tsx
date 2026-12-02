export default function JenisBerkasBadge({ jenis }: { jenis: string }) {
  return (
    <span className="inline-block whitespace-nowrap rounded-md bg-[var(--color-tint-sky)] px-2.5 py-0.5 text-[11px] font-semibold leading-4 text-[var(--color-primary-strong)]">
      {jenis}
    </span>
  );
}