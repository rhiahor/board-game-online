import type { NextConfig } from "next";

const release = process.env.COMMIT_REF || process.env.DEPLOY_ID || String(Date.now());

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BOARD_RELEASE: release },
  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // your project has ESLint errors.
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Warning: This allows production builds to successfully complete even if
    // your project has type errors.
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
