'use client';

import type { HeatmapViewMode } from '@/types/heatmap';

interface Props {
  mode: HeatmapViewMode;
  onChange: (mode: HeatmapViewMode) => void;
}

export function ViewToggle({ mode, onChange }: Props) {
  return (
    <div className="inline-flex rounded-full border border-zinc-700 bg-zinc-900 p-1 text-sm">
      {(['album', 'track'] as const).map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => onChange(m)}
          className={`rounded-full px-4 py-1 capitalize transition ${
            mode === m ? 'bg-rose-600 text-white' : 'text-zinc-400 hover:text-white'
          }`}
        >
          {m}
        </button>
      ))}
    </div>
  );
}
