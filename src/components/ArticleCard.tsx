import Link from 'next/link';
import { Play, Sparkles } from 'lucide-react';
import type { Article } from '@/lib/content';

const categoryLabels: Record<Article['category'], string> = {
  review: 'Review',
  guide: 'Guide',
  news: 'News & Events'
};

export function ArticleCard({ article }: { article: Article }) {
  return (
    <Link
      href={`/articles/${article.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-lg-border bg-lg-surface transition duration-200 hover:-translate-y-1 hover:border-lg-bright/80 hover:shadow-[0_12px_30px_rgba(0,136,206,0.16)]"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-lg-black">
        <img
          src={article.thumbnail}
          alt={article.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-lg-black/95 via-lg-black/20 to-transparent" />

        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="rounded bg-lg-blue px-2.5 py-0.5 font-display text-xs font-black uppercase tracking-wider text-lg-white shadow">
            {categoryLabels[article.category]}
          </span>
          {(article.gameTitle || article.eventTag) && (
            <span className="rounded border border-white/15 bg-lg-black/80 px-2 py-0.5 font-display text-xs font-bold uppercase tracking-wide text-lg-sky backdrop-blur">
              {article.gameTitle || article.eventTag}
            </span>
          )}
        </div>

        {article.youtubeId && !article.isProducedShort && (
          <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-md border border-white/15 bg-lg-black/80 px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider text-lg-white backdrop-blur">
            <Play className="h-3 w-3 fill-lg-sky text-lg-sky" />
            Video + Read
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-xl font-bold uppercase leading-tight tracking-wide text-lg-white transition group-hover:text-lg-sky">
          {article.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-lg-muted">{article.excerpt}</p>

        {article.quickReview && (
          <div className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-md border border-lg-blue/30 bg-lg-navy/80 px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider text-lg-sky">
            <Sparkles className="h-3.5 w-3.5" />
            Quick Review Included
          </div>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-white/5 pt-3.5 text-xs text-lg-muted">
          <span>
            By <strong className="text-lg-silver">{article.author}</strong>
          </span>
          <span>
            {article.publishedAt} · {article.readTime}
          </span>
        </div>
      </div>
    </Link>
  );
}
