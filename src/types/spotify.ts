export interface SpotifyTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface SpotifyArtist {
  id: string;
  name: string;
  popularity?: number;
  followers?: { total: number };
}

export interface SpotifyAlbum {
  id: string;
  name: string;
  release_date: string;
  album_type: 'album' | 'single' | 'compilation';
  total_tracks: number;
  artists: { id: string; name: string }[];
}

export interface SpotifyAlbumsPage {
  items: SpotifyAlbum[];
  total: number;
  next: string | null;
}

export interface SpotifyTrack {
  id: string;
  name: string;
  popularity: number;
  track_number: number;
  duration_ms: number;
  explicit: boolean;
}

export interface SpotifyAlbumTracksPage {
  items: SpotifyTrack[];
  next: string | null;
}
