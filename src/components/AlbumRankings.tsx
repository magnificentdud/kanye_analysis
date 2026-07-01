'use client';

import type { AlbumStats } from '@/lib/heatmap-stats';

interface Props {
  albums: AlbumStats[];
  onSelectAlbum?: (albumId: string) => void;
  highlightedId?: string | null;
}

export function AlbumRankings({ albums, onSelectAlbum, highlightedId }: Props) {
  const topAvg = [...albums].sort((a, b) => b.avg - a.avg).slice(0, 6);
  const topMomentum = [...albums].sort((a, b) => b.momentum - a.momentum).slice(0, 4);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <RankingCard title="Most popular (avg)" subtitle="Highest sustained heat across the selected period">
        {topAvg.map((a, i) => (
          <BarRow
            key={a.albumId}
            rank={i + 1}
            label={a.albumName}
            value={a.avg}
            max={100}
            sub={`peak ${a.peak} · ${a.peakDate.slice(0, 7)}`}
            active={highlightedId === a.albumId}
            onClick={() => onSelectAlbum?.(a.albumId)}
          />
        ))}
      </RankingCard>

      <RankingCard title="Popping off lately" subtitle="Biggest 8-week momentum swing">
        {topMomentum.map((a, i) => (
          <BarRow
            key={a.albumId}
            rank={i + 1}
            label={a.albumName}
            value={Math.max(0, a.momentum + 50)}
            max={100}
            sub={`${a.momentum >= 0 ? '+' : ''}${a.momentum} vs prior 8 wks`}
            active={highlightedId === a.albumId}
            onClick={() => onSelectAlbum?.(a.albumId)}
            accent={a.momentum > 0 ? 'amber' : 'zinc'}
          />
        ))}
      </RankingCard>
    </div>
  );
}

function RankingCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
      <h2 className="text-sm font-semibold text-zinc-200">{title}</h2>
      <p className="mb-3 text-[11px] text-zinc-500">{subtitle}</p>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function BarRow({
  rank,
  label,
  value,
  max,
  sub,
  active,
  onClick,
  accent = 'rose',
}: {
  rank: number;
  label: string;
  value: number;
  max: number;
  sub: string;
  active?: boolean;
  onClick?: () => void;
  accent?: 'rose' | 'amber' | 'zinc';
}) {
  const pct = Math.min(100, (value / max) * 100);
  const barColor =
    accent === 'amber' ? 'bg-amber-500' : accent === 'zinc' ? 'bg-zinc-600' : 'bg-rose-500';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-lg px-2 py-1.5 text-left transition ${
        active ? 'bg-zinc-800 ring-1 ring-rose-500/50' : 'hover:bg-zinc-900'
      }`}
    >
      <div className="flex items-center gap-2">
        <span className="w-4 text-[10px] text-zinc-600">{rank}</span>
        <span className="flex-1 truncate text-xs text-zinc-300">{label}</span>
        <span className="text-xs font-medium text-zinc-400">{Math.round(value)}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-800">
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-0.5 pl-6 text-[10px] text-zinc-600">{sub}</p>
    </button>
  );
}
