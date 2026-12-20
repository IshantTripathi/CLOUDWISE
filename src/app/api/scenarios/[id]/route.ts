import { NextRequest, NextResponse } from 'next/server';
import { scenarioUpdateSchema, uuidSchema } from '@/lib/validation';
import { deleteScenario, getScenarioById, updateScenario } from '@/lib/scenarios-repo';
import { DatabaseConfigError } from '@/lib/db';

export const dynamic = 'force-dynamic';

function handleDbError(error: unknown) {
  if (error instanceof DatabaseConfigError) {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  console.error('Database error in /api/scenarios/[id]:', error);
  return NextResponse.json(
    { error: 'Database unavailable. Check PostgreSQL connection and DATABASE_URL.' },
    { status: 503 }
  );
}

export async function GET(
  _request: NextRequest,
  context: { params: { id: string } }
) {
  const idCheck = uuidSchema.safeParse(context.params.id);
  if (!idCheck.success) {
    return NextResponse.json({ error: 'Invalid scenario ID format.' }, { status: 400 });
  }

  try {
    const scenario = await getScenarioById(idCheck.data);
    if (!scenario) {
      return NextResponse.json({ error: 'Scenario not found.' }, { status: 404 });
    }
    return NextResponse.json({ scenario }, { status: 200 });
  } catch (error) {
    return handleDbError(error);
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const idCheck = uuidSchema.safeParse(context.params.id);
  if (!idCheck.success) {
    return NextResponse.json({ error: 'Invalid scenario ID format.' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = scenarioUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: parsed.error.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const updated = await updateScenario(idCheck.data, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: 'Scenario not found.' }, { status: 404 });
    }
    return NextResponse.json({ scenario: updated }, { status: 200 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
    }
    return handleDbError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: { id: string } }
) {
  const idCheck = uuidSchema.safeParse(context.params.id);
  if (!idCheck.success) {
    return NextResponse.json({ error: 'Invalid scenario ID format.' }, { status: 400 });
  }

  try {
    const deleted = await deleteScenario(idCheck.data);
    if (!deleted) {
      return NextResponse.json({ error: 'Scenario not found.' }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id: idCheck.data }, { status: 200 });
  } catch (error) {
    return handleDbError(error);
  }
}
