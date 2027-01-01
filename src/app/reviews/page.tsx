import { Sparkles } from 'lucide-react';
import { getLiveArticlesByCategory } from '@/lib/content';
import { ArticleCard } from '@/components/ArticleCard';
import { SectionHero } from '@/components/SectionHero';

export const metadata = {
  title: 'Reviews'
};

export default async function ReviewsPage() {
  const reviews = await getLiveArticlesByCategory('review');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SectionHero
        eyebrow="Brutally Honest Reviews"
        title="Game Reviews"
        description="No arbitrary numbers—every review includes a bite-sized Quick Review verdict so you know in 15 seconds if a game is worth your time."
        icon={<Sparkles className="h-4 w-4" />}
        badgeText={`${reviews.length} ${reviews.length === 1 ? 'Review' : 'Reviews'}`}
      />

      {reviews.length === 0 ? (
        <div className="rounded-xl border border-lg-border bg-lg-surface p-10 text-center text-sm text-lg-muted">
          No reviews found yet.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {reviews.map((review) => (
            <ArticleCard key={review.slug} article={review} />
          ))}
        </div>
      )}
    </div>
  );
}
