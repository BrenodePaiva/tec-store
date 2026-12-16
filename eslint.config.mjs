import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier';
import importHelpers from 'eslint-plugin-import-helpers';
import { defineConfig, globalIgnores } from 'eslint/config';

/**
 * Hexagonal boundaries for feature modules. Layers may only point inwards:
 *
 *   delivery (app/actions/components) -> infrastructure -> application -> domain
 *
 * `no-restricted-imports` is used because it works on the import string, so it
 * also covers deep relative imports between layers.
 */
const moduleBoundaries = [
  {
    files: ['src/modules/*/domain/**/*.{ts,tsx}', 'src/shared/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/app/**',
                '@/actions/**',
                '@/components/**',
                '@/lib/**',
                '@/generated/**',
                '@/modules/*/application/**',
                '@/modules/*/infrastructure/**',
                'next',
                'next/**',
                'server-only',
                'react',
                'react/**',
              ],
              message: 'Domain must stay pure: no framework, IO or outer-layer imports.',
            },
            {
              group: ['../application/**', '../infrastructure/**'],
              message: 'Domain must not depend on application or infrastructure.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/modules/*/application/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/app/**',
                '@/actions/**',
                '@/components/**',
                '@/lib/**',
                '@/generated/**',
                '@/modules/*/infrastructure/**',
                'next',
                'next/**',
                'server-only',
                'react',
                'react/**',
              ],
              message:
                'Application must not know delivery, infrastructure or framework APIs. Inject ports instead.',
            },
            {
              group: ['../infrastructure/**', '../../infrastructure/**'],
              message: 'Application must not import infrastructure directly.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/modules/*/infrastructure/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/app/**', '@/actions/**', '@/components/**'],
              message: 'Infrastructure must not depend on the delivery layer.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/lib/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/modules/*/application/**', '@/modules/*/infrastructure/**'],
              message:
                'src/lib is shared infrastructure/composition only. Business rules belong to src/modules/<feature>.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/app/**/*.{ts,tsx}', 'src/actions/**/*.{ts,tsx}', 'src/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/modules/*/application/**', '@/modules/*/infrastructure/**'],
              message:
                'Use the module public API (@/modules/<feature>) or its domain entry (@/modules/<feature>/domain).',
            },
          ],
        },
      ],
    },
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    plugins: {
      'import-helpers': importHelpers,
    },
    rules: {
      'import-helpers/order-imports': [
        'error',
        {
          groups: ['/^react/', '/^next/', 'module', '/^@\\//', 'parent', 'sibling', 'index'],
          alphabetize: { order: 'asc', ignoreCase: true },
          newlinesBetween: 'always',
        },
      ],
    },
  },
  ...moduleBoundaries,
  prettier,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'src/prisma/contract.d.ts',
    'src/prisma/contract.json',
    'migrations/**',
    '.agents/**',
    '.claude/**',
    '.cursor/**',
    '.devin/**',
    '.opencode/**',
    'coverage/**',
  ]),
]);

export default eslintConfig;
