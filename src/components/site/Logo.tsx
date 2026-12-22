export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="14" className="fill-primary" />
      <path
        d="M14 40c10-2 17-8 22-20 2 9 7 14 14 16-8 1-13 4-17 10-3-5-9-7-19-6z"
        className="fill-primary-foreground"
      />
      <circle cx="41" cy="22" r="2.4" className="fill-ochre" />
    </svg>
  );
}
