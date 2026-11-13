import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier';
import importHelpers from 'eslint-plugin-import-helpers';
import { defineConfig, globalIgnores } from 'eslint/config';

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
  ]),
]);

export default eslintConfig;
