import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  createScenarioRegistry,
  peacefulSmallArmy,
  exportArmyPlan,
  parseArmyConfiguration,
  type PeacefulArmy
} from '../packages/scenarios/src/index';

function run() {
  const [id, ...args] = process.argv.slice(2);
  if (id !== 'peaceful-small-army')
    throw new Error(
      'Usage: scenario:generate peaceful-small-army [--seed <uint64>] [--config <json-file>]'
    );
  const options = new Map<string, string>();
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i],
      value = args[i + 1];
    if (!['--seed', '--config'].includes(key) || value === undefined || options.has(key))
      throw new Error('Invalid or duplicate scenario argument');
    options.set(key, value);
  }
  const seedText = options.get('--seed') ?? '42';
  if (!/^(0|[1-9]\d*)$/.test(seedText))
    throw new Error('Seed must be canonical unsigned decimal text');
  const configPath = options.get('--config');
  const config = configPath
    ? parseArmyConfiguration(JSON.parse(readFileSync(configPath, 'utf8')))
    : undefined;
  const registry = createScenarioRegistry<PeacefulArmy>();
  registry.register(peacefulSmallArmy(config));
  const snapshot = registry.build(id, BigInt(seedText)).snapshot();
  if (!snapshot.invariants.passed) throw new Error('Scenario invariants failed');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const campaignId = randomUUID(); // Export identity only; never generation entropy.
  const filename = `campaign-${new Date().toISOString().replace(/[:.]/g, '-')}-${campaignId}.sqlite`;
  const result = spawnSync(
    'cargo',
    [
      'run',
      '--quiet',
      '--locked',
      '--manifest-path',
      path.join(root, 'packages/persistence/Cargo.toml'),
      '--target-dir',
      path.join(root, 'apps/desktop/src-tauri/target'),
      '--bin',
      'mm-scenario',
      '--',
      campaignId,
      filename
    ],
    {
      cwd: root,
      input: JSON.stringify(exportArmyPlan(snapshot.state)),
      encoding: 'utf8',
      stdio: ['pipe', 'inherit', 'inherit'],
      windowsHide: true
    }
  );
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`Native scenario export failed (${result.status ?? 'terminated'})`);
}
try {
  run();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
