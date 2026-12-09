import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// Bundled into the server build only: in dev, Vite's module runner evaluates an
// inlined UMD package (papaparse) as ESM, where `this` is undefined, and fails.
const BUILD_ONLY = ["papaparse", "recharts", "sonner", "uqr", "xlsx", "zod"];

export default defineConfig(({ command }) => ({
  plugins: [tailwindcss(), reactRouter()],
  resolve: {
    tsconfigPaths: true,
  },
  ssr: {
    noExternal: [
      "@hugeicons/react",
      "@hugeicons/core-free-icons",
      ...(command === "build" ? BUILD_ONLY : []),
    ],
  },
}));
