import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Pede ao Next.js para compilar o three junto com o resto do código
  transpilePackages: ["three"],
};

export default nextConfig;
