import { coverageConfigDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: ["packages/*", "!packages/fixtures"],
    coverage: {
      enabled: true,
      include: ["packages/*/src/**/*.ts"],
      exclude: [
        "packages/*/src/index.ts",
        "packages/schema/src/bin.ts",
        "packages/*/src/v20170710/index.ts",
        "packages/valibot/src/v20170710/lang/**",
        "**/tests/**",
        "**/node_modules/**",
        ...coverageConfigDefaults.exclude,
      ],
    },
  },
});
