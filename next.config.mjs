import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pin the root so lockfiles in parent folders are ignored.
  turbopack: { root },
  outputFileTracingRoot: root,
  // Let phones on the same Wi-Fi open the dev server.
  allowedDevOrigins: ["192.168.*.*"],
};

export default nextConfig;
