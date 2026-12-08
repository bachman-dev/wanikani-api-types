import type { Annotations } from "./openapi.js";

function prefixFirstLine(prefix: string, lines: readonly string[]): string[] {
  return lines.length === 0
    ? [prefix.trimEnd()]
    : lines.map((line, index) => (index === 0 ? `${prefix}${line}` : line));
}

function textLines(text: string | undefined): string[] {
  return text === undefined || text === "" ? [] : text.split("\n");
}

export interface JsDocOptions {
  /** Extra tags to print after all others, e.g. `@param value An unknown value`. */
  readonly tags?: readonly string[];
}

/**
 * Renders the annotations of a schema or constant as a JSDoc comment, without wrapping lines or indentation; the
 * generated code is expected to be run through the formatter.
 *
 * - `description` is printed first; if `deprecated` is set, it's printed as the `@deprecated` tag instead.
 * - `x-remarks` is printed as a `@remarks` tag.
 * - `externalDocs` is printed as a `@see` tag.
 *
 * @param docs The annotations to render
 * @param options Additional tags to render
 * @returns The JSDoc comment, or an empty string if there's nothing to render
 */
export function renderJsDoc(docs: Annotations | undefined, options: JsDocOptions = {}): string {
  const description = textLines(docs?.description);
  const lines: string[] = docs?.deprecated === true ? [] : description;
  const tags: string[] = [];

  if (docs?.deprecated === true) {
    tags.push(...prefixFirstLine("@deprecated ", description));
  }
  if (docs?.["x-remarks"] !== undefined) {
    tags.push(...prefixFirstLine("@remarks ", textLines(docs["x-remarks"])));
  }
  if (docs?.externalDocs !== undefined) {
    tags.push(`@see {@link ${docs.externalDocs.url}}`);
  }
  tags.push(...(options.tags ?? []));

  if (tags.length > 0) {
    if (lines.length > 0) {
      lines.push("");
    }
    lines.push(...tags);
  }

  if (lines.length === 0) {
    return "";
  }
  if (lines.length === 1) {
    return `/** ${lines[0]} */`;
  }
  return ["/**", ...lines.map((line) => (line === "" ? " *" : ` * ${line}`)), " */"].join("\n");
}
