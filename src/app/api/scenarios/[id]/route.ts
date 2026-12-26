import { NextRequest, NextResponse } from 'next/server';
import {
  DatabaseNotConfiguredError,
  deleteScenarioById,
  getScenarioById,
} from '@/lib/db';
import { uuidSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: 'Invalid scenario ID. Expected a valid UUID.' },
      { status: 400 }
    );
  }

  try {
    const scenario = await getScenarioById(parsedId.data);
    if (!scenario) {
      return NextResponse.json(
        { error: 'Scenario not found.' },
        { status: 404 }
      );
    }
    return NextResponse.json({ scenario }, { status: 200 });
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
            : 'Failed to load scenario from PostgreSQL.',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: 'Invalid scenario ID. Expected a valid UUID.' },
      { status: 400 }
    );
  }

  try {
    const deleted = await deleteScenarioById(parsedId.data);
    if (!deleted) {
      return NextResponse.json(
        { error: 'Scenario not found.' },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true, id: parsedId.data }, { status: 200 });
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
            : 'Failed to delete scenario from PostgreSQL.',
      },
      { status: 500 }
    );
  }
}
