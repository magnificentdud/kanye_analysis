'use client';

import type { ControversyEvent } from '@/types/heatmap';

const LABEL_WIDTH = 200;
const SPARKLINE_WIDTH = 100;
const CELL_WIDTH = 28;

interface Props {
  dates: string[];
  controversies: ControversyEvent[];
}

export function ControversyMarkers({ dates, controversies }: Props) {
  const findNearestIndex = (eventDate: string) => {
    if (dates.length === 0) return undefined;
    const exact = dates.indexOf(eventDate);
    if (exact >= 0) return exact;
    const target = new Date(eventDate).getTime();
    let best = 0;
    let bestDiff = Infinity;
    dates.forEach((d, i) => {
      const diff = Math.abs(new Date(d).getTime() - target);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = i;
      }
    });
    return best;
  };

  return (
    <div className="relative mb-2 h-10" style={{ paddingLeft: LABEL_WIDTH }}>
      {controversies.map((event) => {
        const idx = findNearestIndex(event.date);
        if (idx === undefined) return null;
        return (
          <div
            key={`${event.date}-${event.label}`}
            className="absolute bottom-0 flex flex-col items-center"
            style={{ left: LABEL_WIDTH + idx * CELL_WIDTH }}
            title={`${event.date}: ${event.label}`}
          >
            <span className="text-xs text-amber-400">⚡</span>
            <span className="max-w-16 truncate text-[9px] text-zinc-500">{event.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export { LABEL_WIDTH, CELL_WIDTH, SPARKLINE_WIDTH };
