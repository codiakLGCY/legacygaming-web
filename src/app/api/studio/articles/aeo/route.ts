import { NextResponse } from 'next/server';
import type { ArticleCategory } from '@/lib/articles';
import { generateAeoPackWithGemini } from '@/lib/geminiArticle';
import { isStudioAuthenticated } from '@/lib/studioAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!(await isStudioAuthenticated())) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      title?: string;
      gameTitle?: string;
      category?: ArticleCategory;
      contentMarkdown?: string;
    };

    const title = String(body.title || '').trim();
    const contentMarkdown = String(body.contentMarkdown || '').trim();
    if (!title || !contentMarkdown) {
      return NextResponse.json(
        { ok: false, error: 'Title and article body are required.' },
        { status: 400 }
      );
    }

    const category: ArticleCategory =
      body.category === 'review' || body.category === 'guide' ? body.category : 'news';

    const aeo = await generateAeoPackWithGemini({
      title,
      gameTitle: String(body.gameTitle || '').trim(),
      category,
      contentMarkdown
    });

    return NextResponse.json({ ok: true, aeo });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AEO generation failed';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
