import { readFileSync } from 'fs';
import { join } from 'path';
import { prisma } from '@/lib/db';
import type { KanyeDataset } from '@/types/dataset';

function loadDataset(): KanyeDataset {
  const path = join(process.cwd(), 'data', 'kanye-dataset.json');
  return JSON.parse(readFileSync(path, 'utf-8')) as KanyeDataset;
}

export async function importStaticDataset(): Promise<{
  albums: number;
  tracks: number;
  snapshots: number;
}> {
  const dataset = loadDataset();

  await prisma.popularitySnapshot.deleteMany();
  await prisma.track.deleteMany();
  await prisma.album.deleteMany();
  await prisma.artist.deleteMany();

  await prisma.artist.create({
    data: { spotifyId: dataset.artist.id, name: dataset.artist.name },
  });

  const dbArtist = await prisma.artist.findUniqueOrThrow({
    where: { spotifyId: dataset.artist.id },
  });

  const snapshotByTrackId = new Map<string, { date: string; popularity: number }[]>();
  for (const snap of dataset.snapshots) {
    const list = snapshotByTrackId.get(snap.trackId) ?? [];
    list.push({ date: snap.date, popularity: snap.popularity });
    snapshotByTrackId.set(snap.trackId, list);
  }

  let trackCount = 0;
  const snapshotRows: { trackId: string; popularity: number; date: string }[] = [];

  for (const album of dataset.albums) {
    const dbAlbum = await prisma.album.create({
      data: {
        spotifyId: album.id,
        name: album.name,
        releaseDate: album.releaseDate,
        albumType: 'album',
        artistId: dbArtist.id,
      },
    });

    for (const track of album.tracks) {
      const dbTrack = await prisma.track.create({
        data: {
          spotifyId: track.id,
          name: track.name,
          trackNumber: track.trackNumber,
          albumId: dbAlbum.id,
        },
      });
      trackCount++;

      for (const snap of snapshotByTrackId.get(track.id) ?? []) {
        snapshotRows.push({
          trackId: dbTrack.id,
          popularity: snap.popularity,
          date: snap.date,
        });
      }
    }
  }

  const BATCH = 500;
  for (let i = 0; i < snapshotRows.length; i += BATCH) {
    await prisma.popularitySnapshot.createMany({
      data: snapshotRows.slice(i, i + BATCH),
    });
  }

  return {
    albums: dataset.albums.length,
    tracks: trackCount,
    snapshots: snapshotRows.length,
  };
}

export async function fullSync() {
  return importStaticDataset();
}
