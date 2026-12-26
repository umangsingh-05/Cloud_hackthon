import { NextRequest, NextResponse } from 'next/server';
import { calculateEstimate } from '@/lib/calculations';
import { workloadInputSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/**
 * POST /api/estimate
 * Accepts workload JSON and returns full cost breakdown, elasticity simulation,
 * mixed optimization, break-even analysis, and rule-based recommendation.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = workloadInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Validation failed. Please check workload inputs.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const estimate = calculateEstimate(parsed.data);
    return NextResponse.json(estimate, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to compute workload estimate.',
      },
      { status: 500 }
    );
  }
}
