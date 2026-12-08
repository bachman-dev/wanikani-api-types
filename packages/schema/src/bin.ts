#!/usr/bin/env node
import process from "node:process";

import { runCli } from "./cli.js";

/** The index of the first argument, after the `node` executable and the script's path. */
const FIRST_ARGUMENT = 2;

const args = process.argv.slice(FIRST_ARGUMENT);

// N.b. Output piped into a command that stops reading early, e.g. `head`, isn't an error
process.stdout.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code !== "EPIPE") {
    throw error;
  }
  process.exit();
});

process.exitCode = await runCli(args, {
  cwd: process.cwd(),
  stdout: (text) => {
    process.stdout.write(text);
  },
  stderr: (text) => {
    process.stderr.write(text);
  },
});
