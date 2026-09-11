import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/target/**',
      '**/gen/**',
      '**/build/**',
      '**/coverage/**',
      '**/playwright-report/**',
      '**/test-results/**',
      '.cache/**'
    ]
  },
  {
    files: ['**/*.{js,mjs,ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaVersion: 'latest', sourceType: 'module' }
    },
    plugins: { '@typescript-eslint': tsPlugin },
    rules: {
      'no-debugger': 'error',
      'no-duplicate-imports': 'error',
      'no-unreachable': 'error',
      eqeqeq: 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'redux',
                'redux/*',
                'react-redux',
                'react-redux/*',
                '@reduxjs/toolkit',
                '@reduxjs/toolkit/*'
              ],
              message:
                'Redux is permitted only inside Recharts dependencies, not in application code (ENV-02-T06).'
            }
          ]
        }
      ],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'error'
    }
  },
  {
    files: ['packages/{domain,simulation}/**/*.{ts,tsx,js,mjs}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            'redux',
            'redux/*',
            'react-redux',
            'react-redux/*',
            '@reduxjs/toolkit',
            '@reduxjs/toolkit/*',
            'react',
            'react/*',
            'react-dom',
            'react-dom/*',
            '@tauri-apps/*',
            '@military-management/desktop',
            '@military-management/application',
            '@military-management/persistence'
          ]
        }
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Simulation randomness must use an explicit seeded RNG.'
        }
      ]
    }
  }
];
