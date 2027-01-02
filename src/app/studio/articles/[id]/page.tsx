import type { Metadata } from 'next';
import { redirect, notFound } from 'next/navigation';
import { isStudioAuthenticated } from '@/lib/studioAuth';
import { getStudioArticleById } from '@/lib/articles';
import { ArticleEditorClient } from '@/components/ArticleEditorClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Article Editor | Legacy Studio',
  robots: { index: false, follow: false }
};

export default async function StudioArticleEditorPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const authenticated = await isStudioAuthenticated();
  if (!authenticated) {
    redirect('/studio');
  }

  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isFinite(numericId) || numericId <= 0) {
    notFound();
  }

  const article = await getStudioArticleById(numericId);
  if (!article) {
    notFound();
  }

  return <ArticleEditorClient initialArticle={article} />;
}
