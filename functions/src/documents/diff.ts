/**
 * US-078 -- Redline / Diff Generation
 *
 * Compares two contract text versions and produces HTML highlighting
 * insertions and deletions.
 */

/**
 * Simple word-level diff that produces HTML with insertions (green) and
 * deletions (red strikethrough).
 *
 * Uses a basic longest-common-subsequence approach on word arrays.
 * For production use, consider integrating diff-match-patch.
 */
export function generateDiff(textA: string, textB: string): string {
  const wordsA = tokenize(textA);
  const wordsB = tokenize(textB);
  const lcs = longestCommonSubsequence(wordsA, wordsB);

  const parts: string[] = [];
  let ia = 0;
  let ib = 0;
  let il = 0;

  while (il < lcs.length) {
    // Deletions from A
    while (ia < wordsA.length && wordsA[ia] !== lcs[il]) {
      parts.push(`<del style="background:#fecaca;text-decoration:line-through;color:#991b1b">${esc(wordsA[ia])}</del>`);
      ia++;
    }
    // Insertions from B
    while (ib < wordsB.length && wordsB[ib] !== lcs[il]) {
      parts.push(`<ins style="background:#bbf7d0;text-decoration:none;color:#166534">${esc(wordsB[ib])}</ins>`);
      ib++;
    }
    // Common word
    parts.push(esc(lcs[il]));
    ia++;
    ib++;
    il++;
  }

  // Remaining deletions
  while (ia < wordsA.length) {
    parts.push(`<del style="background:#fecaca;text-decoration:line-through;color:#991b1b">${esc(wordsA[ia])}</del>`);
    ia++;
  }
  // Remaining insertions
  while (ib < wordsB.length) {
    parts.push(`<ins style="background:#bbf7d0;text-decoration:none;color:#166534">${esc(wordsB[ib])}</ins>`);
    ib++;
  }

  return parts.join(" ");
}

function tokenize(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function longestCommonSubsequence(a: string[], b: string[]): string[] {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1] + 1
        : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }

  const result: string[] = [];
  let i = m, j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) {
      result.unshift(a[i - 1]);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }
  return result;
}
