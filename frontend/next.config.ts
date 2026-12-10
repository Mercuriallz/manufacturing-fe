import type { NextConfig } from "next";

/** Backend NestJS. Semua `/api/*` diteruskan ke sana sehingga cookie sesi tetap first-party (FE spec §3). */
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3000";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
};

export default nextConfig;
