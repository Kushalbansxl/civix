import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Unit tests for the project's rules. They need no database and no server. */
export default defineConfig({
  resolve: {
    // The same "@/…" shortcut as in tsconfig.json.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: { include: ["src/**/*.test.ts"] },
});
