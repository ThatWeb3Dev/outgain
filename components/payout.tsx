import { payoutFor, usd, type GameMode } from '@/lib/game';

export function PayoutPreview({ stake, mode = 'classic', tone = 'light' }: { stake: number; mode?: GameMode; tone?: 'light' | 'dark' }) {
  const p = payoutFor(stake, mode);
  const muted = tone === 'dark' ? 'text-paper/70' : 'text-slate';
  const strong = tone === 'dark' ? 'text-paper' : 'text-ink';
  return (
    <div>
      <div className={`flex items-center gap-2 text-[15px] ${muted}`}>
        You may win
        {mode === 'mayhem' && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-white">Mayhem</span>}
      </div>
      <div className="text-[52px] font-medium leading-none tracking-[-0.04em] tabular-nums">
        {usd(p.win)} <span className="text-[20px] font-medium tracking-normal">USDC</span>
      </div>
      <dl className={`mt-4 space-y-1.5 text-[14px] ${muted}`}>
        {mode === 'mayhem' ? (
          <>
            <div className="flex justify-between gap-4"><dt>Win</dt><dd className="tabular-nums">{usd(stake)} × 1.8 = <b className={strong}>{usd(p.win)}</b></dd></div>
            <div className="flex justify-between gap-4"><dt>Lose</dt><dd className="tabular-nums">Nothing comes back = <b className="text-loss">{usd(0)}</b></dd></div>
          </>
        ) : (
          <>
            <div className="flex justify-between gap-4"><dt>Win</dt><dd className="tabular-nums">{usd(stake)} + 80% × {usd(p.atRisk)} = <b className={strong}>{usd(p.win)}</b></dd></div>
            <div className="flex justify-between gap-4"><dt>Lose</dt><dd className="tabular-nums">50% of {usd(stake)} comes back = <b className={strong}>{usd(p.lose)}</b></dd></div>
          </>
        )}
      </dl>
    </div>
  );
}
