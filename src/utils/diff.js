/**
 * Computes a line-by-line LCS diff between original and modified text.
 * Returns unified diff entries and aligned split-view rows.
 */
export function computeLineDiff(originalText = '', modifiedText = '') {
  const origLines = originalText === '' ? [] : originalText.split(/\r?\n/);
  const modLines = modifiedText === '' ? [] : modifiedText.split(/\r?\n/);

  const m = origLines.length;
  const n = modLines.length;

  // Build LCS DP table (sufficient for code snippets up to ~2000 lines)
  const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (origLines[i] === modLines[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const unified = [];
  let i = 0;
  let j = 0;
  let oldLine = 1;
  let newLine = 1;
  let added = 0;
  let removed = 0;
  let unchanged = 0;

  while (i < m && j < n) {
    if (origLines[i] === modLines[j]) {
      unified.push({
        type: 'unchanged',
        oldLineNumber: oldLine++,
        newLineNumber: newLine++,
        content: origLines[i],
      });
      unchanged++;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      unified.push({
        type: 'removed',
        oldLineNumber: oldLine++,
        newLineNumber: null,
        content: origLines[i],
      });
      removed++;
      i++;
    } else {
      unified.push({
        type: 'added',
        oldLineNumber: null,
        newLineNumber: newLine++,
        content: modLines[j],
      });
      added++;
      j++;
    }
  }

  while (i < m) {
    unified.push({
      type: 'removed',
      oldLineNumber: oldLine++,
      newLineNumber: null,
      content: origLines[i],
    });
    removed++;
    i++;
  }

  while (j < n) {
    unified.push({
      type: 'added',
      oldLineNumber: null,
      newLineNumber: newLine++,
      content: modLines[j],
    });
    added++;
    j++;
  }

  // Pair consecutive removed + added blocks into aligned split-view rows
  const splitRows = [];
  let idx = 0;
  while (idx < unified.length) {
    const entry = unified[idx];
    if (entry.type === 'unchanged') {
      splitRows.push({
        left: { lineNumber: entry.oldLineNumber, content: entry.content, type: 'unchanged' },
        right: { lineNumber: entry.newLineNumber, content: entry.content, type: 'unchanged' },
      });
      idx++;
      continue;
    }

    const removedBatch = [];
    const addedBatch = [];
    while (idx < unified.length && unified[idx].type === 'removed') {
      removedBatch.push(unified[idx]);
      idx++;
    }
    while (idx < unified.length && unified[idx].type === 'added') {
      addedBatch.push(unified[idx]);
      idx++;
    }

    const maxLen = Math.max(removedBatch.length, addedBatch.length);
    for (let k = 0; k < maxLen; k++) {
      const rem = removedBatch[k];
      const add = addedBatch[k];
      splitRows.push({
        left: rem
          ? { lineNumber: rem.oldLineNumber, content: rem.content, type: 'removed' }
          : { lineNumber: null, content: '', type: 'empty' },
        right: add
          ? { lineNumber: add.newLineNumber, content: add.content, type: 'added' }
          : { lineNumber: null, content: '', type: 'empty' },
      });
    }
  }

  return {
    unified,
    splitRows,
    stats: { added, removed, unchanged },
    hasChanges: added > 0 || removed > 0,
  };
}
