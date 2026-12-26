import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { calculateEstimate } from '@/lib/calculations';
import {
  createScenario,
  DatabaseNotConfiguredError,
  listScenarios,
} from '@/lib/db';
import { saveScenarioSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const scenarios = await listScenarios();
    return NextResponse.json({ scenarios }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to fetch saved scenarios from PostgreSQL.',
      },
      { status: 500 }
    );
  }
}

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

  const parsed = saveScenarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Validation failed. Please check scenario fields.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const id = randomUUID();
    const estimate = calculateEstimate(parsed.data);
    const saved = await createScenario(id, parsed.data, estimate);
    return NextResponse.json(
      {
        id: saved.id,
        shareUrl: `/scenario/${saved.id}`,
        scenario: saved,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to save scenario to PostgreSQL.',
      },
      { status: 500 }
    );
  }
}
