import { execSync } from 'child_process';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function resolveCommitHash(): string {
  if (process.env.VERCEL_GIT_COMMIT_SHA) {
    return process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7);
  }
  if (process.env.GIT_COMMIT_SHA) {
    return process.env.GIT_COMMIT_SHA.slice(0, 7);
  }
  try {
    const hash = execSync('git rev-parse --short HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
    if (hash) return hash;
  } catch {
    // Fallback to build-time injected hash when .git is absent in serverless runtime
  }
  return process.env.BUILD_GIT_COMMIT || 'unknown';
}

export async function GET() {
  const rollNo = process.env.ROLL_NO || 'YOUR_ROLL_NUMBER';
  const commit = resolveCommitHash();

  return NextResponse.json(
    {
      roll_no: rollNo,
      problem: 2,
      commit,
    },
    { status: 200 }
  );
}
