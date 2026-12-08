import * as fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import { type Generator, type Revision, generatePackageFiles, writeGeneratedFiles } from "./core/index.js";
import { revisions as supportedRevisions } from "./index.js";

const NAME = "wanikani-api-schema";

/** The default indentation of printed JSON. */
const DEFAULT_INDENT = 2;

/** The most indentation `JSON.stringify()` supports. */
const MAX_INDENT = 10;

const HELP = `Usage: ${NAME} <command> [options]

Commands:
  openapi     Print a revision's OpenAPI 3.1 document as JSON
  generate    Generate a package's source files from every revision, using a generator
  revisions   List the supported revisions, oldest first

Options:
  -r, --revision <revision>   openapi: the revision to print, e.g. 20170710 (default: the latest)
  -o, --output <file>         openapi: write the document to a file, rather than stdout
      --indent <spaces>       openapi: the JSON indentation; 0 prints it on one line (default: 2)
  -g, --generator <module>    generate: the path of a module whose default export is a generator, e.g.
                              ./generator/index.ts
      --root <dir>            generate: the package root, whose src/ folder is generated (default: the
                              current directory)
  -h, --help                  Show this help
  -v, --version               Show the version
`;

/** An error caused by how the CLI was called; printed without a stack trace. */
class UsageError extends Error {
  public override readonly name = "UsageError";
}

function isGenerator(value: unknown): value is Generator {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  return (
    "name" in value &&
    typeof value.name === "string" &&
    "module" in value &&
    typeof value.module === "function" &&
    "revisionIndex" in value &&
    typeof value.revisionIndex === "function" &&
    "rootIndex" in value &&
    typeof value.rootIndex === "function" &&
    (!("format" in value) || value.format === undefined || typeof value.format === "function")
  );
}

function parseIndent(value: string | undefined): number {
  if (value === undefined) {
    return DEFAULT_INDENT;
  }
  const indent = Number(value);
  if (!Number.isInteger(indent) || indent < 0 || indent > MAX_INDENT) {
    throw new UsageError(`--indent must be a whole number from 0 to ${MAX_INDENT}, but was ${value}`);
  }
  return indent;
}

async function version(): Promise<string> {
  const packageJson: unknown = JSON.parse(
    await fs.readFile(new URL("../package.json", import.meta.url), { encoding: "utf8" }),
  );
  return typeof packageJson === "object" && packageJson !== null && "version" in packageJson
    ? String(packageJson.version)
    : "unknown";
}

/** Where the CLI reads and writes. */
export interface CliHost {
  /** The directory relative paths are resolved from. */
  readonly cwd: string;
  readonly stdout: (text: string) => void;
  readonly stderr: (text: string) => void;
}

/**
 * Imports a generator module.
 *
 * @param modulePath The path of a module whose default export is a generator, relative to `cwd`
 * @param cwd The directory the path is resolved from
 * @returns The generator
 * @throws {UsageError} If the module's default export isn't a generator
 */
export async function loadGenerator(modulePath: string, cwd: string): Promise<Generator> {
  const resolved = path.resolve(cwd, modulePath);
  try {
    await fs.access(resolved);
  } catch {
    throw new UsageError(`Can't find the generator module ${resolved}`);
  }
  // oxlint-disable-next-line import/no-dynamic-require -- The generator is chosen by whoever runs the CLI
  const imported: unknown = await import(pathToFileURL(resolved).href);
  const generator =
    typeof imported === "object" && imported !== null && "default" in imported ? imported.default : undefined;
  if (!isGenerator(generator)) {
    throw new UsageError(
      `${modulePath} doesn't have a generator as its default export; see defineGenerator() in @bachman-dev/wanikani-api-schema/core`,
    );
  }
  return generator;
}

/**
 * Finds a supported revision.
 *
 * @param revisions The supported revisions, oldest first
 * @param name The revision, e.g. `20170710` or `v20170710`; the latest if omitted
 * @returns The revision
 * @throws {UsageError} If there's no such revision
 */
export function findRevision(revisions: readonly Revision[], name: string | undefined): Revision {
  const revision =
    name === undefined
      ? revisions.at(-1)
      : revisions.find((candidate) => candidate.revision === name || candidate.folder === name);
  if (revision === undefined) {
    throw new UsageError(
      `There's no revision ${name}; the supported revisions are ${revisions.map((supported) => supported.revision).join(", ")}`,
    );
  }
  return revision;
}

/**
 * Runs the CLI.
 *
 * @param argv The arguments, without the `node` executable and script path
 * @param host Where to read and write
 * @param revisions The supported revisions, oldest first
 * @returns The exit code
 */
// oxlint-disable-next-line max-statements -- Each command is handled in turn
export async function runCli(
  argv: readonly string[],
  host: CliHost,
  revisions: readonly Revision[] = supportedRevisions,
): Promise<number> {
  try {
    const { values, positionals } = parseArgs({
      args: [...argv],
      allowPositionals: true,
      strict: true,
      options: {
        generator: { type: "string", short: "g" },
        help: { type: "boolean", short: "h" },
        indent: { type: "string" },
        output: { type: "string", short: "o" },
        revision: { type: "string", short: "r" },
        root: { type: "string" },
        version: { type: "boolean", short: "v" },
      },
    });

    if (values.help === true) {
      host.stdout(HELP);
      return 0;
    }
    if (values.version === true) {
      host.stdout(`${await version()}\n`);
      return 0;
    }

    const [command, ...rest] = positionals;
    if (rest.length > 0) {
      throw new UsageError(`Unexpected argument: ${rest.join(" ")}`);
    }

    switch (command) {
      case "openapi": {
        const revision = findRevision(revisions, values.revision);
        const json = `${JSON.stringify(revision.document, undefined, parseIndent(values.indent))}\n`;
        if (values.output === undefined) {
          host.stdout(json);
        } else {
          const output = path.resolve(host.cwd, values.output);
          await fs.mkdir(path.dirname(output), { recursive: true });
          await fs.writeFile(output, json);
          host.stderr(`Wrote the OpenAPI document of revision ${revision.revision} to ${output}\n`);
        }
        return 0;
      }
      case "generate": {
        if (values.generator === undefined) {
          throw new UsageError("generate needs a --generator");
        }
        const generator = await loadGenerator(values.generator, host.cwd);
        const root = path.resolve(host.cwd, values.root ?? ".");
        const files = generatePackageFiles(revisions, generator);
        const { removed, written } = await writeGeneratedFiles(files, { root, format: generator.format });
        host.stdout(
          `Generated ${written.length} files with the ${generator.name} generator${removed.length > 0 ? `, removed ${removed.join(", ")}` : ""}\n`,
        );
        return 0;
      }
      case "revisions":
        host.stdout(`${revisions.map((revision) => revision.revision).join("\n")}\n`);
        return 0;
      case undefined:
        host.stderr(HELP);
        return 1;
      default:
        throw new UsageError(`Unknown command: ${command}`);
    }
  } catch (error) {
    if (error instanceof UsageError || (error instanceof TypeError && "code" in error)) {
      host.stderr(`${NAME}: ${error.message}\nRun ${NAME} --help for usage.\n`);
      return 1;
    }
    throw error;
  }
}
