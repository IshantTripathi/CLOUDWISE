import { NextRequest, NextResponse } from 'next/server';
import { workloadInputSchema } from '@/lib/validation';
import { runFullEstimate } from '@/lib/estimator';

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

    const result = runFullEstimate(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }
    console.error('POST /api/estimate error:', error);
    return NextResponse.json(
      { error: 'Internal server error while computing estimate.' },
      { status: 500 }
    );
  }
}
