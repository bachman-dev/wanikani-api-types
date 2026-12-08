# @bachman-dev/wanikani-api-schema

The internal, single source of truth for the WaniKani API schema, written as [OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.1.html) documents in TypeScript. The type definitions in `@bachman-dev/wanikani-api-types` and the runtime schema in `@bachman-dev/wanikani-api-valibot` and `@bachman-dev/wanikani-api-zod` are generated from it by the `wanikani-api-schema` CLI; their `src/` files (other than `lang/` folders) shouldn't be edited by hand.

## Layout

- `src/v20170710/` (`@bachman-dev/wanikani-api-schema/v20170710`): the `20170710` API revision. Each file is a module: a fragment of the revision's OpenAPI document holding the `components` generated into the file of the same name, e.g. `assignments.ts` generates `src/v20170710/assignments.ts` in every package; it also holds the `paths` of those resources. `index.ts` holds the revision's `info`, `security`, `tags`, custom error messages, and its list of modules (`x-modules`). `http.ts` isn't a module: it holds what the paths share, i.e. the authentication scheme, request and response headers, and error responses.
- `src/index.ts`: `revisions`, every revision a generator generates, oldest first; and `revision`, the latest.
- `src/core/` (`@bachman-dev/wanikani-api-schema/core`): the OpenAPI types, building and validating a revision's document, and helpers for writing generators.
- `src/cli.ts` and `src/bin.ts`: the `wanikani-api-schema` CLI.

## Changing the Schema

1. Edit the components in `src/<revision>/<module>.ts` like you would an OpenAPI document; a component may reference one in any other module with `$ref`, and imports between generated files are worked out from those references. Docs (`description`, `externalDocs`, ...) given to a component or property are printed above it in every generated package.
2. Run `pnpm generate` from the repository root; this builds the schema package, then runs each package's generator through the CLI.
3. Commit the regenerated files along with the schema change.

Building a revision validates it, and fails listing every problem: unsupported keywords (which generators would otherwise ignore), missing references or messages, components or modules depending on each other in a cycle, and problems with paths. CI runs `pnpm generate` and fails if it changes any files, so generated files can't fall out of date.

For example, a resource with a collection:

```ts
import { defineModule } from "../core/index.js";

export default defineModule({
  components: {
    schemas: {
      VoiceActor: {
        description: "Available voice actors used for vocabulary reading pronunciation audio.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#voice-actors" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "id", "object"],
            properties: {
              data: {
                description: "Data for the returned voice actor.",
                type: "object",
                required: ["gender", "name"],
                properties: {
                  gender: { description: "The voice actor's gender.", type: "string", enum: ["female", "male"] },
                  name: { description: "The voice actor's name.", type: "string" },
                },
              },
              id: {
                description: "A unique number identifying the voice actor.",
                $ref: "#/components/schemas/SafeInteger",
              },
              object: { description: "The kind of object returned.", type: "string", const: "voice_actor" },
            },
          },
        ],
      },
    },
  },
});
```

### Paths

Each module describes the API operations of its resources in `paths`, like any OpenAPI document; the revision's operations are documented for other OpenAPI tools, and aren't generated into the packages yet. Paths are combined from every module when the document is built, and each path is tagged with its module (`x-module`).

An operation's query parameters come from a parameters component (e.g. `AssignmentParameters`), named by `x-query`, rather than being listed one by one; when the document is built, each of its properties (including inherited ones) is added to the operation's `parameters`. Arrays are sent as comma-separated values (`style: "form"`, `explode: false`, e.g. `?subject_ids=1,2,3`), and booleans with `x-empty-value` are sent without a value (`allowEmptyValue`, e.g. `?in_review`).

```ts
paths: {
  "/voice_actors": {
    get: {
      operationId: "getVoiceActors",
      tags: ["Voice Actors"],
      summary: "Get all voice actors",
      parameters: getParameters, // The Wanikani-Revision and conditional request headers, from http.ts
      "x-query": "#/components/schemas/VoiceActorParameters",
      responses: {
        200: {
          description: "A page of voice actors.",
          headers: responseHeaders,
          content: { "application/json": { schema: { $ref: "#/components/schemas/VoiceActorCollection" } } },
        },
        ...getResponses, // 304, 401, 429, and any other error
      },
    },
  },
},
```

Validation also checks paths: references exist, each `operationId` is unique, tags and security schemes are defined, path parameters match the path's `{templates}`, and each operation has a successful response.

### Supported Keywords

Schemas use the JSON Schema 2020-12 dialect of OpenAPI 3.1, limited to the keywords below. In the generated code, a definition is a component; a property is optional unless it's listed in `required`.

| Keywords                                                           | Generated as                                                                                       | TypeScript                 | Valibot                           | Zod (Mini)                         |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | -------------------------- | --------------------------------- | ---------------------------------- |
| `$ref`                                                             | A reference to another component                                                                   | `Name`                     | `Name`                            | `Name`                             |
| `$ref` with `minimum`/`maximum`                                    | A number extending another                                                                         | `number & {}`              | `v.pipe(Name, ...)`               | `Name.check(...)`                  |
| `type: "string"`, `format: "date-time"`                            | A string, optionally an ISO-8601 timestamp with an offset                                          | `string`                   | `v.isoTimestamp()`                | `z.iso.datetime({ offset: true })` |
| `type: "integer"` / `"number"`, `minimum`, `maximum`               | A (safe integer) number, with inclusive bounds                                                     | `number`                   | `v.safeInteger()`, `v.minValue()` | `z.int()`, `z.minimum()`           |
| `type: "boolean"`                                                  | A boolean                                                                                          | `boolean`                  | `v.boolean()`                     | `z.boolean()`                      |
| `const`                                                            | A literal                                                                                          | `"value"`                  | `v.literal()`                     | `z.literal()`                      |
| `type: "string"`, `enum`                                           | One of a list of strings                                                                           | `"a" \| "b"`               | `v.picklist()`                    | `z.enum()`                         |
| `type: "array"`, `items`                                           | An array                                                                                           | `T[]`                      | `v.array()`                       | `z.array()`                        |
| `type: "array"`, `prefixItems`, `minItems`, `items`, `uniqueItems` | A tuple, labelled by each item's `title`, with rest `items`                                        | `[first: T, ...rest: T[]]` | `v.tupleWithRest()`               | `z.tuple()`                        |
| `type: "object"`, `properties`, `required`                         | An object                                                                                          | `interface` / `{ ... }`    | `v.object()`                      | `z.object()`                       |
| `allOf` of `$ref`s to objects, and an object                       | An object extending others                                                                         | `interface X extends Y`    | `v.entriesFromObjects()`          | `...Y.shape`                       |
| `allOf` (otherwise)                                                | An intersection                                                                                    | `A & B`                    | `v.intersect()`                   | `z.intersection()`                 |
| `oneOf` / `anyOf`                                                  | A union                                                                                            | `A \| B`                   | `v.union()`                       | `z.union()`                        |
| `oneOf` / `anyOf` with `discriminator`                             | A union of objects with a `const` property                                                         | `A \| B`                   | `v.variant()`                     | `z.discriminatedUnion()`           |
| `type: [T, "null"]`, or a `{ type: "null" }` option                | A nullable value                                                                                   | `T \| null`                | `v.nullable()`                    | `z.nullable()`                     |
| `not: {}`                                                          | A value that's never present                                                                       | `never`                    | `v.never()`                       | `z.never()`                        |
| `description`, `externalDocs`, `deprecated`                        | The doc comment, with a `@see` and `@deprecated` tag; a deprecated schema's `description` says why |                            |                                   |                                    |

### Extensions

JSON Schema describes JSON, so these specification extensions describe what it can't, or what's specific to the generated packages. They're kept in the printed OpenAPI document, where other tools ignore them.

| Extension                                                       | Where                                         | Purpose                                                                                                                                               |
| --------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `x-brand: true`                                                 | A component's string                          | Brands the string with the component's name, so a plain `string` isn't mistaken for it                                                                |
| `x-trim: true`                                                  | A string                                      | Trims surrounding whitespace before validating                                                                                                        |
| `x-empty-value: true`                                           | A boolean query parameter                     | Sent without a value when `true`, and left out when `false`; built into the parameter's `allowEmptyValue`                                             |
| `x-query: "#/components/schemas/X"`                             | An operation                                  | The operation's query parameters are the properties of `X`; they're added to its `parameters` when the document is built                              |
| `x-js-type: "Date"`                                             | `type: "string", format: "date-time"`         | Accepts a JavaScript `Date`, which JSON serializes as a timestamp                                                                                     |
| `x-partial-of: "#/components/schemas/X"`                        | An object                                     | Has every property of `X`, including inherited ones, as optional; the properties are filled in when the document is built                             |
| `x-minimum-ref` / `x-maximum-ref: "#/components/x-constants/X"` | A number                                      | Takes `minimum`/`maximum` from a constant, printed by name; the value is filled in when the document is built                                         |
| `x-messages: { oneOf: "name" }`                                 | A `oneOf`, `anyOf`, `allOf`, or `uniqueItems` | Replaces the error of that keyword with a custom message, from `components["x-messages"]`                                                             |
| `x-type-guard: true`                                            | A component                                   | Runtime schema libraries export an `is<Name>()` type guard                                                                                            |
| `x-inline: true`                                                | A component                                   | Isn't exported; references to it are generated as a copy of its schema                                                                                |
| `x-remarks`                                                     | Any documented schema                         | Printed as a `@remarks` tag                                                                                                                           |
| `components["x-constants"]`                                     | A module                                      | Named constants, e.g. `MAX_LEVEL: { description, const: 60 }`                                                                                         |
| `components["x-messages"]`                                      | A revision                                    | Custom error messages with their default (English) text; each schema library implements them in `src/<revision>/lang/`, exported under the same names |
| `x-type-ref: "#/components/schemas/X"`                          | A constant                                    | Annotates the constant's type with `X`; not a `$ref`, which other OpenAPI tools would resolve in its place                                            |
| `x-module`                                                      | A component or path                           | The module the component is generated into, or the path was written in; set when the document is built                                                |

A component that's only a `$ref` (besides docs) is an alias, generated as another name for the referenced component.

Prefer making each option of a discriminated union its own component, referenced with `$ref`, and listing them in the discriminator's `mapping` (e.g. `Subject` is `Radical`, `Kanji`, `Vocabulary` or `KanaVocabulary`); other OpenAPI tools, like code generators, only tell options apart when they're named components.

## The CLI

```sh
# Print the latest revision's OpenAPI document; e.g. for other OpenAPI tools
pnpm exec wanikani-api-schema openapi > openapi.json
pnpm exec wanikani-api-schema openapi --revision 20170710 --output openapi.json

# Generate a package's src/ files from every revision, with a generator
pnpm exec wanikani-api-schema generate --generator ./generator/index.ts

pnpm exec wanikani-api-schema revisions
pnpm exec wanikani-api-schema --help
```

The schema package needs to be built (`pnpm build`) before the CLI runs.

## Adding a Revision

1. Copy the latest revision's folder to `src/v<revision>/`, change its `info.version`, and update its components.
2. Add it to `revisions` in `src/index.ts`, and as an entry and export in `tsdown.config.ts` and `package.json`.
3. Run `pnpm generate`; each package gets a `src/v<revision>/` folder. Add the folder to each package's exports, and implement its custom messages in each schema library's `src/v<revision>/lang/`.

## Adding a Schema Library

1. Create the package, following the layout of the existing ones (`src/index.ts` exporting the latest revision from `src/v20170710/`).
2. Add `@bachman-dev/wanikani-api-schema` as a dev dependency, and a `generate` script running `wanikani-api-schema generate --generator ./generator/index.ts`.
3. Write `generator/index.ts` (see `packages/valibot/generator/index.ts`), whose default export is a generator from `defineGenerator()`, rendering each kind of shape returned by `shapeOf()`.
4. Implement the revision's custom messages in `src/<revision>/lang/`, exported under the same names.
5. Write tests similar to those of the existing schema libraries.
