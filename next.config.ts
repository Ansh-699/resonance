import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: { RESONANCE_PREVIEW: String(!process.env.CHATTERBOX_API_KEY) },
  devIndicators: false,
  experimental: {
    proxyClientMaxBodySize: "20mb",
  },
};

export default nextConfig;
