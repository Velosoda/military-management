import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterEach, describe, expect, it } from 'vitest';
import {
  provision,
  requiredFiles,
  rootDir,
  supportedNode,
  supportedPnpm
} from '../../scripts/environment.mjs';

const temporaryRoots = [];
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mm-bootstrap-'));
  temporaryRoots.push(root);
  for (const file of requiredFiles) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(
      path.join(root, file),
      file === '.env.example' ? 'SETTING=template\n' : '{}\n'
    );
  }
  return root;
}
afterEach(() => {
  for (const root of temporaryRoots.splice(0)) {
    // Only remove direct children created by mkdtemp for this suite.
    if (path.dirname(root) !== os.tmpdir() || !path.basename(root).startsWith('mm-bootstrap-'))
      throw new Error('Unexpected fixture root');
    fs.rmSync(root, { recursive: true, force: true });
  }
});

describe('ENV-01-T02 supported runtime boundaries', () => {
  it.each(['20.11.0', '20.19.0', '22.0.0', '24.13.0'])('accepts Node %s', (version) =>
    expect(supportedNode(version)).toBe(true)
  );
  it.each(['18.20.0', '20.10.9', '25.0.0', '24.0.0-rc.1', 'invalid'])(
    'rejects Node %s',
    (version) => expect(supportedNode(version)).toBe(false)
  );
  it.each(['9.0.0', '9.15.0'])('accepts pnpm %s', (version) =>
    expect(supportedPnpm(version)).toBe(true)
  );
  it.each(['8.15.0', '10.0.0', '9.0.0-beta', undefined])('rejects pnpm %s', (version) =>
    expect(supportedPnpm(version)).toBe(false)
  );
});

describe('ENV-01-T05/T07 non-destructive repository provisioning', () => {
  it('creates configuration once and preserves custom config, manifests and campaign bytes on repeat runs', () => {
    const root = fixture();
    provision(root);
    const config = path.join(root, '.env.local');
    expect(fs.readFileSync(config, 'utf8')).toBe('SETTING=template\n');
    fs.writeFileSync(config, 'SETTING=custom\n');
    const campaign = path.join(root, 'dev-data', 'campaign.db');
    const bytes = Buffer.from([0, 4, 255, 128]);
    fs.writeFileSync(campaign, bytes);
    const manifest = path.join(root, 'apps/desktop/package.json');
    fs.writeFileSync(manifest, '{"custom":true}\n');
    provision(root);
    provision(root);
    expect(fs.readFileSync(config, 'utf8')).toBe('SETTING=custom\n');
    expect(fs.readFileSync(campaign)).toEqual(bytes);
    expect(fs.readFileSync(manifest, 'utf8')).toBe('{"custom":true}\n');
  });
  it('fails before creating configuration when a tracked manifest is missing', () => {
    const root = fixture();
    fs.unlinkSync(path.join(root, 'apps/desktop/package.json'));
    expect(() => provision(root)).toThrow('Missing tracked file');
    expect(fs.existsSync(path.join(root, '.env.local'))).toBe(false);
  });
  it('propagates configuration read errors without reporting successful provisioning', () => {
    const root = fixture();
    // All tracked paths exist, but the template is unreadable as a file.
    const template = path.join(root, '.env.example');
    fs.unlinkSync(template);
    fs.mkdirSync(template);
    expect(() => provision(root)).toThrow();
    expect(fs.existsSync(path.join(root, '.env.local'))).toBe(false);
    expect(fs.statSync(template).isDirectory()).toBe(true);
  });
});

describe('ENV-03-T03 command validation', () => {
  it.each(['invalid', 'unknown'])('%s fails without touching a database', (cmd) => {
    const result = spawnSync(process.execPath, [path.join(rootDir, 'scripts/db.mjs'), cmd]);
    expect(result.status).toBe(1);
  });
});
