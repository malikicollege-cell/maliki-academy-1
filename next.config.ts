import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Allow the preview/chat sandbox origin in dev
  allowedDevOrigins: ["preview-chat-af7c2a7c-01d8-4396-af4c-67a5d08c2856.space-z.ai"],
};

export default nextConfig;
