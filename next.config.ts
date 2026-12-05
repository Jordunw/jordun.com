import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // the dashboard used to be a static page under public/
      { source: "/deadlock-meta-analyzer.html", destination: "/deadlock-meta-analyzer", permanent: true },
    ];
  },
};

export default nextConfig;
