import { Sparkles } from 'lucide-react';
import { getArticlesByCategory } from '@/lib/content';
import { ArticleCard } from '@/components/ArticleCard';

export const metadata = {
  title: 'Reviews'
};

export default function ReviewsPage() {
  const reviews = getArticlesByCategory('review');

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-lg-border pb-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-lg-sky">
          <Sparkles className="h-4 w-4" />
          Brutally Honest Reviews
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">Game Reviews</h1>
        <p className="mt-2 max-w-2xl text-sm text-lg-muted">
          No arbitrary numbers—every review includes a bite-sized Quick Review verdict so you know
          in 15 seconds if a game is worth your time.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {reviews.map((review) => (
          <ArticleCard key={review.slug} article={review} />
        ))}
      </div>
    </div>
  );
}
