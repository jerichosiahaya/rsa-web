import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // mysql2 must stay a server-only dependency.
  serverExternalPackages: ["mysql2"],
};

export default nextConfig;
