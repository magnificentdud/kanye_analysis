import { prisma } from '@/lib/db';
import { importStaticDataset } from '@/lib/sync';
import type { ControversyEvent, HeatmapAlbumRow, HeatmapResponse, HeatmapViewMode } from '@/types/heatmap';
import controversyData from '../../data/controversy-timeline.json';

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

export async function buildHeatmapData(viewMode: HeatmapViewMode = 'album'): Promise<HeatmapResponse> {
  const albumCount = await prisma.album.count();
  if (albumCount === 0) {
    await importStaticDataset();
  }

  const albums = await prisma.album.findMany({
    orderBy: { releaseDate: 'asc' },
    include: {
      tracks: {
        orderBy: { trackNumber: 'asc' },
        include: { snapshots: { orderBy: { date: 'asc' } } },
      },
    },
  });

  const dateSet = new Set<string>();
  for (const album of albums) {
    for (const track of album.tracks) {
      for (const snap of track.snapshots) dateSet.add(snap.date);
    }
  }
  const dates = [...dateSet].sort();

  const albumRows: HeatmapAlbumRow[] = albums.map((album) => {
    const trackRows = album.tracks.map((track) => {
      const byDate = new Map(track.snapshots.map((s) => [s.date, s.popularity]));
      return {
        trackId: track.id,
        trackName: track.name,
        cells: dates.map((d) => byDate.get(d) ?? null),
      };
    });

    const albumCells = dates.map((_, colIdx) => {
      const vals = trackRows
        .map((t) => t.cells[colIdx])
        .filter((v): v is number => v !== null);
      return average(vals);
    });

    return {
      albumId: album.id,
      albumName: album.name,
      releaseDate: album.releaseDate,
      cells: albumCells,
      tracks: viewMode === 'track' ? trackRows : undefined,
    };
  });

  return {
    dates,
    albums: albumRows,
    controversies: controversyData as ControversyEvent[],
    viewMode,
  };
}
