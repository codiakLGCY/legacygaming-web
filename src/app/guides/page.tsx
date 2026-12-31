import { BookOpen } from 'lucide-react';
import { getArticlesByCategory } from '@/lib/content';
import { ArticleCard } from '@/components/ArticleCard';
import { SectionHero } from '@/components/SectionHero';

export const metadata = {
  title: 'Guides'
};

export default function GuidesPage() {
  const guides = getArticlesByCategory('guide');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SectionHero
        eyebrow="Wish I Knew Sooner & Builds"
        title="Guides & Tips"
        description="Actionable beginner guides, progression shortcuts, and build breakdowns designed to save you hours in-game."
        icon={<BookOpen className="h-4 w-4" />}
        badgeText={`${guides.length} Guides`}
      />

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {guides.map((guide) => (
          <ArticleCard key={guide.slug} article={guide} />
        ))}
      </div>
    </div>
  );
}
