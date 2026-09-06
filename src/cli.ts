#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { renderTemplate } from './template.ts';

export interface CliOptions {
  file: string;
  strict: boolean;
  jsonl: boolean;
  help: boolean;
}

export interface TextSink {
  write(chunk: string): unknown;
}

export const USAGE = `Usage: yamlgen <template.yml> [--strict] [--jsonl]

Render a YAML template with environment variables.

Options:
  --strict   Exit 2 when a placeholder has no value.
  --jsonl    Write diagnostics to stderr as JSON Lines.
  --help     Show this message.
`;

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { file: '', strict: false, jsonl: false, help: false };

  for (const arg of argv) {
    if (arg === '--strict') options.strict = true;
    else if (arg === '--jsonl') options.jsonl = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg.startsWith('-')) throw new Error(`unknown flag: ${arg}`);
    else if (!options.file) options.file = arg;
    else throw new Error(`unexpected argument: ${arg}`);
  }

  return options;
}

function writeDiagnostics(
  sink: TextSink,
  event: Record<string, string | number>,
  jsonl: boolean,
  message: string,
): void {
  if (jsonl) {
    sink.write(`${JSON.stringify(event)}\n`);
    return;
  }
  sink.write(`${message}\n`);
}

export async function run(
  argv: string[],
  env: Record<string, string | undefined> = process.env,
  stdout: TextSink = process.stdout,
  stderr: TextSink = process.stderr,
): Promise<number> {
  let options: CliOptions;

  try {
    options = parseArgs(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'invalid arguments';
    stderr.write(`${message}\n`);
    return 2;
  }

  if (options.help) {
    stdout.write(USAGE);
    return 0;
  }

  if (!options.file) {
    stderr.write('missing template path\n');
    return 2;
  }

  let source: string;
  try {
    source = await readFile(options.file, 'utf8');
  } catch {
    stderr.write(`cannot read ${options.file}\n`);
    return 1;
  }

  const result = renderTemplate(source, { strict: options.strict, env });

  if (result.missing.length > 0) {
    for (const key of result.missing) {
      writeDiagnostics(
        stderr,
        { event: 'missing_env', key, file: options.file },
        options.jsonl,
        `missing env: ${key}`,
      );
    }

    if (options.strict) {
      return 2;
    }
  }

  stdout.write(result.output.endsWith('\n') ? result.output : `${result.output}\n`);

  if (options.jsonl) {
    stderr.write(`${JSON.stringify({
      event: 'render',
      file: options.file,
      replacements: result.replacements,
      missing: result.missing.length,
    })}\n`);
  }

  return 0;
}

const isMain = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  run(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
