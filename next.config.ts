import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel supplies its own output tracing adapter. Next 16.3 currently
  // omits the root NFT file when both are enabled, but the adapter still
  // expects it during post-build packaging.
  output: process.env.VERCEL ? undefined : "standalone",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "picsum.photos",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
