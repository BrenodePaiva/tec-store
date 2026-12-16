import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'json-summary'],
      reportsDirectory: './coverage',
      // Core business and delivery logic must stay well covered; generated
      // Prisma code, static UI pages and test doubles are excluded.
      include: [
        'src/modules/*/domain/**/*.ts',
        'src/modules/*/application/**/*.ts',
        'src/shared/**/*.ts',
      ],
      exclude: [
        'src/**/*.test.ts',
        'src/**/testing/**',
        'src/**/*.d.ts',
        'src/**/ports/**',
        'src/**/index.ts',
        'src/**/deps.ts',
        'src/**/types.ts',
        'src/**/category-deps.ts',
        'src/**/product-deps.ts',
      ],
      thresholds: {
        statements: 80,
        branches: 70,
        functions: 80,
        lines: 80,
        'src/modules/*/domain/**/*.ts': {
          statements: 85,
          branches: 70,
          functions: 85,
          lines: 85,
        },
        'src/modules/*/application/**/*.ts': {
          statements: 80,
          branches: 65,
          functions: 65,
          lines: 80,
        },
      },
    },
  },
});
