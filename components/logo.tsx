import Link from 'next/link';

/** Dot-matrix ring: the outgain mark. The single orange dot is "the one who pulled ahead". */
export function LogoMark({ size = 26 }: { size?: number }) {
  const dots: JSX.Element[] = [];
  const n = 7;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x - 3, dy = y - 3, d = Math.sqrt(dx * dx + dy * dy);
    if (d > 2.2 && d < 3.4) dots.push(<circle key={`${x}-${y}`} cx={2 + x * 4} cy={2 + y * 4} r={1.45} className="fill-ink" />);
  }
  dots.push(<circle key="c" cx={14} cy={14} r={2.4} className="fill-accent" />);
  return <svg viewBox="0 0 28 28" width={size} height={size} aria-hidden>{dots}</svg>;
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="Outgain home">
      <LogoMark />
      <span className="text-[19px] font-medium tracking-[-0.04em]">outgain</span>
    </Link>
  );
}
