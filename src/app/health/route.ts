import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Mandatory ABES Cloud Hackathon 2026 health endpoint: GET /health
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

  return NextResponse.json(
    {
      roll_no: rollNo,
      problem: 2,
      commit,
    },
    { status: 200 }
  );
}
