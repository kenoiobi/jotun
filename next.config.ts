import type { NextConfig } from "next";

const tailscaleHost = process.env.TAILSCALE_HOST?.replace(/^https?:\/\//, "").replace(/\/$/, "");
const apiOrigin = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3333";

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: [
    "desktop-v0j8jll.tail09497f.ts.net",
    "127.0.0.1",
    ...(tailscaleHost ? [tailscaleHost] : []),
  ],
  async rewrites() {
    return [
      { source: "/health", destination: `${apiOrigin}/health` },
      { source: "/search", destination: `${apiOrigin}/search` },
      { source: "/search/:path*", destination: `${apiOrigin}/search/:path*` },
      { source: "/songs/:path*", destination: `${apiOrigin}/songs/:path*` },
      { source: "/stream/:path*", destination: `${apiOrigin}/stream/:path*` },
      { source: "/playlists/:path*", destination: `${apiOrigin}/playlists/:path*` },
      { source: "/spotify/:path*", destination: `${apiOrigin}/spotify/:path*` },
    ];
  },
};

export default nextConfig;
