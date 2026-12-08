import { defineConfig } from "tsdown";

export default defineConfig({
  clean: true,
  copy: "../../LICENSE",
  dts: { sourcemap: true },
  entry: ["src/index.ts", "src/bin.ts", "src/cli.ts", "src/core/index.ts", "src/v20170710/index.ts"],
  format: "esm",
  target: "es2024",
  platform: "node",
  exports: { exclude: ["bin"] },
  publint: {
    level: "error",
  },
  attw: {
    profile: "esm-only",
    level: "error",
  },
});
