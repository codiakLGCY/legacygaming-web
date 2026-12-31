import { Newspaper } from 'lucide-react';
import { getArticlesByCategory } from '@/lib/content';
import { ArticleCard } from '@/components/ArticleCard';

export const metadata = {
  title: 'News & Events'
};

export default function NewsPage() {
  const news = getArticlesByCategory('news');

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-lg-border pb-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-lg-sky">
          <Newspaper className="h-4 w-4" />
          Showcases, Sales &amp; Roundups
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
          News &amp; Events
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-lg-muted">
          Coverage of The Game Awards, Summer Game Fest, Steam Sales, and major industry reveals.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {news.map((item) => (
          <ArticleCard key={item.slug} article={item} />
        ))}
      </div>
    </div>
  );
}
