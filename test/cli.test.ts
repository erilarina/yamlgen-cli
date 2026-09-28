import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs, run } from '../src/cli.ts';

class Collector {
  text = '';
  write(chunk: string): boolean {
    this.text += chunk;
    return true;
  }
}

async function withTemplate(source: string, fn: (file: string) => Promise<void>): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), 'yamlgen-'));
  const file = join(dir, 'deploy.yml');
  await writeFile(file, source, 'utf8');
  try {
    await fn(file);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test('parses strict and jsonl flags', () => {
  const options = parseArgs(['deploy.yml', '--strict', '--jsonl']);

  assert.equal(options.file, 'deploy.yml');
  assert.equal(options.strict, true);
  assert.equal(options.jsonl, true);
});

test('renders a template to stdout', async () => {
  await withTemplate('service: ${SERVICE}\n', async (file) => {
    const stdout = new Collector();
    const stderr = new Collector();
    const code = await run([file], { SERVICE: 'payments' }, stdout, stderr);

    assert.equal(code, 0);
    assert.equal(stdout.text, 'service: payments\n');
    assert.equal(stderr.text, '');
  });
});

test('strict mode exits 2 and writes no yaml', async () => {
  await withTemplate('token: ${TOKEN}\n', async (file) => {
    const stdout = new Collector();
    const stderr = new Collector();
    const code = await run([file, '--strict'], {}, stdout, stderr);

    assert.equal(code, 2);
    assert.equal(stdout.text, '');
    assert.match(stderr.text, /missing env: TOKEN/);
  });
});

test('jsonl mode writes one object per missing key', async () => {
  await withTemplate('${ZONE}\n${APP}\n', async (file) => {
    const stdout = new Collector();
    const stderr = new Collector();
    const code = await run([file, '--strict', '--jsonl'], {}, stdout, stderr);

    assert.equal(code, 2);
    assert.equal(stdout.text, '');
    assert.match(stderr.text, /missing_env/);
    assert.match(stderr.text, /APP/);
    assert.match(stderr.text, /ZONE/);
  });
});
