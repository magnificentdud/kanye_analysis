import { NextRequest, NextResponse } from 'next/server';
import { buildHeatmapData } from '@/lib/heatmap';
import type { HeatmapViewMode } from '@/types/heatmap';

export async function GET(req: NextRequest) {
  const view = req.nextUrl.searchParams.get('view');
  const viewMode: HeatmapViewMode = view === 'track' ? 'track' : 'album';

  try {
    const data = await buildHeatmapData(viewMode);
    return NextResponse.json(data);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to build heatmap' },
      { status: 500 },
    );
  }
}
