import { NextRequest, NextResponse } from 'next/server';
import { uuidSchema } from '@/lib/validation';
import { getScenarioById } from '@/lib/scenarios-repo';
import { DatabaseConfigError } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const idA = searchParams.get('a');
  const idB = searchParams.get('b');

  if (!idA || !idB) {
    return NextResponse.json(
      { error: 'Both query parameters "a" and "b" (scenario IDs) are required.' },
      { status: 400 }
    );
  }

  if (idA === idB) {
    return NextResponse.json(
      { error: 'Please select two different scenarios to compare.' },
      { status: 400 }
    );
  }

  const checkA = uuidSchema.safeParse(idA);
  const checkB = uuidSchema.safeParse(idB);
  if (!checkA.success || !checkB.success) {
    return NextResponse.json({ error: 'Invalid scenario ID format.' }, { status: 400 });
  }

  try {
    const [scenarioA, scenarioB] = await Promise.all([
      getScenarioById(checkA.data),
      getScenarioById(checkB.data),
    ]);

    if (!scenarioA || !scenarioB) {
      return NextResponse.json(
        { error: 'One or both requested scenarios were not found.' },
        { status: 404 }
      );
    }

    const costDiffInr =
      Math.round(
        (scenarioA.cheapestMonthlyCostInr - scenarioB.cheapestMonthlyCostInr) * 100
      ) / 100;

    return NextResponse.json(
      {
        scenarioA,
        scenarioB,
        comparison: {
          cheaperScenarioId:
            scenarioA.cheapestMonthlyCostInr <= scenarioB.cheapestMonthlyCostInr
              ? scenarioA.id
              : scenarioB.id,
          monthlyCostDifferenceInr: Math.abs(costDiffInr),
          slaBreachDifference: scenarioA.slaBreachHours - scenarioB.slaBreachHours,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error('GET /api/scenarios/compare error:', error);
    return NextResponse.json(
      { error: 'Database unavailable while comparing scenarios.' },
      { status: 503 }
    );
  }
}
