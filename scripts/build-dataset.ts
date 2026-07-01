/**
 * Generate data/kanye-dataset.json from curated catalog (no network).
 * Run: node --import tsx/esm scripts/build-dataset.ts
 */
import { writeFileSync } from 'fs';
import { join } from 'path';
import controversyData from '../data/controversy-timeline.json';
import { KANYE_CATALOG, type CatalogAlbum } from '../src/data/kanye-catalog';

const END_DATE = '2026-06-26';
const SNAPSHOT_START = '2020-01-01';

interface StaticSnapshot {
  trackId: string;
  date: string;
  popularity: number;
}

export interface KanyeDataset {
  artist: { id: string; name: string };
  albums: CatalogAlbum[];
  snapshots: StaticSnapshot[];
  generatedAt: string;
  dataSource: string;
  note: string;
}

function weeklyDates(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const cur = new Date(startDate);
  const end = new Date(endDate);
  while (cur <= end) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 7);
  }
  return dates;
}

function controversyBoost(date: string): number {
  const event = controversyData.find((e) => e.date === date);
  if (!event) return 0;
  if (event.type === 'tweet') return 12;
  if (event.type === 'performance') return 8;
  if (event.type === 'media') return 10;
  return 6;
}

function nearestControversyBoost(date: string): number {
  const d = new Date(date).getTime();
  let boost = controversyBoost(date);
  for (const e of controversyData) {
    const diff = Math.abs(new Date(e.date).getTime() - d);
    const weeks = diff / (7 * 86400000);
    if (weeks <= 2 && weeks > 0) {
      boost = Math.max(boost, Math.round(controversyBoost(e.date) * (1 - weeks / 3)));
    }
  }
  return boost;
}

function popularityForDate(base: number, date: string, releaseDate: string): number {
  const d = new Date(date);
  const release = new Date(releaseDate);
  if (d < release) return 0;

  const weeksSince = Math.floor((d.getTime() - release.getTime()) / (7 * 86400000));
  const recency =
    weeksSince < 104 ? Math.max(0, 18 - weeksSince / 6) : weeksSince > 260 ? 5 : 0;
  const seasonal = Math.sin(weeksSince / 10) * 4;
  const boost = nearestControversyBoost(date);
  return Math.max(0, Math.min(100, Math.round(base + recency + seasonal + boost)));
}

function main() {
  const snapshots: StaticSnapshot[] = [];

  for (const album of KANYE_CATALOG) {
    const start = album.releaseDate > SNAPSHOT_START ? album.releaseDate : SNAPSHOT_START;
    const dates = weeklyDates(start, END_DATE);
    for (const track of album.tracks) {
      for (const date of dates) {
        const pop = popularityForDate(track.basePopularity, date, album.releaseDate);
        if (pop > 0) snapshots.push({ trackId: track.id, date, popularity: pop });
      }
    }
  }

  const dataset: KanyeDataset = {
    artist: { id: 'kanye-west', name: 'Kanye West' },
    albums: KANYE_CATALOG,
    snapshots,
    generatedAt: new Date().toISOString(),
    dataSource: 'Curated discography + modeled weekly popularity',
    note:
      'Popularity is a modeled estimate for visualization (not live Spotify). Weekly snapshots from 2020 through June 2026.',
  };

  const outPath = join(process.cwd(), 'data', 'kanye-dataset.json');
  writeFileSync(outPath, JSON.stringify(dataset));
  console.log(
    `Dataset: ${KANYE_CATALOG.length} albums, ${KANYE_CATALOG.reduce((n, a) => n + a.tracks.length, 0)} tracks, ${snapshots.length} snapshots`,
  );
  console.log(`→ ${outPath}`);
}

main();
