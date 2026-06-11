export type ProcessMode = 'polish' | 'rewrite' | 'restructure';
export type StyleType = 'formal' | 'lively' | 'ancient' | 'minimal';
export type InputMode = 'longtext' | 'paragraph' | 'shorttext';
export type DuplicateLevel = 'low' | 'medium' | 'high';

export interface ProcessRequest {
  mode: ProcessMode;
  inputMode: InputMode;
  texts: string[];
  style?: StyleType;
  keywords?: string[];
  expandRatio?: number;
  shrinkRatio?: number;
}

export interface DuplicateSpan {
  start: number;
  end: number;
  level: DuplicateLevel;
}

export interface ProcessResult {
  id: string;
  original: string;
  processed: string;
  similarity: number;
  duplicateSpans: DuplicateSpan[];
  sensitiveWords: string[];
  style: StyleType;
  wordCount: { original: number; processed: number };
}

export interface ProcessResponse {
  results: ProcessResult[];
  totalSimilarity: number;
  warnings: string[];
  requestId: string;
}

export interface HistoryItem {
  id: string;
  createdAt: number;
  updatedAt: number;
  mode: ProcessMode;
  inputMode: InputMode;
  style: StyleType;
  results: ProcessResult[];
  tags: string[];
  categoryId?: string;
  title: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  type: 'tag' | 'category';
  parentId?: string;
  count?: number;
}

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: number;
  requestId: string;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
  keyword?: string;
  mode?: ProcessMode;
  style?: StyleType;
  tagId?: string;
  categoryId?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const STYLE_LABELS: Record<StyleType, string> = {
  formal: '正式商务',
  lively: '活泼种草',
  ancient: '古风雅致',
  minimal: '简约文案'
};

export const STYLE_ICONS: Record<StyleType, string> = {
  formal: 'briefcase',
  lively: 'sparkles',
  ancient: 'feather',
  minimal: 'minimize'
};

export const MODE_LABELS: Record<ProcessMode, string> = {
  polish: '语句润色',
  rewrite: '句式改写',
  restructure: '语义重组'
};

export const INPUT_MODE_LABELS: Record<InputMode, string> = {
  longtext: '长文本',
  paragraph: '段落',
  shorttext: '短句批量'
};

export const TAG_COLORS = [
  '#EF4444', '#F59E0B', '#10B981', '#3B82F6',
  '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'
];
