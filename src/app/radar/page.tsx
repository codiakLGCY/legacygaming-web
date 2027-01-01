import { cookies } from 'next/headers';
import { Radar } from 'lucide-react';
import { getPublishedRadarGames } from '@/lib/radar';
import { getLiveSiteData } from '@/lib/content';
import { SectionHero } from '@/components/SectionHero';
import { RadarBrowser } from '@/components/RadarBrowser';

export const dynamic = 'force-dynamic';

export default async function ReleaseRadarPage() {
  const cookieStore = await cookies();
  const voterId = cookieStore.get('lg_voter_id')?.value;

  const [radarGames, siteData] = await Promise.all([
    getPublishedRadarGames(voterId),
    getLiveSiteData()
  ]);

  const hubByTitle = new Map<string, string>();
  for (const hub of siteData.games) {
    hubByTitle.set(hub.slug, hub.slug);
    hubByTitle.set(hub.title.toLowerCase().trim(), hub.slug);
  }

  const enrichedRadar = radarGames.map((g) => ({
    ...g,
    linkedHubSlug: hubByTitle.get(g.slug) || hubByTitle.get(g.title.toLowerCase().trim())
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SectionHero
        eyebrow="Upcoming Releases"
        title="Release Radar"
        description="The biggest upcoming games and breakout indies worth tracking—zero shovelware. See what Legacy Gaming is covering and vote on what you want us to play next."
        icon={<Radar className="h-4 w-4" />}
        badgeText={`${enrichedRadar.length} Tracked`}
      />

      <RadarBrowser initialGames={enrichedRadar} />
    </div>
  );
}
