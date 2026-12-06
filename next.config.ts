import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  webpack(config, { dev }) {
    // Cloudflare Pages publishes .next as is and rejects any file over 25 MiB. webpack's persistent build cache
    // (.next/cache/webpack, ~28 MiB) is one of them, and Pages does not reuse it between builds: skip it there.
    if (process.env.CF_PAGES && !dev) config.cache = false;
    return config;
  },
  async redirects() {
    return [
      // the dashboard used to be a static page under public/
      { source: "/deadlock-meta-analyzer.html", destination: "/deadlock-meta-analyzer", permanent: true },
    ];
  },
};

export default nextConfig;
