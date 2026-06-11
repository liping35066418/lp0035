import { create } from 'zustand';
import type {
  ProcessMode, StyleType, InputMode, ProcessResult,
  HistoryItem, Tag
} from '@shared/types';

interface WorkbenchState {
  inputMode: InputMode;
  setInputMode: (m: InputMode) => void;

  processMode: ProcessMode;
  setProcessMode: (m: ProcessMode) => void;

  selectedStyle: StyleType;
  setSelectedStyle: (s: StyleType) => void;

  longText: string;
  setLongText: (t: string) => void;

  paragraphTexts: string[];
  setParagraphTexts: (p: string[]) => void;
  addParagraph: () => void;
  removeParagraph: (idx: number) => void;
  updateParagraph: (idx: number, val: string) => void;

  shortTexts: string[];
  setShortTexts: (s: string[]) => void;
  addShortText: () => void;
  removeShortText: (idx: number) => void;
  updateShortText: (idx: number, val: string) => void;

  keywords: string[];
  setKeywords: (k: string[]) => void;
  addKeyword: (k: string) => void;
  removeKeyword: (idx: number) => void;

  expandRatio?: number;
  shrinkRatio?: number;
  setExpandRatio: (r?: number) => void;
  setShrinkRatio: (r?: number) => void;

  isProcessing: boolean;
  setIsProcessing: (b: boolean) => void;

  results: ProcessResult[];
  setResults: (r: ProcessResult[]) => void;

  warnings: string[];
  setWarnings: (w: string[]) => void;

  totalSimilarity: number;
  setTotalSimilarity: (n: number) => void;

  activeTab: 'input' | 'results';
  setActiveTab: (t: 'input' | 'results') => void;

  getInputTexts: () => string[];
  clearAll: () => void;
}

export const useWorkbench = create<WorkbenchState>((set, get) => ({
  inputMode: 'longtext',
  setInputMode: (inputMode) => set({ inputMode }),

  processMode: 'polish',
  setProcessMode: (processMode) => set({ processMode }),

  selectedStyle: 'formal',
  setSelectedStyle: (selectedStyle) => set({ selectedStyle }),

  longText: '',
  setLongText: (longText) => set({ longText }),

  paragraphTexts: [''],
  setParagraphTexts: (paragraphTexts) => set({ paragraphTexts }),
  addParagraph: () => set(s => ({ paragraphTexts: [...s.paragraphTexts, ''] })),
  removeParagraph: (idx) => set(s => ({
    paragraphTexts: s.paragraphTexts.filter((_, i) => i !== idx)
  })),
  updateParagraph: (idx, val) => set(s => ({
    paragraphTexts: s.paragraphTexts.map((t, i) => i === idx ? val : t)
  })),

  shortTexts: ['', ''],
  setShortTexts: (shortTexts) => set({ shortTexts }),
  addShortText: () => set(s => ({ shortTexts: [...s.shortTexts, ''] })),
  removeShortText: (idx) => set(s => ({
    shortTexts: s.shortTexts.filter((_, i) => i !== idx)
  })),
  updateShortText: (idx, val) => set(s => ({
    shortTexts: s.shortTexts.map((t, i) => i === idx ? val : t)
  })),

  keywords: [],
  setKeywords: (keywords) => set({ keywords }),
  addKeyword: (k) => {
    const kw = k.trim();
    if (!kw) return;
    set(s => s.keywords.includes(kw) ? s : { keywords: [...s.keywords, kw] });
  },
  removeKeyword: (idx) => set(s => ({
    keywords: s.keywords.filter((_, i) => i !== idx)
  })),

  expandRatio: undefined,
  shrinkRatio: undefined,
  setExpandRatio: (expandRatio) => set({ expandRatio, shrinkRatio: expandRatio ? undefined : get().shrinkRatio }),
  setShrinkRatio: (shrinkRatio) => set({ shrinkRatio, expandRatio: shrinkRatio ? undefined : get().expandRatio }),

  isProcessing: false,
  setIsProcessing: (isProcessing) => set({ isProcessing }),

  results: [],
  setResults: (results) => set({ results }),

  warnings: [],
  setWarnings: (warnings) => set({ warnings }),

  totalSimilarity: 0,
  setTotalSimilarity: (totalSimilarity) => set({ totalSimilarity }),

  activeTab: 'input',
  setActiveTab: (activeTab) => set({ activeTab }),

  getInputTexts: () => {
    const s = get();
    if (s.inputMode === 'longtext') {
      const trimmed = s.longText.trim();
      return trimmed ? [trimmed] : [];
    }
    if (s.inputMode === 'paragraph') {
      return s.paragraphTexts.map(t => t.trim()).filter(Boolean);
    }
    return s.shortTexts.map(t => t.trim()).filter(Boolean);
  },

  clearAll: () => set({
    results: [],
    warnings: [],
    totalSimilarity: 0,
    activeTab: 'input',
  }),
}));

interface ContentState {
  histories: HistoryItem[];
  historyTotal: number;
  historyPage: number;
  setHistories: (h: HistoryItem[], total: number, page: number) => void;
  addHistory: (h: HistoryItem) => void;
  updateHistory: (h: HistoryItem) => void;
  removeHistory: (id: string) => void;

  tags: Tag[];
  categories: Tag[];
  setTags: (t: Tag[]) => void;
  setCategories: (c: Tag[]) => void;
  addTag: (t: Tag) => void;
  updateTag: (t: Tag) => void;
  removeTag: (id: string) => void;

  selectedHistoryIds: string[];
  setSelectedHistoryIds: (ids: string[]) => void;
  toggleHistorySelection: (id: string) => void;
  clearSelection: () => void;
}

export const useContent = create<ContentState>((set, get) => ({
  histories: [],
  historyTotal: 0,
  historyPage: 1,
  setHistories: (histories, historyTotal, historyPage) => set({ histories, historyTotal, historyPage }),
  addHistory: (h) => set(s => ({
    histories: [h, ...s.histories],
    historyTotal: s.historyTotal + 1,
  })),
  updateHistory: (h) => set(s => ({
    histories: s.histories.map(x => x.id === h.id ? h : x)
  })),
  removeHistory: (id) => set(s => ({
    histories: s.histories.filter(x => x.id !== id),
    historyTotal: s.historyTotal - 1,
  })),

  tags: [],
  categories: [],
  setTags: (tags) => set({ tags }),
  setCategories: (categories) => set({ categories }),
  addTag: (t) => set(s => t.type === 'tag'
    ? { tags: [t, ...s.tags] }
    : { categories: [t, ...s.categories] }
  ),
  updateTag: (t) => set(s => t.type === 'tag'
    ? { tags: s.tags.map(x => x.id === t.id ? t : x) }
    : { categories: s.categories.map(x => x.id === t.id ? t : x) }
  ),
  removeTag: (id) => set(s => ({
    tags: s.tags.filter(x => x.id !== id),
    categories: s.categories.filter(x => x.id !== id),
  })),

  selectedHistoryIds: [],
  setSelectedHistoryIds: (selectedHistoryIds) => set({ selectedHistoryIds }),
  toggleHistorySelection: (id) => set(s => ({
    selectedHistoryIds: s.selectedHistoryIds.includes(id)
      ? s.selectedHistoryIds.filter(x => x !== id)
      : [...s.selectedHistoryIds, id]
  })),
  clearSelection: () => set({ selectedHistoryIds: [] }),
}));
