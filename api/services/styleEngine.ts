import type { StyleType, ProcessMode } from '../../shared/types';

interface StyleRules {
  prefixPhrases: string[];
  suffixPhrases: string[];
  connectors: string[];
  transitionWords: string[];
  vocabReplacements: Map<string, string>;
  sentenceEndings: string[];
  toneHints: string[];
}

class StyleTransferEngine {
  private styleRules: Map<StyleType, StyleRules>;

  constructor() {
    this.styleRules = new Map();
    this.initFormalRules();
    this.initLivelyRules();
    this.initAncientRules();
    this.initMinimalRules();
  }

  private initFormalRules() {
    const vocab = new Map<string, string>([
      ['好', '优秀'], ['很棒', '卓越'], ['不错', '良好'],
      ['买', '采购'], ['用', '使用'], ['看看', '审阅'],
      ['觉得', '认为'], ['想要', '期望'], ['很多', '众多'],
      ['快', '高效'], ['便宜', '性价比高'], ['东西', '物品'],
      ['大家', '各位同仁'], ['我觉得', '本人认为']
    ]);
    this.styleRules.set('formal', {
      prefixPhrases: ['经研究表明', '根据数据分析', '综上所述', '经过综合评估', '在充分调研的基础上'],
      suffixPhrases: ['，敬请知悉。', '，望周知。', '，请予关注。', '，望予以支持。', '。特此说明。'],
      connectors: ['此外', '与此同时', '鉴于此', '据此', '有鉴于此', '不仅如此'],
      transitionWords: ['首先', '其次', '再者', '最后', '综上', '总体而言'],
      vocabReplacements: vocab,
      sentenceEndings: ['。', '；', '。'],
      toneHints: ['professional', 'objective', 'structured']
    });
  }

  private initLivelyRules() {
    const vocab = new Map<string, string>([
      ['好', '绝绝子'], ['很棒', 'YYDS'], ['不错', '太可了'],
      ['买', '冲'], ['用', '入手'], ['喜欢', '爱了'],
      ['推荐', '安利'], ['便宜', '白菜价'], ['值', '太香了'],
      ['好看', '美爆了'], ['好吃', '绝了'], ['厉害', '牛批']
    ]);
    this.styleRules.set('lively', {
      prefixPhrases: ['姐妹们！', '家人们谁懂啊！', '宝子们看过来！', '救命！', '我宣布！'],
      suffixPhrases: ['，冲鸭！🎉', '，这还不冲？', '，闭眼入！', '，真的绝！✨', '，姐妹们给我锁死！🔒'],
      connectors: ['而且', '重点是', '关键是', '更绝的是', '最最最重要的是'],
      transitionWords: ['首先', '然后', '还有', '最后', '总而言之'],
      vocabReplacements: vocab,
      sentenceEndings: ['！', '～', '！！'],
      toneHints: ['passionate', 'emotional', 'trendy']
    });
  }

  private initAncientRules() {
    const vocab = new Map<string, string>([
      ['好', '善'], ['看', '观'], ['说', '曰'],
      ['我', '吾'], ['你', '君'], ['他', '其'],
      ['很', '甚'], ['不', '未'], ['都', '皆'],
      ['是', '乃'], ['有', '存'], ['人', '者'],
      ['东西', '物'], ['时间', '时'], ['地方', '所']
    ]);
    this.styleRules.set('ancient', {
      prefixPhrases: ['盖闻', '窃以为', '常言道', '古语有云', '夫天地之间'],
      suffixPhrases: ['，岂不快哉！', '，不亦乐乎？', '，是也。', '，呜呼！', '，足矣。'],
      connectors: ['然则', '然而', '故', '是故', '继而', '且夫'],
      transitionWords: ['其一', '其二', '再者', '终章', '概而论之'],
      vocabReplacements: vocab,
      sentenceEndings: ['。', '也。', '焉。', '矣。', '乎？'],
      toneHints: ['classical', 'poetic', 'elegant']
    });
  }

  private initMinimalRules() {
    const vocab = new Map<string, string>([
      ['非常', '很'], ['十分', '很'], ['特别', '相当'],
      ['可以说是', '是'], ['基本上', '基本'], ['可能会', '可能'],
      ['进行', ''], ['做出', '做'], ['加以', ''],
      ['的话', ''], ['的话呢', ''], ['然后', '']
    ]);
    this.styleRules.set('minimal', {
      prefixPhrases: [],
      suffixPhrases: ['。'],
      connectors: ['，', '；'],
      transitionWords: ['', '', ''],
      vocabReplacements: vocab,
      sentenceEndings: ['。'],
      toneHints: ['concise', 'direct', 'clean']
    });
  }

  applyStyle(text: string, style: StyleType): string {
    if (!text) return text;
    const rules = this.styleRules.get(style);
    if (!rules) return text;

    let result = text;

    for (const [from, to] of rules.vocabReplacements) {
      result = result.split(from).join(to);
    }

    const sentences = result.split(/(?<=[。！？.!?;；])/).filter(Boolean);
    const styledSentences = sentences.map((sentence, idx) => {
      let s = sentence.trim();
      if (!s) return s;

      if (style === 'minimal') {
        s = s.replace(/[，,]+/g, '，').replace(/[。.]+/g, '。');
        s = s.replace(/\s+/g, '');
        if (!/[。.！!？?；;]$/.test(s)) s += '。';
        return s;
      }

      if (idx === 0 && rules.prefixPhrases.length > 0) {
        const prefix = rules.prefixPhrases[Math.floor(Math.random() * rules.prefixPhrases.length)];
        if (style === 'ancient') {
          if (!s.startsWith(prefix)) s = prefix + s;
        } else if (style === 'lively' && Math.random() > 0.4) {
          s = prefix + s;
        } else if (style === 'formal' && Math.random() > 0.6 && sentences.length > 2) {
          s = prefix + '，' + s;
        }
      }

      if (idx === sentences.length - 1 && rules.suffixPhrases.length > 0 && Math.random() > 0.5) {
        const suffix = rules.suffixPhrases[Math.floor(Math.random() * rules.suffixPhrases.length)];
        s = s.replace(/[。.！!？?]+$/, '') + suffix;
      }

      if (rules.transitionWords.length > 3 && idx > 0 && idx < sentences.length - 1 && Math.random() > 0.5) {
        const transition = rules.transitionWords[idx % rules.transitionWords.length];
        if (transition) s = transition + '，' + s;
      }

      return s;
    });

    return styledSentences.join(' ');
  }
}

export const styleEngine = new StyleTransferEngine();
export { StyleTransferEngine };
