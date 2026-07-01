export type HeatmapViewMode = 'album' | 'track';

export interface HeatmapDateColumn {
  date: string;
}

export interface HeatmapTrackCell {
  trackId: string;
  trackName: string;
  popularity: number | null;
}

export interface HeatmapAlbumRow {
  albumId: string;
  albumName: string;
  releaseDate: string;
  cells: (number | null)[];
  tracks?: {
    trackId: string;
    trackName: string;
    cells: (number | null)[];
  }[];
}

export interface ControversyEvent {
  date: string;
  label: string;
  type?: 'media' | 'tweet' | 'performance' | 'legal' | 'other';
}

export interface HeatmapResponse {
  dates: string[];
  albums: HeatmapAlbumRow[];
  controversies: ControversyEvent[];
  viewMode: HeatmapViewMode;
}
