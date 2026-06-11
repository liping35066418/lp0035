import type { ProcessMode, StyleType, ProcessRequest, ProcessResult } from '../../shared/types';
import { styleEngine } from './styleEngine.js';
import { calculateSimilarity, findDuplicateSpans } from '../utils/similarity.js';
import { sensitiveFilter } from '../utils/sensitiveFilter.js';
import { cacheService } from './cacheService.js';

class NlpService {
  async processText(
    originalText: string,
    mode: ProcessMode,
    style: StyleType,
    options: Partial<ProcessRequest> = {}
  ): Promise<Omit<ProcessResult, 'id' | 'sensitiveWords'>> {
    const cacheKey = `${mode}:${style}:${originalText}`;
    const cached = cacheService.get(originalText, mode, style);
    if (cached) {
      return {
        original: originalText,
        processed: cached.processed,
        similarity: cached.similarity,
        duplicateSpans: findDuplicateSpans(originalText, cached.processed),
        style,
        wordCount: {
          original: originalText.length,
          processed: cached.processed.length
        }
      };
    }

    let processed = originalText;

    switch (mode) {
      case 'polish':
        processed = this.polishText(processed);
        break;
      case 'rewrite':
        processed = this.rewriteText(processed);
        break;
      case 'restructure':
        processed = this.restructureText(processed);
        break;
    }

    processed = styleEngine.applyStyle(processed, style);

    if (options.keywords && options.keywords.length > 0) {
      processed = this.implantKeywords(processed, options.keywords);
    }

    if (options.expandRatio) {
      processed = this.expandText(processed, options.expandRatio);
    }
    if (options.shrinkRatio) {
      processed = this.shrinkText(processed, options.shrinkRatio);
    }

    const similarity = calculateSimilarity(originalText, processed);
    const duplicateSpans = findDuplicateSpans(originalText, processed);

    cacheService.set(originalText, mode, style, processed, similarity);

    return {
      original: originalText,
      processed,
      similarity,
      duplicateSpans,
      style,
      wordCount: {
        original: originalText.length,
        processed: processed.length
      }
    };
  }

  private polishText(text: string): string {
    let result = text;

    result = result.replace(/[，,]+/g, '，');
    result = result.replace(/[。.]+/g, '。');
    result = result.replace(/[！!]+/g, '！');
    result = result.replace(/[？?]+/g, '？');
    result = result.replace(/[；;]+/g, '；');
    result = result.replace(/\s+/g, ' ');
    result = result.replace(/([，。！？；])\1+/g, '$1');

    const polishPatterns: Array<[RegExp, string]> = [
      [/的的/g, '的'],
      [/了了/g, '了'],
      [/是是/g, '是'],
      [/很非常/g, '非常'],
      [/非常很/g, '非常'],
      [/大概可能/g, '可能'],
      [/也许大概/g, '也许'],
      [/的情况/g, ''],
      [/的问题/g, ''],
      [/进行了?/g, ''],
      [/做出了?/g, '做'],
      [/给予了?/g, '给'],
      [/加以/g, ''],
      [/的话[,，]/g, '，'],
      [/其实[,，]/g, ''],
      [/然后[,，]/g, '，'],
      [/所以说[,，]/g, '所以，'],
      [/但是却/g, '却'],
      [/然而却/g, '却']
    ];

    for (const [pattern, replacement] of polishPatterns) {
      result = result.replace(pattern, replacement);
    }

    const connectors = ['此外', '同时', '另外', '与此同时', '不仅如此', '值得一提的是'];
    const sentences = result.split(/(?<=[。！？])/).filter(Boolean);
    if (sentences.length > 3) {
      const idx = Math.floor(Math.random() * (sentences.length - 2)) + 1;
      if (!connectors.some(c => sentences[idx].startsWith(c))) {
        const conn = connectors[Math.floor(Math.random() * connectors.length)];
        sentences[idx] = conn + '，' + sentences[idx].trim();
      }
      result = sentences.join('');
    }

    return result.trim();
  }

  private rewriteText(text: string): string {
    let result = text;

    const synonymMap: Array<[RegExp, string[]]> = [
      [/优秀/g, ['出色', '卓越', '优秀', '杰出']],
      [/重要/g, ['关键', '核心', '重要', '首要']],
      [/使用/g, ['运用', '使用', '采用', '借助']],
      [/提高/g, ['提升', '提高', '增强', '优化']],
      [/改善/g, ['改进', '改善', '完善', '优化']],
      [/增加/g, ['增添', '增加', '扩充', '丰富']],
      [/减少/g, ['降低', '减少', '削减', '压缩']],
      [/开始/g, ['启动', '开始', '开启', '着手']],
      [/完成/g, ['实现', '完成', '达成', '做好']],
      [/发展/g, ['推进', '发展', '拓展', '壮大']],
      [/解决/g, ['破解', '解决', '处理', '化解']],
      [/提供/g, ['供给', '提供', '供应', '给到']],
      [/支持/g, ['支撑', '支持', '保障', '拥护']],
      [/了解/g, ['掌握', '了解', '熟知', '洞察']],
      [/发现/g, ['察觉', '发现', '挖掘', '探索']]
    ];

    for (const [pattern, synonyms] of synonymMap) {
      result = result.replace(pattern, () => {
        return synonyms[Math.floor(Math.random() * synonyms.length)];
      });
    }

    const sentences = result.split(/(?<=[。！？])/).filter(Boolean);
    const rewritten = sentences.map(s => {
      const clauses = s.split(/[,，]/);
      if (clauses.length > 1 && Math.random() > 0.4) {
        const last = clauses.pop()!;
        clauses.unshift(last);
        s = clauses.join('，');
      }
      if (s.length > 15 && Math.random() > 0.5) {
        const mid = Math.floor(s.length / 2);
        s = s.slice(0, mid) + '——' + s.slice(mid);
      }
      return s;
    });

    return rewritten.join('');
  }

  private restructureText(text: string): string {
    const sentences = text.split(/(?<=[。！？])/).filter(s => s.trim());

    if (sentences.length <= 1) {
      return this.rewriteText(text);
    }

    const shuffled = [...sentences];
    for (let i = shuffled.length - 1; i > 0; i--) {
      if (Math.random() > 0.3) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
    }

    const transitions = ['首先', '其次', '再者', '随后', '紧接着', '在此基础上', '最后'];
    const restructured = shuffled.map((sentence, idx) => {
      let s = sentence.trim();
      if (idx > 0 && idx < transitions.length && Math.random() > 0.4) {
        if (!s.startsWith(transitions[idx])) {
          s = transitions[idx] + '，' + s;
        }
      }
      return s;
    });

    let result = restructured.join('');
    result = this.polishText(result);
    return result;
  }

  implantKeywords(text: string, keywords: string[]): string {
    let result = text;
    const sentences = result.split(/(?<=[。！？])/).filter(Boolean);

    for (const keyword of keywords) {
      if (result.includes(keyword)) continue;

      const punctuationBefore = ['，', '。', '！', '？', '；', ' '];
      const punctuationAfter = ['，', '。', '！', '？', '；', ' '];
      const positions: Array<{ idx: number; weight: number }> = [];

      for (let i = 0; i < sentences.length; i++) {
        const weight = i === 0 ? 3 : i === sentences.length - 1 ? 2 : 1;
        positions.push({ idx: i, weight });
      }

      if (positions.length > 0) {
        const totalWeight = positions.reduce((s, p) => s + p.weight, 0);
        let rand = Math.random() * totalWeight;
        let chosenIdx = positions[0].idx;
        for (const p of positions) {
          rand -= p.weight;
          if (rand <= 0) {
            chosenIdx = p.idx;
            break;
          }
        }

        const sent = sentences[chosenIdx];
        const insertPos = Math.floor(Math.random() * Math.max(1, sent.length - 1));
        const before = sent[insertPos - 1] || '';
        const after = sent[insertPos] || '';

        let kw = keyword;
        if (!punctuationBefore.includes(before) && before) kw = '，' + kw;
        if (!punctuationAfter.includes(after) && after) kw = kw + '，';

        sentences[chosenIdx] = sent.slice(0, insertPos) + kw + sent.slice(insertPos);
      }
    }

    return sentences.join('');
  }

  expandText(text: string, ratio: number): string {
    if (ratio <= 1) return text;

    const targetLength = Math.floor(text.length * ratio);
    let result = text;
    let iterations = 0;
    const maxIterations = 5;

    const expansions = [
      (s: string) => {
        const sentences = s.split(/(?<=[。！？])/).filter(Boolean);
        const expanded = sentences.map(sent => {
          if (sent.length > 10 && Math.random() > 0.4) {
            const details = [
              '在实际应用中', '从长远来看', '值得关注的是',
              '从客观角度而言', '结合具体情况分析', '综合各方面因素'
            ];
            if (Math.random() > 0.5) {
              const d = details[Math.floor(Math.random() * details.length)];
              return d + '，' + sent;
            }
          }
          return sent;
        });
        return expanded.join('');
      },
      (s: string) => {
        const adjectives = ['显著的', '重要的', '积极的', '有效的', '关键的', '核心的', '实际的'];
        return s.replace(/([，。！？])([\u4e00-\u9fa5]{2,3})([，。！？])/g, (m, p1, word, p2) => {
          if (Math.random() > 0.6) {
            const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
            return `${p1}${adj}${word}${p2}`;
          }
          return m;
        });
      },
      (s: string) => {
        if (Math.random() > 0.5) {
          const examples = [
            '举例来说', '具体而言', '例如', '特别是'
          ];
          const sentences = s.split(/(?<=[。！？])/);
          if (sentences.length > 1) {
            const mid = Math.floor(sentences.length / 2);
            const ex = examples[Math.floor(Math.random() * examples.length)];
            sentences.splice(mid, 0, `${ex}，这一点尤为突出。`);
            return sentences.join('');
          }
        }
        return s;
      }
    ];

    while (result.length < targetLength && iterations < maxIterations) {
      const expander = expansions[iterations % expansions.length];
      const expanded = expander(result);
      if (expanded.length > result.length) {
        result = expanded;
      }
      iterations++;
    }

    return result.slice(0, Math.floor(targetLength * 1.1));
  }

  shrinkText(text: string, ratio: number): string {
    if (ratio >= 1) return text;
    const targetLength = Math.max(10, Math.floor(text.length * ratio));

    let result = text;

    const wordsToRemove = [
      /其实[,，]/g, /然后[,，]/g, /所以说/g, /但是却/g, /然而却/g,
      /可能会/g, /基本上/g, /大概[,，]/g, /似乎[,，]/g, /好像[,，]/g,
      /在一定程度上/g, /或多或少/g, /可以说/g, /应该说/g
    ];

    for (const pattern of wordsToRemove) {
      result = result.replace(pattern, '');
    }

    const phrases = result.split(/(?<=[。！？；])/).filter(Boolean);
    if (phrases.length > 2) {
      const keepCount = Math.max(2, Math.ceil(phrases.length * ratio));
      const scored = phrases.map((p, i) => ({
        phrase: p,
        score: Math.abs(i - phrases.length / 2) + (p.length > 15 ? 0 : 2)
      }));
      scored.sort((a, b) => a.score - b.score);
      const kept = scored.slice(0, keepCount).sort((a, b) =>
        phrases.indexOf(a.phrase) - phrases.indexOf(b.phrase)
      );
      result = kept.map(k => k.phrase).join('');
    }

    if (result.length > targetLength * 1.2) {
      result = result.slice(0, targetLength);
      const lastPunct = Math.max(
        result.lastIndexOf('。'),
        result.lastIndexOf('！'),
        result.lastIndexOf('？'),
        result.lastIndexOf('；')
      );
      if (lastPunct > targetLength * 0.6) {
        result = result.slice(0, lastPunct + 1);
      } else {
        result += '...';
      }
    }

    return result;
  }

  checkSensitive(texts: string[]) {
    const results = texts.map(t => sensitiveFilter.check(t));
    const allWords = [...new Set(results.flatMap(r => r.sensitiveWords))];
    const levels = results.map(r => r.highestLevel);
    const highest = levels.some(l => l === 'high') ? 'high' :
      levels.some(l => l === 'medium') ? 'medium' :
        levels.some(l => l === 'low') ? 'low' : 'none';

    return {
      hasSensitive: allWords.length > 0,
      words: allWords,
      highestLevel: highest,
      details: results
    };
  }
}

export const nlpService = new NlpService();
export { NlpService };
