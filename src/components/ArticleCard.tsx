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
      className="group flex flex-col overflow-hidden rounded-xl border border-lg-border bg-lg-surface transition hover:-translate-y-0.5 hover:border-lg-blue/70"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-lg-card">
        <img
          src={article.thumbnail}
          alt={article.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-lg-bg/90 via-transparent to-transparent" />

        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="rounded-md bg-lg-blue px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
            {categoryLabels[article.category]}
          </span>
          {article.gameTitle && (
            <span className="rounded-md border border-white/15 bg-lg-bg/80 px-2 py-0.5 text-[11px] font-semibold text-lg-sky backdrop-blur">
              {article.gameTitle}
            </span>
          )}
          {!article.gameTitle && article.eventTag && (
            <span className="rounded-md border border-white/15 bg-lg-bg/80 px-2 py-0.5 text-[11px] font-semibold text-lg-sky backdrop-blur">
              {article.eventTag}
            </span>
          )}
        </div>

        {article.youtubeId && !article.isProducedShort && (
          <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            <Play className="h-3 w-3 fill-lg-sky text-lg-sky" />
            Video + Read
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base font-bold leading-snug text-white transition group-hover:text-lg-sky">
          {article.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-lg-muted">{article.excerpt}</p>

        {article.quickReview && (
          <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-lg-sky">
            <Sparkles className="h-3.5 w-3.5" />
            Includes Quick Review Verdict
          </div>
        )}

        <div className="mt-auto flex items-center justify-between pt-4 text-xs text-lg-muted">
          <span>
            By <strong className="text-slate-300">{article.author}</strong>
          </span>
          <span>
            {article.publishedAt} · {article.readTime}
          </span>
        </div>
      </div>
    </Link>
  );
}
