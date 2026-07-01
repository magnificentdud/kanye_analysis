import type { HeatmapAlbumRow } from '@/types/heatmap';

export type DateRangePreset = 'all' | '2024' | '2025' | 'last52';
export type Granularity = 'week' | 'month';
export type ColorMode = 'absolute' | 'spike';
export type AlbumSort = 'release' | 'avg' | 'peak' | 'momentum';

export interface AlbumStats {
  albumId: string;
  albumName: string;
  releaseDate: string;
  avg: number;
  peak: number;
  peakDate: string;
  momentum: number;
  cells: (number | null)[];
  dates: string[];
  tracks?: HeatmapAlbumRow['tracks'];
}

export function filterDates(
  dates: string[],
  preset: DateRangePreset,
): string[] {
  if (preset === 'all') return dates;
  if (preset === '2024') return dates.filter((d) => d >= '2024-01-01');
  if (preset === '2025') return dates.filter((d) => d >= '2025-01-01');
  const last52 = dates.slice(-52);
  return last52;
}

export function rollupMonthly(
  dates: string[],
  cells: (number | null)[],
): { dates: string[]; cells: (number | null)[] } {
  const byMonth = new Map<string, number[]>();
  dates.forEach((d, i) => {
    const month = d.slice(0, 7);
    const v = cells[i];
    if (v === null) return;
    const list = byMonth.get(month) ?? [];
    list.push(v);
    byMonth.set(month, list);
  });
  const months = [...byMonth.keys()].sort();
  return {
    dates: months.map((m) => `${m}-01`),
    cells: months.map((m) => {
      const vals = byMonth.get(m)!;
      return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    }),
  };
}

export function computeAlbumStats(
  album: HeatmapAlbumRow,
  dates: string[],
): AlbumStats {
  const pairs = dates
    .map((d, i) => ({ date: d, pop: album.cells[i] }))
    .filter((p): p is { date: string; pop: number } => p.pop !== null);

  const values = pairs.map((p) => p.pop);
  const avg = values.length
    ? Math.round(values.reduce((a, b) => a + b, 0) / values.length)
    : 0;

  let peak = 0;
  let peakDate = dates[0] ?? '';
  for (const p of pairs) {
    if (p.pop > peak) {
      peak = p.pop;
      peakDate = p.date;
    }
  }

  const recent = values.slice(-8);
  const prior = values.slice(-16, -8);
  const recentAvg = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
  const priorAvg = prior.length ? prior.reduce((a, b) => a + b, 0) / prior.length : recentAvg;
  const momentum = Math.round(recentAvg - priorAvg);

  return {
    albumId: album.albumId,
    albumName: album.albumName,
    releaseDate: album.releaseDate,
    avg,
    peak,
    peakDate,
    momentum,
    cells: album.cells,
    dates,
    tracks: album.tracks,
  };
}

function filterDateIndices(allDates: string[], preset: DateRangePreset): number[] {
  const allowed = new Set(filterDates(allDates, preset));
  return allDates.reduce<number[]>((acc, d, i) => {
    if (allowed.has(d)) acc.push(i);
    return acc;
  }, []);
}

export function prepareAlbumView(
  album: HeatmapAlbumRow,
  allDates: string[],
  datePreset: DateRangePreset,
  granularity: Granularity,
): { dates: string[]; cells: (number | null)[]; tracks?: HeatmapAlbumRow['tracks'] } {
  const indices = filterDateIndices(allDates, datePreset);
  let dates = indices.map((i) => allDates[i]);
  let cells = indices.map((i) => album.cells[i] ?? null);

  if (granularity === 'month') {
    const rolled = rollupMonthly(dates, cells);
    dates = rolled.dates;
    cells = rolled.cells;
  }

  const tracks = album.tracks?.map((t) => {
    let tcells = indices.map((i) => t.cells[i] ?? null);
    if (granularity === 'month') {
      const rawDates = indices.map((i) => allDates[i]);
      tcells = rollupMonthly(rawDates, tcells).cells;
    }
    return { ...t, cells: tcells };
  });

  return { dates, cells, tracks };
}

export function sortAlbums(stats: AlbumStats[], sort: AlbumSort): AlbumStats[] {
  const copy = [...stats];
  switch (sort) {
    case 'avg':
      return copy.sort((a, b) => b.avg - a.avg);
    case 'peak':
      return copy.sort((a, b) => b.peak - a.peak);
    case 'momentum':
      return copy.sort((a, b) => b.momentum - a.momentum);
    default:
      return copy.sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
  }
}

/** Spike intensity: deviation from rolling 4-period average */
export function spikeIntensity(
  cells: (number | null)[],
  index: number,
): number | null {
  const current = cells[index];
  if (current === null) return null;
  const window = cells
    .slice(Math.max(0, index - 4), index)
    .filter((v): v is number => v !== null);
  if (window.length === 0) return 0;
  const baseline = window.reduce((a, b) => a + b, 0) / window.length;
  return current - baseline;
}

export function findPeakIndex(cells: (number | null)[]): number {
  let best = -1;
  let bestVal = -1;
  cells.forEach((v, i) => {
    if (v !== null && v > bestVal) {
      bestVal = v;
      best = i;
    }
  });
  return best;
}
