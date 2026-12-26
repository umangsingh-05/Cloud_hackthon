import { NextResponse } from 'next/server';
import { pingDatabase } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * Extended health endpoint: GET /api/health
 */
export async function GET() {
  const rollNo =
    process.env.ROLL_NO?.trim() ||
    process.env.STUDENT_ROLL_NO?.trim() ||
    'YOUR_ROLL_NUMBER';
  const commit =
    process.env.COMMIT_HASH?.trim() ||
    process.env.VERCEL_GIT_COMMIT_SHA?.trim() ||
    'YOUR_COMMIT_HASH';

  const database = await pingDatabase();

  return NextResponse.json(
    {
      status: 'ok',
      service: 'CloudWise',
      roll_no: rollNo,
      problem: 2,
      commit,
      timestamp: new Date().toISOString(),
      database,
    },
    { status: 200 }
  );
}
