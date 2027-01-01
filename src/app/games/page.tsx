import { Gamepad2 } from 'lucide-react';
import { getLiveSiteData } from '@/lib/content';
import { SectionHero } from '@/components/SectionHero';
import { GamesBrowser } from '@/components/GamesBrowser';

export const metadata = {
  title: 'Game Hubs'
};

export default async function GamesDirectoryPage() {
  const { games } = await getLiveSiteData();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SectionHero
        eyebrow="Find Your Game"
        title="Game Hubs"
        description="Every review, guide, and quick-hit breakdown we publish automatically rolls up into its game hub so you can find everything in one place."
        icon={<Gamepad2 className="h-4 w-4" />}
        badgeText={`${games.length} Active Hubs`}
      />
      <GamesBrowser games={games} />
    </div>
  );
}
