'use client';

import type { ColorMode } from '@/lib/heatmap-stats';
import { spikeIntensity } from '@/lib/heatmap-stats';

interface HeatmapCellProps {
  popularity: number | null;
  label: string;
  colorMode?: ColorMode;
  allCells?: (number | null)[];
  cellIndex?: number;
  isPeak?: boolean;
  isColumnHover?: boolean;
  onHover?: (label: string) => void;
}

function absoluteColor(pop: number | null): string {
  if (pop === null) return 'rgb(24 24 27)';
  const t = pop / 100;
  const r = Math.round(120 + t * 135);
  const g = Math.round(20 + t * 30);
  const b = Math.round(30 + t * 40);
  return `rgb(${r} ${g} ${b})`;
}

function spikeColor(
  pop: number | null,
  cells: (number | null)[],
  index: number,
): string {
  if (pop === null) return 'rgb(24 24 27)';
  const delta = spikeIntensity(cells, index);
  if (delta === null) return absoluteColor(pop);

  if (delta >= 8) return 'rgb(251 191 36)';
  if (delta >= 4) return 'rgb(244 63 94)';
  if (delta >= 1) return 'rgb(190 50 70)';
  if (delta <= -4) return 'rgb(39 39 42)';
  return absoluteColor(Math.max(30, pop - 10));
}

export function HeatmapCell({
  popularity,
  label,
  colorMode = 'absolute',
  allCells,
  cellIndex = 0,
  isPeak = false,
  isColumnHover = false,
  onHover,
}: HeatmapCellProps) {
  const bg =
    colorMode === 'spike' && allCells
      ? spikeColor(popularity, allCells, cellIndex)
      : absoluteColor(popularity);

  return (
    <div
      className={`h-7 w-7 rounded-sm border transition-all hover:scale-110 hover:z-10 ${
        isPeak ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-zinc-950' : 'border-zinc-800/60'
      } ${isColumnHover ? 'brightness-125' : ''}`}
      style={{ backgroundColor: bg }}
      title={label}
      onMouseEnter={() => onHover?.(label)}
    />
  );
}
