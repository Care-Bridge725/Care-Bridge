export default function EducationalBanner() {
  return (
    <div className="no-print w-full bg-[var(--warning-soft)] border-b border-[var(--border)] px-4 py-2 flex items-center justify-center gap-2 text-xs font-medium text-[var(--text-muted)] z-50">
      <span className="material-symbols-outlined text-[16px] text-[var(--primary)]">info</span>
      <span>Educational project — not for real medical use.</span>
    </div>
  );
}
