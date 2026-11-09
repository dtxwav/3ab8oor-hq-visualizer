import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  images: {
    // Brand JPEGs from RAWI — serve as-is (no generative substitutes).
    unoptimized: false,
  },
};

export default nextConfig;
