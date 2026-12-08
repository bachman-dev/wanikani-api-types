import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it, vi } from "vitest";

import packageJson from "../package.json" with { type: "json" };
import { type CliHost, runCli } from "../src/cli.js";
import { GENERATED_HEADER } from "../src/core/index.js";

vi.setConfig({ testTimeout: 5000 });

interface Run {
  readonly code: number;
  readonly stdout: string;
  readonly stderr: string;
}

/**
 * Runs the CLI, capturing its output.
 *
 * @param args The CLI's arguments
 * @param cwd The directory to run it from
 * @returns The exit code and output
 */
async function run(args: readonly string[], cwd = process.cwd()): Promise<Run> {
  let stdout = "";
  let stderr = "";
  const host: CliHost = {
    cwd,
    stdout: (text) => {
      stdout += text;
    },
    stderr: (text) => {
      stderr += text;
    },
  };
  const code = await runCli(args, host);
  return { code, stdout, stderr };
}

/**
 * Creates a temporary directory for a test.
 *
 * @returns The directory's path
 */
async function temporaryDirectory(): Promise<string> {
  return await fs.mkdtemp(path.join(tmpdir(), "wanikani-api-schema-cli-"));
}

/**
 * Runs the CLI, expecting it to fail.
 *
 * @param args The CLI's arguments
 * @param cwd The directory to run it from
 * @returns What the CLI printed to stderr
 */
async function runFailing(args: readonly string[], cwd = process.cwd()): Promise<string> {
  const result = await run(args, cwd);
  expect(result.code).toBe(1);
  expect(result.stdout).toBe("");
  return result.stderr;
}

describe("help and version", () => {
  it("prints help", async () => {
    expect.hasAssertions();
    const result = await run(["--help"]);
    expect(result.code).toBe(0);
    expect(result.stdout).toContain("Usage: wanikani-api-schema <command> [options]");
  });
  it("prints help to stderr, and fails, without a command", async () => {
    expect.hasAssertions();
    const result = await run([]);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("Commands:");
  });
  it("prints the version", async () => {
    expect.hasAssertions();
    await expect(run(["--version"])).resolves.toStrictEqual({
      code: 0,
      stdout: `${packageJson.version}\n`,
      stderr: "",
    });
  });
  it("fails for unknown commands and options", async () => {
    expect.hasAssertions();
    await expect(runFailing(["bogus"])).resolves.toContain("Unknown command: bogus");
    await expect(runFailing(["openapi", "--bogus"])).resolves.toContain("Unknown option '--bogus'");
    await expect(runFailing(["openapi", "extra"])).resolves.toContain("Unexpected argument: extra");
  });
});

describe("revisions", () => {
  it("lists the supported revisions", async () => {
    expect.hasAssertions();
    await expect(run(["revisions"])).resolves.toStrictEqual({ code: 0, stdout: "20170710\n", stderr: "" });
  });
});

describe("openapi", () => {
  it("prints the latest revision's document", async () => {
    expect.hasAssertions();
    const result = await run(["openapi"]);
    expect(result.code).toBe(0);
    const document: unknown = JSON.parse(result.stdout);
    expect(document).toMatchObject({ openapi: "3.1.1", info: { version: "20170710" } });
    expect(result.stdout).toContain('\n  "info"');
  });
  it("prints a given revision, with the given indentation", async () => {
    expect.hasAssertions();
    const result = await run(["openapi", "--revision", "v20170710", "--indent", "0"]);
    expect(result.code).toBe(0);
    expect(result.stdout.trimEnd()).not.toContain("\n");
  });
  it("writes the document to a file", async () => {
    expect.hasAssertions();
    const directory = await temporaryDirectory();
    try {
      const result = await run(["openapi", "-o", "nested/openapi.json"], directory);
      expect(result.code).toBe(0);
      expect(result.stderr).toContain("Wrote the OpenAPI document of revision 20170710");
      const written: unknown = JSON.parse(await fs.readFile(path.join(directory, "nested", "openapi.json"), "utf8"));
      expect(written).toMatchObject({ openapi: "3.1.1" });
    } finally {
      await fs.rm(directory, { recursive: true });
    }
  });
  it("fails for unknown revisions and invalid indentation", async () => {
    expect.hasAssertions();
    await expect(runFailing(["openapi", "-r", "19990101"])).resolves.toContain(
      "There's no revision 19990101; the supported revisions are 20170710",
    );
    await expect(runFailing(["openapi", "--indent", "11"])).resolves.toContain(
      "--indent must be a whole number from 0 to 10",
    );
  });
});

describe("generate", () => {
  it("generates a package's files with a generator", async () => {
    expect.hasAssertions();
    const directory = await temporaryDirectory();
    try {
      await fs.writeFile(
        path.join(directory, "generator.mjs"),
        [
          "export default {",
          '  name: "test",',
          String.raw`  module: (module) => "// " + module.name + ": " + module.definitions.length + "\n",`,
          String.raw`  revisionIndex: (revision) => "// " + revision.folder + "\n",`,
          String.raw`  rootIndex: (revision) => "// latest: " + revision.folder + "\n",`,
          "};",
        ].join("\n"),
      );
      const result = await run(["generate", "--generator", "./generator.mjs", "--root", "package"], directory);
      expect(result).toStrictEqual({ code: 0, stdout: "Generated 14 files with the test generator\n", stderr: "" });
      await expect(fs.readFile(path.join(directory, "package", "src", "index.ts"), "utf8")).resolves.toBe(
        `${GENERATED_HEADER}\n\n// latest: v20170710\n`,
      );
      await expect(
        fs.readFile(path.join(directory, "package", "src", "v20170710", "summary.ts"), "utf8"),
      ).resolves.toBe(`${GENERATED_HEADER}\n\n// summary: 2\n`);
    } finally {
      await fs.rm(directory, { recursive: true });
    }
  });
  it("generates into the current directory, removing stale generated files", async () => {
    expect.hasAssertions();
    const directory = await temporaryDirectory();
    try {
      await fs.writeFile(
        path.join(directory, "generator.mjs"),
        "export default { name: 'test', module: () => '', revisionIndex: () => '', rootIndex: () => '' };\n",
      );
      await fs.mkdir(path.join(directory, "src", "v20170710"), { recursive: true });
      await fs.writeFile(path.join(directory, "src", "v20170710", "stale.ts"), `${GENERATED_HEADER}\n`);
      await expect(run(["generate", "--generator", "./generator.mjs"], directory)).resolves.toStrictEqual({
        code: 0,
        stdout: `Generated 14 files with the test generator, removed ${path.join("src", "v20170710", "stale.ts")}\n`,
        stderr: "",
      });
    } finally {
      await fs.rm(directory, { recursive: true });
    }
  });
  it("throws errors that aren't caused by how it was called", async () => {
    expect.hasAssertions();
    const directory = await temporaryDirectory();
    try {
      await fs.writeFile(
        path.join(directory, "generator.mjs"),
        "export default { name: 'broken', module: () => { throw new Error('Broken generator'); }, revisionIndex: () => '', rootIndex: () => '' };\n",
      );
      await expect(run(["generate", "--generator", "./generator.mjs"], directory)).rejects.toThrow("Broken generator");
    } finally {
      await fs.rm(directory, { recursive: true });
    }
  });
  it("fails without a generator, or with a module that isn't one", async () => {
    expect.hasAssertions();
    const directory = await temporaryDirectory();
    try {
      await fs.writeFile(path.join(directory, "not-a-generator.mjs"), "export default { name: 'nope' };\n");
      await expect(runFailing(["generate"], directory)).resolves.toContain("generate needs a --generator");
      await expect(runFailing(["generate", "-g", "./missing.mjs"], directory)).resolves.toContain(
        "Can't find the generator module",
      );
      await expect(runFailing(["generate", "-g", "./not-a-generator.mjs"], directory)).resolves.toContain(
        "doesn't have a generator as its default export",
      );
      await fs.writeFile(path.join(directory, "no-default.mjs"), "export const name = 'nope';\n");
      await fs.writeFile(path.join(directory, "null-default.mjs"), "export default null;\n");
      await fs.writeFile(
        path.join(directory, "bad-format.mjs"),
        "export default { name: 'bad', module: () => '', revisionIndex: () => '', rootIndex: () => '', format: 1 };\n",
      );
      const results = await Promise.all(
        ["./no-default.mjs", "./null-default.mjs", "./bad-format.mjs"].map(
          async (module) => await runFailing(["generate", "-g", module], directory),
        ),
      );
      expect(results.every((stderr) => stderr.includes("doesn't have a generator as its default export"))).toBe(true);
    } finally {
      await fs.rm(directory, { recursive: true });
    }
  });
});
