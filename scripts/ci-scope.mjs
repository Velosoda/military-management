import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export function requiresFullChecks(files) {
  // A narrow allowlist: configuration, scripts, assets and unknown paths run all gates.
  return (
    files.length === 0 || files.some((file) => file !== 'README.md' && !/^docs\/.+\.md$/.test(file))
  );
}

export function checkScope(eventName, event, head, diff) {
  const base =
    eventName === 'pull_request'
      ? event.pull_request?.base?.sha
      : eventName === 'push'
        ? event.before
        : undefined;
  if (!base || /^0+$/.test(base)) return true;
  try {
    return requiresFullChecks(diff(base, head).split('\0').filter(Boolean));
  } catch {
    // Missing history must never turn an unknown change into a skipped quality gate.
    return true;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const full = checkScope(
    process.env.GITHUB_EVENT_NAME,
    event,
    process.env.GITHUB_SHA,
    (base, head) =>
      execFileSync('git', ['diff', '--no-renames', '--name-only', '-z', base, head, '--'], {
        encoding: 'utf8'
      })
  );
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `full=${full}\n`);
  console.log(full ? 'Full code checks required' : 'Documentation-only: formatting required');
}
