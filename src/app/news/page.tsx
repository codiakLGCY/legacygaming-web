import { Newspaper } from 'lucide-react';
import { getArticlesByCategory } from '@/lib/content';
import { ArticleCard } from '@/components/ArticleCard';
import { SectionHero } from '@/components/SectionHero';

export const metadata = {
  title: 'News & Events'
};

export default function NewsPage() {
  const news = getArticlesByCategory('news');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SectionHero
        eyebrow="Showcases, Sales & Roundups"
        title="News & Events"
        description="Coverage of The Game Awards, Summer Game Fest, Steam Sales, and major industry reveals."
        icon={<Newspaper className="h-4 w-4" />}
        badgeText={`${news.length} Stories`}
      />

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {news.map((item) => (
          <ArticleCard key={item.slug} article={item} />
        ))}
      </div>
    </div>
  );
}
