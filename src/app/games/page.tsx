import { Gamepad2 } from 'lucide-react';
import { GAME_HUBS } from '@/lib/content';
import { SectionHero } from '@/components/SectionHero';
import { GamesBrowser } from '@/components/GamesBrowser';

export const metadata = {
  title: 'Game Hubs'
};

export default function GamesDirectoryPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SectionHero
        eyebrow="Find Your Game"
        title="Game Hubs"
        description="Every review, guide, and quick-hit breakdown we publish automatically rolls up into its game hub so you can find everything in one place."
        icon={<Gamepad2 className="h-4 w-4" />}
        badgeText={`${GAME_HUBS.length} Active Hubs`}
      />
      <GamesBrowser />
    </div>
  );
}
