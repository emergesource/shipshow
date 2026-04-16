import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents disabled - incompatible with auth-protected dynamic routes
  async redirects() {
    return [
      { source: "/protected/funnel", destination: "/protected", permanent: false },
      { source: "/protected/summaries", destination: "/protected/recap", permanent: false },
      { source: "/protected/billing", destination: "/protected/settings", permanent: false },
      { source: "/protected/dashboard", destination: "/protected", permanent: false },
    ];
  },
};

export default nextConfig;
