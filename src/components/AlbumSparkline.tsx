'use client';

interface Props {
  cells: (number | null)[];
  peakIndex: number;
  width?: number;
  height?: number;
}

export function AlbumSparkline({ cells, peakIndex, width = 120, height = 28 }: Props) {
  const values = cells.filter((v): v is number => v !== null);
  if (values.length < 2) {
    return <svg width={width} height={height} className="opacity-30" />;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const step = width / (cells.length - 1);

  const points = cells
    .map((v, i) => {
      if (v === null) return null;
      const x = i * step;
      const y = height - 4 - ((v - min) / range) * (height - 8);
      return `${x},${y}`;
    })
    .filter(Boolean)
    .join(' ');

  const peakVal = cells[peakIndex];
  const peakX = peakIndex * step;
  const peakY =
    peakVal !== null ? height - 4 - ((peakVal - min) / range) * (height - 8) : height / 2;

  return (
    <svg width={width} height={height} className="shrink-0">
      <polyline
        points={points}
        fill="none"
        stroke="rgb(244 63 94 / 0.7)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {peakIndex >= 0 && peakVal !== null && (
        <circle cx={peakX} cy={peakY} r="3" fill="rgb(251 191 36)" stroke="rgb(9 9 11)" strokeWidth="1" />
      )}
    </svg>
  );
}
