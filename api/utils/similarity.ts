import type { DuplicateLevel, DuplicateSpan } from '../../shared/types';

export function calculateSimilarity(text1: string, text2: string): number {
  const chars1 = [...new Set(text1.replace(/\s/g, ''))];
  const chars2 = [...new Set(text2.replace(/\s/g, ''))];
  if (chars1.length === 0 && chars2.length === 0) return 100;

  const union = new Set([...chars1, ...chars2]);
  const intersection = chars1.filter(c => chars2.includes(c));
  const jaccard = intersection.length / union.size;

  const words1 = text1.split(/[\s,。.!?！？，、；;]+/).filter(Boolean);
  const words2 = text2.split(/[\s,。.!?！？，、；;]+/).filter(Boolean);
  const wordUnion = new Set([...words1, ...words2]);
  const wordIntersection = words1.filter(w => words2.includes(w));
  const wordJaccard = wordUnion.size === 0 ? 0 : wordIntersection.length / wordUnion.size;

  return Math.round((jaccard * 0.4 + wordJaccard * 0.6) * 100);
}

export function findDuplicateSpans(original: string, processed: string): DuplicateSpan[] {
  const spans: DuplicateSpan[] = [];
  if (!original || !processed) return spans;

  const minLength = 4;
  const origChars = [...original];
  const procChars = [...processed];

  let i = 0;
  while (i < procChars.length) {
    let maxMatch = 0;
    let maxJ = -1;

    for (let j = 0; j < origChars.length; j++) {
      let match = 0;
      while (
        i + match < procChars.length &&
        j + match < origChars.length &&
        procChars[i + match] === origChars[j + match] &&
        !/\s/.test(procChars[i + match])
      ) {
        match++;
      }
      if (match > maxMatch) {
        maxMatch = match;
        maxJ = j;
      }
    }

    if (maxMatch >= minLength && maxJ >= 0) {
      let level: DuplicateLevel = 'low';
      if (maxMatch >= 12) level = 'high';
      else if (maxMatch >= 8) level = 'medium';

      spans.push({ start: i, end: i + maxMatch, level });
      i += maxMatch;
    } else {
      i++;
    }
  }

  return spans;
}

export function longestCommonSubstring(s1: string, s2: string): string {
  if (!s1 || !s2) return '';
  const m = s1.length;
  const n = s2.length;
  let maxLen = 0;
  let endIdx = 0;
  const dp: number[] = new Array(n + 1).fill(0);

  for (let i = 1; i <= m; i++) {
    let prev = 0;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (s1[i - 1] === s2[j - 1]) {
        dp[j] = prev + 1;
        if (dp[j] > maxLen) {
          maxLen = dp[j];
          endIdx = i;
        }
      } else {
        dp[j] = 0;
      }
      prev = temp;
    }
  }
  return s1.substring(endIdx - maxLen, endIdx);
}

export function cosineSimilarity(text1: string, text2: string): number {
  const freq1 = getTermFrequency(text1);
  const freq2 = getTermFrequency(text2);
  const allTerms = new Set([...Object.keys(freq1), ...Object.keys(freq2)]);
  let dotProduct = 0;
  let norm1 = 0;
  let norm2 = 0;

  for (const term of allTerms) {
    const v1 = freq1[term] || 0;
    const v2 = freq2[term] || 0;
    dotProduct += v1 * v2;
    norm1 += v1 * v1;
    norm2 += v2 * v2;
  }

  if (norm1 === 0 || norm2 === 0) return 0;
  return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
}

function getTermFrequency(text: string): Record<string, number> {
  const freq: Record<string, number> = {};
  const chars = [...text.replace(/\s/g, '')];
  for (let i = 0; i < chars.length - 1; i++) {
    const bigram = chars[i] + chars[i + 1];
    freq[bigram] = (freq[bigram] || 0) + 1;
  }
  for (const c of chars) {
    freq[c] = (freq[c] || 0) + 0.5;
  }
  return freq;
}
