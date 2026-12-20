import { execSync } from 'child_process';

function getGitCommitHash() {
  if (process.env.VERCEL_GIT_COMMIT_SHA) {
    return process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7);
  }
  if (process.env.GIT_COMMIT_SHA) {
    return process.env.GIT_COMMIT_SHA.slice(0, 7);
  }
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'unknown';
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    BUILD_GIT_COMMIT: getGitCommitHash(),
  },
  experimental: {
    serverComponentsExternalPackages: ['pg'],
  },
};

export default nextConfig;
