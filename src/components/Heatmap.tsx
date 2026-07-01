'use client';

import { useEffect, useMemo, useState } from 'react';
import type { HeatmapResponse, HeatmapViewMode } from '@/types/heatmap';
import {
  type AlbumSort,
  type ColorMode,
  type DateRangePreset,
  type Granularity,
  computeAlbumStats,
  findPeakIndex,
  prepareAlbumView,
  sortAlbums,
} from '@/lib/heatmap-stats';
import { AlbumRankings } from './AlbumRankings';
import { AlbumSparkline } from './AlbumSparkline';
import { CELL_WIDTH, ControversyMarkers, LABEL_WIDTH } from './ControversyMarkers';
import { HeatmapCell } from './HeatmapCell';
import { HeatmapControls } from './HeatmapControls';
import { ViewToggle } from './ViewToggle';

export function Heatmap() {
  const [viewMode, setViewMode] = useState<HeatmapViewMode>('album');
  const [data, setData] = useState<HeatmapResponse | null>(null);
  const [tooltip, setTooltip] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const [dateRange, setDateRange] = useState<DateRangePreset>('2024');
  const [granularity, setGranularity] = useState<Granularity>('month');
  const [colorMode, setColorMode] = useState<ColorMode>('absolute');
  const [albumSort, setAlbumSort] = useState<AlbumSort>('avg');
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const [highlightAlbumId, setHighlightAlbumId] = useState<string | null>(null);

  const handleViewChange = (mode: HeatmapViewMode) => {
    setLoading(true);
    setViewMode(mode);
  };

  const loadHeatmap = () => {
    setLoading(true);
    fetch(`/api/heatmap?view=${viewMode}`)
      .then((r) => r.json())
      .then((json: HeatmapResponse) => setData(json))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/heatmap?view=${viewMode}`)
      .then((r) => r.json())
      .then((json: HeatmapResponse) => {
        if (!cancelled) setData(json);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [viewMode]);

  const handleSync = async () => {
    setSyncing(true);
    setStatusMessage('');
    try {
      const res = await fetch('/api/sync', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Import failed');
      setStatusMessage(`Loaded ${json.albums} albums, ${json.snapshots} snapshots.`);
      loadHeatmap();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setSyncing(false);
    }
  };

  const heatmap = data;

  const { displayDates, albumRows, albumStats } = useMemo(() => {
    if (!heatmap || heatmap.albums.length === 0) {
      return { displayDates: [], albumRows: [], albumStats: [] };
    }

    const first = prepareAlbumView(heatmap.albums[0], heatmap.dates, dateRange, granularity);
    const dates = first.dates;

    const rows = heatmap.albums.map((album) => {
      const view = prepareAlbumView(album, heatmap.dates, dateRange, granularity);
      return {
        ...album,
        displayCells: view.cells,
        displayTracks: view.tracks,
        peakIndex: findPeakIndex(view.cells),
        avg: view.cells.filter((v): v is number => v !== null).length
          ? Math.round(
              view.cells.filter((v): v is number => v !== null).reduce((a, b) => a + b, 0) /
                view.cells.filter((v): v is number => v !== null).length,
            )
          : 0,
      };
    });

    const stats = sortAlbums(
      heatmap.albums.map((a) => {
        const view = prepareAlbumView(a, heatmap.dates, dateRange, granularity);
        return computeAlbumStats({ ...a, cells: view.cells }, view.dates);
      }),
      albumSort,
    );

    const sortedRows = albumSort === 'release'
      ? rows
      : stats
          .map((s) => rows.find((r) => r.albumId === s.albumId)!)
          .filter(Boolean);

    return { displayDates: dates, albumRows: sortedRows, albumStats: stats };
  }, [heatmap, dateRange, granularity, albumSort]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="bg-gradient-to-r from-violet-400 to-amber-400 bg-clip-text text-3xl font-bold tracking-tight text-transparent">
            Kanye Heatmap
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            See which albums ran hottest — and when they spiked
          </p>
        </div>
        <ViewToggle mode={viewMode} onChange={handleViewChange} />
      </header>

      {statusMessage && (
        <p className="rounded-lg border border-zinc-800 bg-zinc-900/80 px-3 py-2 text-sm text-zinc-300">
          {statusMessage}
        </p>
      )}

      {tooltip && (
        <p className="rounded-lg border border-zinc-800 bg-zinc-900/80 px-3 py-2 text-sm text-zinc-300">
          {tooltip}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-zinc-500">Loading heatmap data…</p>
      ) : !heatmap || heatmap.dates.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 px-4 py-6 text-sm text-zinc-400">
          <p>No data loaded yet.</p>
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="mt-4 rounded-full bg-rose-600 px-5 py-2 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-50"
          >
            {syncing ? 'Importing…' : 'Load Dataset'}
          </button>
        </div>
      ) : (
        <>
          <AlbumRankings
            albums={albumStats}
            highlightedId={highlightAlbumId}
            onSelectAlbum={setHighlightAlbumId}
          />

          <HeatmapControls
            dateRange={dateRange}
            granularity={granularity}
            colorMode={colorMode}
            albumSort={albumSort}
            onDateRange={setDateRange}
            onGranularity={setGranularity}
            onColorMode={setColorMode}
            onAlbumSort={setAlbumSort}
          />

          <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <ControversyMarkers dates={displayDates} controversies={heatmap.controversies} />

            <div
              className="flex gap-1 text-[10px] text-zinc-500"
              style={{ paddingLeft: LABEL_WIDTH }}
            >
              {displayDates.map((d, i) => (
                <div
                  key={d}
                  className="shrink-0 -rotate-45 origin-top-left pt-4"
                  style={{ width: CELL_WIDTH }}
                  onMouseEnter={() => setHoverCol(i)}
                  onMouseLeave={() => setHoverCol(null)}
                >
                  {granularity === 'month' ? d.slice(0, 7) : d.slice(2, 7)}
                </div>
              ))}
            </div>

            {albumRows.map((album) => {
              const isHighlighted = highlightAlbumId === null || highlightAlbumId === album.albumId;
              return (
                <div
                  key={album.albumId}
                  className={`mt-3 transition-opacity ${isHighlighted ? 'opacity-100' : 'opacity-35'}`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="flex shrink-0 items-center gap-2 pr-2"
                      style={{ width: LABEL_WIDTH }}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-zinc-200">
                          {album.albumName}
                        </p>
                        <p className="text-[10px] text-zinc-500">
                          avg {album.avg}
                          {album.peakIndex >= 0 && album.displayCells[album.peakIndex] != null && (
                            <> · peak {album.displayCells[album.peakIndex]}</>
                          )}
                        </p>
                      </div>
                      <AlbumSparkline
                        cells={album.displayCells}
                        peakIndex={album.peakIndex}
                      />
                    </div>
                    <div className="flex gap-1">
                      {album.displayCells.map((pop, i) => (
                        <HeatmapCell
                          key={`${album.albumId}-${displayDates[i]}`}
                          popularity={pop}
                          colorMode={colorMode}
                          allCells={album.displayCells}
                          cellIndex={i}
                          isPeak={i === album.peakIndex}
                          isColumnHover={hoverCol === i}
                          label={`${album.albumName} · ${displayDates[i]} · ${pop ?? '—'}${
                            i === album.peakIndex ? ' ★ peak' : ''
                          }`}
                          onHover={setTooltip}
                        />
                      ))}
                    </div>
                  </div>

                  {viewMode === 'track' &&
                    album.displayTracks?.map((track) => (
                      <div key={track.trackId} className="mt-1 flex items-center gap-1 pl-4">
                        <div
                          className="shrink-0 truncate text-[10px] text-zinc-500"
                          style={{ width: LABEL_WIDTH - 16 }}
                        >
                          {track.trackName}
                        </div>
                        <div className="flex gap-1">
                          {track.cells.map((pop, i) => (
                            <HeatmapCell
                              key={`${track.trackId}-${displayDates[i]}`}
                              popularity={pop}
                              colorMode={colorMode}
                              allCells={track.cells}
                              cellIndex={i}
                              isColumnHover={hoverCol === i}
                              label={`${track.trackName} · ${displayDates[i]} · ${pop ?? '—'}`}
                              onHover={setTooltip}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-2">
            <span>Low</span>
            <div className="h-2 w-24 rounded-full bg-gradient-to-r from-zinc-900 via-rose-900 to-rose-500" />
            <span>High</span>
          </div>
          {colorMode === 'spike' && (
            <div className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-sm bg-amber-400" />
              <span>Big spike vs prior weeks</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-full bg-amber-400 ring-2 ring-amber-400/50" />
            <span>Peak week for album</span>
          </div>
        </div>
        <p className="text-xs text-zinc-600">Modeled popularity · not live Spotify</p>
      </div>
    </div>
  );
}
