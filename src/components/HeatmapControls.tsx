'use client';

import type { AlbumSort, ColorMode, DateRangePreset, Granularity } from '@/lib/heatmap-stats';

interface Props {
  dateRange: DateRangePreset;
  granularity: Granularity;
  colorMode: ColorMode;
  albumSort: AlbumSort;
  onDateRange: (v: DateRangePreset) => void;
  onGranularity: (v: Granularity) => void;
  onColorMode: (v: ColorMode) => void;
  onAlbumSort: (v: AlbumSort) => void;
}

function PillGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</span>
      <div className="inline-flex flex-wrap rounded-lg border border-zinc-800 bg-zinc-900/80 p-0.5">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={`rounded-md px-2.5 py-1 text-xs transition ${
              value === o.id
                ? 'bg-zinc-700 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function HeatmapControls({
  dateRange,
  granularity,
  colorMode,
  albumSort,
  onDateRange,
  onGranularity,
  onColorMode,
  onAlbumSort,
}: Props) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
      <PillGroup
        label="Period"
        value={dateRange}
        onChange={onDateRange}
        options={[
          { id: 'all', label: '2020–26' },
          { id: '2024', label: '2024+' },
          { id: '2025', label: '2025+' },
          { id: 'last52', label: 'Last year' },
        ]}
      />
      <PillGroup
        label="Columns"
        value={granularity}
        onChange={onGranularity}
        options={[
          { id: 'week', label: 'Weekly' },
          { id: 'month', label: 'Monthly' },
        ]}
      />
      <PillGroup
        label="Color"
        value={colorMode}
        onChange={onColorMode}
        options={[
          { id: 'absolute', label: 'Popularity' },
          { id: 'spike', label: 'Spike vs avg' },
        ]}
      />
      <PillGroup
        label="Sort rows"
        value={albumSort}
        onChange={onAlbumSort}
        options={[
          { id: 'release', label: 'Release' },
          { id: 'avg', label: 'Avg pop' },
          { id: 'peak', label: 'Peak' },
          { id: 'momentum', label: 'Momentum' },
        ]}
      />
    </div>
  );
}
