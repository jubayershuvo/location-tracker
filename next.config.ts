import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Old URLs from the password-based version keep working.
  async redirects() {
    return [
      { source: "/signup", destination: "/signin", permanent: false },
      { source: "/links", destination: "/dashboard/links", permanent: false },
      {
        source: "/link/:code",
        destination: "/dashboard/links/:code",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
