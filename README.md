# Kanye Streaming Stats Heatmap

Visualize Kanye West's album popularity over time as a heatmap, with controversy event overlays.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS v4
- **Static curated dataset** (no Spotify API required)
- SQLite + Prisma 7

## Data

Bundled in `data/kanye-dataset.json`:

- **12 studio albums** from *The College Dropout* through *VULTURES 2*
- **167 tracks** with curated base popularity scores
- **Weekly snapshots** from Jan 2020 through **June 26, 2026**
- Controversy dates apply a modeled boost (see `data/controversy-timeline.json`)

Popularity is **modeled for visualization** — not live Spotify stream counts.

## Quick start

```bash
npm install
npm run db:push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Data auto-loads on first visit.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run db:push` | Apply Prisma schema |
| `npm run build-dataset` | Regenerate `data/kanye-dataset.json` from catalog |
| `npm run seed` | Import dataset into SQLite manually |

## API

| Route | Method | Description |
|-------|--------|-------------|
| `/api/heatmap?view=album\|track` | GET | Heatmap JSON (auto-imports data if empty) |
| `/api/controversy` | GET | Controversy timeline |
| `/api/sync` | POST | Re-import static dataset |

## Editing the catalog

1. Edit track/album lists in `src/data/kanye-catalog.ts`
2. Run `npm run build-dataset`
3. Run `npm run seed` or click **Load Dataset** in the UI
