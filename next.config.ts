import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb"
    }
  },
  images: {
    localPatterns: [{ pathname: "/brand/**" }]
  }
};

export default nextConfig;
