# yamlgen-cli

Render a YAML template with environment variables and fail fast when required keys are missing.

```sh
node --experimental-strip-types src/cli.ts deploy.yml --strict
```

Given `deploy.yml`:

```yaml
service: ${SERVICE}
image: ${IMAGE:-ghcr.io/acme/api:latest}
replicas: ${REPLICAS:-2}
```

and `SERVICE=payments`, the command prints:

```yaml
service: payments
image: ghcr.io/acme/api:latest
replicas: 2
```

Missing keys are reported together. Strict mode exits with code `2` and writes nothing to stdout.

## How it works

The renderer scans the template for `${NAME}` and `${NAME:-fallback}` placeholders. Values come from the process environment unless a fallback is supplied. In non-strict mode unresolved placeholders are left unchanged so the output remains inspectable.

## Template syntax

| Form | Behaviour |
| --- | --- |
| `${NAME}` | Replaced with the environment value. |
| `${NAME:-text}` | Uses `text` when `NAME` is unset. |
| `$${NAME}` | Not special; the leading `$` is preserved. |

Only uppercase and lowercase ASCII letters, digits, and underscores are valid in names.

## Options

| Flag | Description |
| --- | --- |
| `--strict` | Exit `2` when any placeholder has no value. |
| `--jsonl` | Write diagnostics to stderr as JSON Lines. |
| `--help` | Print usage and exit `0`. |

## JSONL diagnostics

With `--jsonl`, each missing key becomes one line on stderr:

```json
{"event":"missing_env","key":"IMAGE","file":"deploy.yml"}
{"event":"missing_env","key":"SERVICE","file":"deploy.yml"}
```

A successful render emits a final summary:

```json
{"event":"render","file":"deploy.yml","replacements":3,"missing":0}
```

## Project layout

- `src/template.ts` — placeholder scanner and renderer.
- `src/cli.ts` — argument parsing, file I/O, and exit codes.
- `test/template.test.ts` — renderer behaviour.
- `test/cli.test.ts` — command-line contracts.

## Development

```sh
git clone https://github.com/erilarina/yamlgen-cli.git
cd yamlgen-cli
node --experimental-strip-types --test
```

The project has no runtime dependencies. Node 22 or newer is required for built-in TypeScript stripping.

## Limitations

This is a template renderer, not a full YAML parser. It preserves comments and formatting because it edits text directly. The `$${NAME}` form is not an escape; use a literal fallback or avoid the sequence when the value is not meant as a placeholder.

Released under the MIT license.
