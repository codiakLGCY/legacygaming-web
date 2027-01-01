import { NextResponse } from 'next/server';
import { ensureSchema, getPool } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const ready = await ensureSchema();
    const pool = getPool();
    if (!ready || !pool) {
      return NextResponse.json(
        { ok: false, error: 'DATABASE_URL is not configured.' },
        { status: 500 }
      );
    }

    const res = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    return NextResponse.json({
      ok: true,
      tables: res.rows.map((r) => r.table_name)
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown database error';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
