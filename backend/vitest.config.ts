import { defineConfig, Plugin } from "vitest/config";

// Node 22.13's module.builtinModules does not list "sqlite" without the "node:" prefix,
// which causes Vite 5's resolver to fail on `import ... from "node:sqlite"`.
// Provide a virtual module bridge using Node 22's process.getBuiltinModule.
const nodeSqlitePlugin: Plugin = {
  name: "vitest-node-sqlite",
  enforce: "pre",
  resolveId(id) {
    if (id === "node:sqlite" || id === "sqlite") {
      return "\0virtual:node-sqlite";
    }
  },
  load(id) {
    if (id === "\0virtual:node-sqlite") {
      return `const mod = process.getBuiltinModule("node:sqlite"); export const DatabaseSync = mod.DatabaseSync; export default mod;`;
    }
  },
};

export default defineConfig({
  plugins: [nodeSqlitePlugin],
  test: {
    environment: "node",
    include: ["src/__tests__/**/*.test.ts"],
    pool: "forks",
  },
});
