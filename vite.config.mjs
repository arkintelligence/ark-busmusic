import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  build: {
    outDir: "dist/client",
  },
  optimizeDeps: {
    include: ["react", "react-dom/client"],
  },
  server: {
    // On Windows a formatter may briefly truncate a watched file before
    // saving it. Wait for the completed write before rebuilding that module.
    watch: {
      awaitWriteFinish: { stabilityThreshold: 170, pollInterval: 35 },
    },
    warmup: {
      clientFiles: ["./src/main.tsx"],
    },
  },
  plugins: [react()],
});
