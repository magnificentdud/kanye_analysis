import { getSpotifyAccessToken } from './auth';
import { refreshUserAccessToken } from './user-auth';
import { KANYE_SPOTIFY_ARTIST_ID, SPOTIFY_API_BASE } from './constants';
import type { SpotifyAlbum, SpotifyArtist, SpotifyTrack } from '@/types/spotify';

const ALBUMS_PAGE_LIMIT = 10;
const TRACKS_BATCH_SIZE = 50;

function sanitizeNextPath(nextUrl: string | null, maxLimit?: number): string | null {
  if (!nextUrl) return null;
  let path = nextUrl.replace(SPOTIFY_API_BASE, '');
  if (maxLimit) {
    path = path.replace(/([?&])limit=\d+/g, `$1limit=${maxLimit}`);
  }
  return path;
}

async function getAccessToken(): Promise<string> {
  try {
    return await refreshUserAccessToken();
  } catch {
    return getSpotifyAccessToken();
  }
}

async function spotifyFetch<T>(path: string, userTokenRequired = false): Promise<T> {
  const token = userTokenRequired
    ? await refreshUserAccessToken()
    : await getAccessToken();
  const res = await fetch(`${SPOTIFY_API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Spotify API ${path}: ${res.status} ${await res.text()}`);
  }
  return res.json() as Promise<T>;
}

async function fetchAllPages<T>(
  firstPath: string,
  getItems: (page: { items: T[]; next: string | null }) => T[],
  getNext: (page: { items: T[]; next: string | null }) => string | null,
  userTokenRequired = false,
): Promise<T[]> {
  const items: T[] = [];
  let path: string | null = firstPath;

  while (path) {
    const page = await spotifyFetch<{ items: T[]; next: string | null }>(path, userTokenRequired);
    items.push(...getItems(page));
    const nextUrl = getNext(page);
    path = sanitizeNextPath(nextUrl, path.includes('/albums') ? ALBUMS_PAGE_LIMIT : undefined);
  }

  return items;
}

export async function fetchArtist(artistId = KANYE_SPOTIFY_ARTIST_ID): Promise<SpotifyArtist> {
  return spotifyFetch<SpotifyArtist>(`/artists/${artistId}`);
}

export async function fetchArtistAlbums(
  artistId = KANYE_SPOTIFY_ARTIST_ID,
): Promise<SpotifyAlbum[]> {
  const albums = await fetchAllPages<SpotifyAlbum>(
    `/artists/${artistId}/albums?include_groups=album&limit=${ALBUMS_PAGE_LIMIT}`,
    (p) => p.items,
    (p) => p.next,
  );

  const seen = new Set<string>();
  return albums
    .filter((a) => a.album_type === 'album')
    .filter((a) => {
      const key = `${a.name.toLowerCase()}::${a.release_date.slice(0, 4)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.release_date.localeCompare(b.release_date));
}

export async function fetchAlbumTracks(albumId: string): Promise<SpotifyTrack[]> {
  return fetchAllPages<SpotifyTrack>(
    `/albums/${albumId}/tracks`,
    (p) => p.items,
    (p) => p.next,
  );
}

/** Requires user OAuth token — client credentials returns 403 on dev apps */
export async function fetchTracksWithPopularity(trackIds: string[]): Promise<SpotifyTrack[]> {
  const results: SpotifyTrack[] = [];
  for (let i = 0; i < trackIds.length; i += TRACKS_BATCH_SIZE) {
    const chunk = trackIds.slice(i, i + TRACKS_BATCH_SIZE);
    const data = await spotifyFetch<{ tracks: (SpotifyTrack | null)[] }>(
      `/tracks?ids=${chunk.join(',')}&market=US`,
      true,
    );
    for (const t of data.tracks) {
      if (t) results.push(t);
    }
  }
  return results;
}
