import { NextRequest, NextResponse } from 'next/server';
import { workloadInputSchema } from '@/lib/validation';
import { createScenario, listScenarios } from '@/lib/scenarios-repo';
import { DatabaseConfigError } from '@/lib/db';

export const dynamic = 'force-dynamic';

function handleDbError(error: unknown) {
  if (error instanceof DatabaseConfigError) {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  console.error('Database error in /api/scenarios:', error);
  return NextResponse.json(
    { error: 'Database unavailable. Check PostgreSQL connection and DATABASE_URL.' },
    { status: 503 }
  );
}

export async function GET() {
  try {
    const scenarios = await listScenarios();
    return NextResponse.json({ scenarios }, { status: 200 });
  } catch (error) {
    return handleDbError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = workloadInputSchema.safeParse(body);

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

    const created = await createScenario(parsed.data);
    return NextResponse.json({ scenario: created }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
    }
    return handleDbError(error);
  }
}
