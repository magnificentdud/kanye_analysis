export interface ArtistRow {
  id: string;
  name: string;
  spotifyId: string;
}

export interface AlbumRow {
  id: string;
  spotifyId: string;
  name: string;
  releaseDate: string;
  albumType: string;
  artistId: string;
}

export interface TrackRow {
  id: string;
  spotifyId: string;
  name: string;
  trackNumber: number;
  albumId: string;
}

export interface PopularitySnapshotRow {
  id: string;
  trackId: string;
  popularity: number;
  date: string;
}
