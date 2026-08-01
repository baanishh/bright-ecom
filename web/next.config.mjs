import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const apiInternal =
  process.env.API_INTERNAL_ORIGIN?.replace(/\/$/, "") ?? "http://127.0.0.1:3002";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow HMR when the browser uses 127.0.0.1 while Next reports localhost (or vice versa).
  allowedDevOrigins: ["127.0.0.1", "localhost"],

  // Next 16+ requires declared qualities when using next/image with non-default quality.
  images: {
    qualities: [75, 85],
  },

  // Next 16 runs Turbopack for `next dev` by default. A custom `webpack` hook still applies to
  // `next build` / `--webpack` dev; an empty turbopack block avoids the “webpack config but no turbopack config” fatal.
  turbopack: {},

  // Intentionally no `turbopack.root` pointing at the monorepo root: that makes Turbopack scan/watch
  // the whole repo (api/, scripts/, …) and slows dev compiles. Hoisted `react` / `tailwindcss` still resolve from `../node_modules`.
  // RSC/server fetch: call same-origin URL so this dev server proxies to the API (avoids localhost IPv6 vs IPv4 issues).
  async rewrites() {
    return [
      {
        source: "/api-proxy/:path*",
        destination: `${apiInternal}/api/:path*`,
      },
    ];
  },

  /**
   * Dev-only: do not watch the Python API tree or repo `.git` from the web app. That cuts file
   * watcher load in the monorepo and avoids macOS `EAGAIN` / `fork failed` when the process table is tight.
   * (Use `npm run dev:turbo -w web` if you prefer Turbopack.)
   */
  webpack: (config, { dev }) => {
    if (dev) {
      // Watchpack/Webpack schema here only accepts string globs in the merged array; Next may set
      // `ignored` with RegExps — spreading those in caused "ignored[0] should be a non-empty string".
      const dirToGlob = (segment) => {
        const abs = path.resolve(__dirname, "..", segment);
        const posix = abs.split(path.sep).join("/");
        return `${posix}/**`;
      };
      const extraIgnored = [dirToGlob("api"), dirToGlob(".git")];
      const prev = config.watchOptions?.ignored;
      const prevStrings = Array.isArray(prev)
        ? prev.filter((x) => typeof x === "string" && x.length > 0)
        : typeof prev === "string" && prev.length > 0
          ? [prev]
          : [];
      config.watchOptions = {
        ...config.watchOptions,
        ignored: [...prevStrings, ...extraIgnored],
      };
    }
    return config;
  },
};

export default nextConfig;
