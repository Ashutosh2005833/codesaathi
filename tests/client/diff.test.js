import { describe, it, expect } from 'vitest';
import { computeLineDiff } from '../../src/utils/diff';

describe('src/utils/diff computeLineDiff', () => {
  it('detects identical code with zero changes', () => {
    const code = 'const a = 1;\nconst b = 2;';
    const diff = computeLineDiff(code, code);
    expect(diff.hasChanges).toBe(false);
    expect(diff.stats).toEqual({ added: 0, removed: 0, unchanged: 2 });
    expect(diff.splitRows).toHaveLength(2);
  });

  it('tracks added, removed, and unchanged lines in unified and split views', () => {
    const orig = 'function sum(a, b) {\n  return a - b;\n}';
    const mod = 'function sum(a, b) {\n  // fixed operator\n  return a + b;\n}';
    const diff = computeLineDiff(orig, mod);

    expect(diff.hasChanges).toBe(true);
    expect(diff.stats).toEqual({ added: 2, removed: 1, unchanged: 2 });
    expect(diff.unified.filter((u) => u.type === 'removed')).toHaveLength(1);
    expect(diff.unified.filter((u) => u.type === 'added')).toHaveLength(2);
    expect(diff.splitRows.some((r) => r.left.type === 'empty' && r.right.type === 'added')).toBe(true);
  });

  it('handles empty original or empty modified inputs', () => {
    const addedAll = computeLineDiff('', 'line1\nline2');
    expect(addedAll.stats).toEqual({ added: 2, removed: 0, unchanged: 0 });

    const removedAll = computeLineDiff('line1', '');
    expect(removedAll.stats).toEqual({ added: 0, removed: 1, unchanged: 0 });
  });
});
