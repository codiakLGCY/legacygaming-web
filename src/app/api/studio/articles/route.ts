import { NextResponse } from 'next/server';
import {
  deleteStudioArticle,
  listStudioArticles,
  updateStudioArticle,
  type ArticleCategory,
  type ArticleFaqItem,
  type ArticleStatus,
  type ReviewVerdictBox
} from '@/lib/articles';
import { isStudioAuthenticated } from '@/lib/studioAuth';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isStudioAuthenticated())) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const articles = await listStudioArticles();
    return NextResponse.json({ ok: true, articles });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load articles';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await isStudioAuthenticated())) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      id?: number;
      slug?: string;
      title?: string;
      gameTitle?: string;
      category?: ArticleCategory;
      status?: ArticleStatus;
      authorName?: string;
      summary?: string;
      seoDescription?: string;
      quickAnswer?: string;
      contentMarkdown?: string;
      verdictBox?: ReviewVerdictBox | null;
      faqs?: ArticleFaqItem[];
      tags?: string[];
      youtubeId?: string;
      heroUrl?: string;
    };

    const id = Number(body.id);
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Valid article id is required.' },
        { status: 400 }
      );
    }

    const updated = await updateStudioArticle(id, body);
    if (!updated) {
      return NextResponse.json({ ok: false, error: 'Article not found.' }, { status: 404 });
    }

    return NextResponse.json({ ok: true, article: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update article';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!(await isStudioAuthenticated())) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Valid article id is required.' },
        { status: 400 }
      );
    }

    await deleteStudioArticle(id);
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete article';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
