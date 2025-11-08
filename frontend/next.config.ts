import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable standalone output for Docker
  output: 'standalone',
  
  // Disable telemetry
  experimental: {
    // Add experimental features here if needed
  },
};

export default nextConfig;
