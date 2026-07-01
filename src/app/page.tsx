import { Heatmap } from '@/components/Heatmap';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-zinc-950 via-black to-zinc-900 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <Heatmap />
      </div>
    </main>
  );
}
