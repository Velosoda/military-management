import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

const requiredFiles = [
  'package.json',
  'pnpm-workspace.yaml',
  'tsconfig.base.json',
  'vitest.config.mjs',
  'eslint.config.mjs',
  '.env.example',
  'README.md'
];

const requiredDirs = [
  'apps',
  'apps/desktop',
  'apps/ui',
  'packages',
  'packages/application',
  'packages/domain',
  'packages/persistence',
  'packages/scenarios',
  'packages/testing',
  'packages/shared',
  'scripts'
];

const workspaceManifests = {
  'apps/desktop/package.json': {
    name: '@military-management/desktop',
    private: true,
    version: '0.1.0',
    type: 'module',
    scripts: {
      dev: 'echo "Desktop shell is reserved for ENV-02; this package is a bootstrap boundary."',
      build: 'echo "Desktop shell is reserved for ENV-02; this package is a bootstrap boundary."'
    }
  },
  'apps/ui/package.json': {
    name: '@military-management/ui',
    private: true,
    version: '0.1.0',
    type: 'module',
    scripts: {
      dev: 'echo "UI shell is reserved for ENV-02; this package is a bootstrap boundary."',
      build: 'echo "UI shell is reserved for ENV-02; this package is a bootstrap boundary."'
    }
  },
  'packages/application/package.json': {
    name: '@military-management/application',
    private: true,
    version: '0.1.0',
    type: 'module',
    scripts: {
      build: 'echo "Application package reserved for later milestones."'
    }
  },
  'packages/domain/package.json': {
    name: '@military-management/domain',
    private: true,
    version: '0.1.0',
    type: 'module',
    scripts: {
      build: 'echo "Domain package reserved for later milestones."'
    }
  },
  'packages/persistence/package.json': {
    name: '@military-management/persistence',
    private: true,
    version: '0.1.0',
    type: 'module',
    scripts: {
      build: 'echo "Persistence package reserved for later milestones."'
    }
  },
  'packages/scenarios/package.json': {
    name: '@military-management/scenarios',
    private: true,
    version: '0.1.0',
    type: 'module',
    scripts: {
      build: 'echo "Scenarios package reserved for later milestones."'
    }
  },
  'packages/testing/package.json': {
    name: '@military-management/testing',
    private: true,
    version: '0.1.0',
    type: 'module',
    scripts: {
      build: 'echo "Testing package reserved for later milestones."'
    }
  },
  'packages/shared/package.json': {
    name: '@military-management/shared',
    private: true,
    version: '0.1.0',
    type: 'module',
    scripts: {
      build: 'echo "Shared package reserved for later milestones."'
    }
  }
};

for (const dir of requiredDirs) {
  const target = path.join(rootDir, dir);
  fs.mkdirSync(target, { recursive: true });
}

for (const file of requiredFiles) {
  const target = path.join(rootDir, file);
  if (!fs.existsSync(target)) {
    throw new Error(`Missing required file: ${file}`);
  }
}

for (const [relativePath, packageJson] of Object.entries(workspaceManifests)) {
  const target = path.join(rootDir, relativePath);
  if (!fs.existsSync(target)) {
    fs.writeFileSync(target, `${JSON.stringify(packageJson, null, 2)}\n`);
  }
}

console.log('Bootstrap foundation ready. Workspace directories and package boundaries exist.');
