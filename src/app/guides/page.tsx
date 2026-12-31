import { BookOpen } from 'lucide-react';
import { getArticlesByCategory } from '@/lib/content';
import { ArticleCard } from '@/components/ArticleCard';

export const metadata = {
  title: 'Guides'
};

export default function GuidesPage() {
  const guides = getArticlesByCategory('guide');

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-lg-border pb-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-lg-sky">
          <BookOpen className="h-4 w-4" />
          Wish I Knew Sooner &amp; Builds
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">Guides &amp; Tips</h1>
        <p className="mt-2 max-w-2xl text-sm text-lg-muted">
          Actionable beginner guides, progression shortcuts, and build breakdowns designed to save
          you hours in-game.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {guides.map((guide) => (
          <ArticleCard key={guide.slug} article={guide} />
        ))}
      </div>
    </div>
  );
}
