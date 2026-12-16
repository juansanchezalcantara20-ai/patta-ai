/** Original ReMotion AI mark: a motion arc around a three-joint limb. */
export function Logo({ size = 32, withText = true }: { size?: number; withText?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="ReMotion AI">
        <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2dd4bf" /><stop offset="1" stopColor="#0ea5e9" /></linearGradient></defs>
        <rect width="64" height="64" rx="15" fill="#0b1e3a" />
        <path d="M14 44a18 18 0 1 1 30 4" fill="none" stroke="url(#lg)" strokeWidth="5" strokeLinecap="round" />
        <path d="M26 18 30 34 46 46" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="26" cy="18" r="4" fill="#2dd4bf" /><circle cx="30" cy="34" r="4" fill="#fff" /><circle cx="46" cy="46" r="4" fill="#2dd4bf" />
      </svg>
      {withText && <span className="text-lg font-bold tracking-tight">ReMotion <span className="text-accent">AI</span></span>}
    </span>
  );
}
