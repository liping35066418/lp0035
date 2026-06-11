import type {
  ProcessMode, StyleType, InputMode, ProcessRequest,
  ProcessResponse, ProcessResult, HistoryItem, Tag,
  PaginatedResponse, PaginationParams, ApiResponse
} from '@shared/types';

const API_PREFIX = '/api/v1';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_PREFIX}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json() as ApiResponse<T>;
  if (data.code !== 0) {
    throw new Error(data.message || '请求失败');
  }
  return data.data;
}

export const textApi = {
  process(payload: ProcessRequest): Promise<ProcessResponse> {
    const endpoint = payload.mode === 'polish' ? '/polish'
      : payload.mode === 'rewrite' ? '/rewrite'
      : '/restructure';
    return request<ProcessResponse>(endpoint, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  styleTransfer(payload: Omit<ProcessRequest, 'mode'> & { style: StyleType }): Promise<ProcessResponse> {
    return request<ProcessResponse>('/style-transfer', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  expand(text: string, ratio: number, style?: StyleType) {
    return request<any>('/expand', {
      method: 'POST',
      body: JSON.stringify({ text, ratio, style }),
    });
  },

  shrink(text: string, ratio: number, style?: StyleType) {
    return request<any>('/shrink', {
      method: 'POST',
      body: JSON.stringify({ text, ratio, style }),
    });
  },

  implantKeywords(text: string, keywords: string[]) {
    return request<any>('/keywords-implant', {
      method: 'POST',
      body: JSON.stringify({ text, keywords }),
    });
  },

  checkSimilarity(source: string, targets: string[]) {
    return request<any>('/similarity', {
      method: 'POST',
      body: JSON.stringify({ source, targets }),
    });
  },

  checkFilter(texts: string[]) {
    return request<any>('/filter-check', {
      method: 'POST',
      body: JSON.stringify({ texts }),
    });
  },

  health() {
    return fetch(`${API_PREFIX}/health`).then(r => r.json());
  },
};

export const historyApi = {
  list(params: PaginationParams = {}): Promise<PaginatedResponse<HistoryItem>> {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') q.append(k, String(v));
    });
    return request<PaginatedResponse<HistoryItem>>(`/history?${q.toString()}`);
  },

  get(id: string): Promise<HistoryItem> {
    return request<HistoryItem>(`/history/${id}`);
  },

  create(payload: Partial<HistoryItem> & {
    mode: ProcessMode; inputMode: InputMode; style: StyleType; results: ProcessResult[];
  }): Promise<HistoryItem> {
    return request<HistoryItem>('/history', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: { title?: string; tags?: string[]; categoryId?: string | null }): Promise<HistoryItem> {
    return request<HistoryItem>(`/history/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  delete(id: string) {
    return request<{ deleted: boolean }>(`/history/${id}`, { method: 'DELETE' });
  },

  batchDelete(ids: string[]) {
    return request<{ deletedCount: number }>('/history/batch-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  export(ids?: string[], format: 'json' | 'txt' | 'md' = 'json'): Promise<Blob> {
    return fetch(`${API_PREFIX}/history/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids, format }),
    }).then(r => r.blob());
  },
};

export const tagApi = {
  list(type?: 'tag' | 'category'): Promise<Tag[]> {
    const q = type ? `?type=${type}` : '';
    return request<Tag[]>(`/tags${q}`);
  },

  create(name: string, color: string, type: 'tag' | 'category' = 'tag', parentId?: string): Promise<Tag> {
    return request<Tag>('/tags', {
      method: 'POST',
      body: JSON.stringify({ name, color, type, parentId }),
    });
  },

  update(id: string, payload: { name?: string; color?: string }): Promise<Tag> {
    return request<Tag>(`/tags/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  delete(id: string) {
    return request<{ deleted: boolean }>(`/tags/${id}`, { method: 'DELETE' });
  },
};
