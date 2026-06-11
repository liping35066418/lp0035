interface DfaNode {
  children: Map<string, DfaNode>;
  isEnd: boolean;
  level: 'low' | 'medium' | 'high';
}

interface FilterResult {
  filtered: boolean;
  sensitiveWords: string[];
  maskedText: string;
  highestLevel: 'none' | 'low' | 'medium' | 'high';
}

class SensitiveWordFilter {
  private root: DfaNode;
  private wordLevels: Map<string, 'low' | 'medium' | 'high'>;

  constructor() {
    this.root = this.createNode();
    this.wordLevels = new Map();
    this.buildDefaultDictionary();
  }

  private createNode(): DfaNode {
    return { children: new Map(), isEnd: false, level: 'low' };
  }

  private buildDefaultDictionary() {
    const highSensitive = [
      '色情', '赌博', '毒品', '暴力', '恐怖', '反动', '违法', '枪支', '弹药', '诈骗',
      '传销', '洗钱', '走私', '卖淫', '嫖娼', '吸毒', '贩毒', '抢劫', '盗窃', '杀人'
    ];
    const mediumSensitive = [
      '广告', '推广', '推销', '代购', '刷单', '返利', '加微信', '加QQ', '联系电话',
      '最低价', '全网最低', '秒杀', '跳楼价', '吐血价', '限时优惠', '立即购买'
    ];
    const lowSensitive = [
      '最好', '最佳', '第一', '唯一', '顶级', '极致', '完美', '绝对', '100%', '永久',
      '特效', '速效', '包治', '根治', '不反弹', '无副作用', '国家级', '世界级'
    ];

    for (const word of highSensitive) this.addWord(word, 'high');
    for (const word of mediumSensitive) this.addWord(word, 'medium');
    for (const word of lowSensitive) this.addWord(word, 'low');
  }

  addWord(word: string, level: 'low' | 'medium' | 'high' = 'medium') {
    if (!word) return;
    let node = this.root;
    for (const char of word) {
      if (!node.children.has(char)) {
        node.children.set(char, this.createNode());
      }
      node = node.children.get(char)!;
    }
    node.isEnd = true;
    node.level = level;
    this.wordLevels.set(word, level);
  }

  filter(text: string): FilterResult {
    if (!text) {
      return { filtered: false, sensitiveWords: [], maskedText: text, highestLevel: 'none' };
    }

    const sensitiveWords: string[] = [];
    const chars = [...text];
    const maskedChars = [...chars];
    let highestLevel: 'none' | 'low' | 'medium' | 'high' = 'none';
    const levelPriority = { none: 0, low: 1, medium: 2, high: 3 };

    let i = 0;
    while (i < chars.length) {
      let node = this.root;
      let matchLength = 0;
      let matchLevel: 'low' | 'medium' | 'high' | null = null;

      for (let j = i; j < chars.length; j++) {
        const char = chars[j];
        if (!node.children.has(char)) break;
        node = node.children.get(char)!;
        if (node.isEnd) {
          matchLength = j - i + 1;
          matchLevel = node.level;
        }
      }

      if (matchLength > 0 && matchLevel) {
        const word = chars.slice(i, i + matchLength).join('');
        if (!sensitiveWords.includes(word)) {
          sensitiveWords.push(word);
        }
        for (let k = i; k < i + matchLength; k++) {
          maskedChars[k] = '*';
        }
        if (levelPriority[matchLevel] > levelPriority[highestLevel]) {
          highestLevel = matchLevel;
        }
        i += matchLength;
      } else {
        i++;
      }
    }

    return {
      filtered: sensitiveWords.length > 0,
      sensitiveWords,
      maskedText: maskedChars.join(''),
      highestLevel
    };
  }

  check(text: string): FilterResult {
    return this.filter(text);
  }
}

export const sensitiveFilter = new SensitiveWordFilter();
export type { FilterResult };
