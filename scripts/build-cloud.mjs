import { build } from "vite";
import { resolve } from "node:path";
await build({
  root: resolve("app/cloud"),
  configFile: false,
  publicDir: false,
  resolve: {
    alias: { "~": resolve("app"), "@remix-run/react": "react-router-dom" },
  },
  define: { "import.meta.env.VITE_STUDIO_CLOUD": "true" },
  esbuild: { jsx: "automatic" },
  build: {
    target: "es2020",
    outDir: resolve("dist/playtest"),
    emptyOutDir: false,
    rollupOptions: {
      input: [resolve("app/cloud/studio.html"), resolve("app/cloud/visit.html")],
    },
  },
});
