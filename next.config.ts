import type { NextConfig } from "next";
import path from "path";

// Build id used to version the service worker cache so each deploy invalidates
// stale caches. Prefer an explicit override, then the Vercel commit SHA, then a
// per-build fallback that changes on every build.
const buildId =
  process.env.NEXT_PUBLIC_BUILD_ID ||
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) ||
  Date.now().toString(36);

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  env: {
    NEXT_PUBLIC_BUILD_ID: buildId,
  },
};

export default nextConfig;
