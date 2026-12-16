import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ACTIONS_DIR = join(process.cwd(), 'src/actions');
const AUTH_GUARD = /requireAdmin\s*\(|requireSession\s*\(|getSession\s*\(/;

function listActionFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);

    if (statSync(fullPath).isDirectory()) {
      return listActionFiles(fullPath);
    }

    return fullPath.endsWith('.ts') && !fullPath.endsWith('.test.ts') ? [fullPath] : [];
  });
}

function exportedActionBodies(source: string) {
  const results: Array<{ name: string; prefix: string }> = [];
  const declaration = /export\s+async\s+function\s+(\w+)\s*\(/g;

  for (const match of source.matchAll(declaration)) {
    const name = match[1];
    const start = match.index ?? 0;
    const afterParams = source.slice(start);
    const bodyStart = afterParams.search(/\{\s*\n/);

    if (bodyStart === -1) continue;

    results.push({
      name,
      prefix: afterParams.slice(bodyStart, bodyStart + 500),
    });
  }

  return results;
}

describe('server action authorization guardrail', () => {
  it('requires every exported server action to start with an auth check', () => {
    const files = listActionFiles(ACTIONS_DIR);
    const violations: string[] = [];

    for (const file of files) {
      const source = readFileSync(file, 'utf8');

      if (!source.trimStart().startsWith("'use server'")) {
        continue;
      }

      const actions = exportedActionBodies(source);

      for (const action of actions) {
        if (!AUTH_GUARD.test(action.prefix)) {
          violations.push(`${file.replace(process.cwd() + '/', '')}: ${action.name}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
