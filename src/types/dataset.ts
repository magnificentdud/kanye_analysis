import type { CatalogAlbum } from '@/data/kanye-catalog';

export interface KanyeDataset {
  artist: { id: string; name: string };
  albums: CatalogAlbum[];
  snapshots: { trackId: string; date: string; popularity: number }[];
  generatedAt: string;
  dataSource: string;
  note: string;
}
