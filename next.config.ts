import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // b4 e livrat ca ESM gata compilat, dar îl lăsăm pe Next să-l proceseze
  // ca să funcționeze importurile CSS din pachet.
  transpilePackages: ["@b4/react", "@b4/motion", "@b4/tokens"],
};

export default nextConfig;
