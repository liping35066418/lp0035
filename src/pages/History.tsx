import { useEffect, useState } from 'react';
import { useContent } from '@/store/useStore';
import { historyApi, tagApi } from '@/lib/api';
import {
  Search, Filter, Calendar, Trash2, Download, ChevronLeft, ChevronRight,
  Eye, MoreHorizontal, Check, BookOpen, Tag as TagIcon, Folder, Star
} from 'lucide-react';
import {
  MODE_LABELS, STYLE_LABELS, HistoryItem, ProcessMode, StyleType
} from '@shared/types';

export function History() {
  const {
    histories, historyTotal, historyPage, setHistories,
    tags, categories, setTags, setCategories,
    selectedHistoryIds, toggleHistorySelection, setSelectedHistoryIds,
    removeHistory, updateHistory
  } = useContent();

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [filterMode, setFilterMode] = useState<ProcessMode | ''>('');
  const [filterStyle, setFilterStyle] = useState<StyleType | ''>('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterTag, setFilterTag] = useState<string>('');
  const [showDetail, setShowDetail] = useState<HistoryItem | null>(null);

  const loadHistories = async () => {
    setLoading(true);
    try {
      const resp = await historyApi.list({
        page, pageSize,
        keyword: search || undefined,
        mode: filterMode || undefined,
        style: filterStyle || undefined,
        categoryId: filterCategory || undefined,
        tagId: filterTag || undefined,
      });
      setHistories(resp.items, resp.total, resp.page);
    } finally {
      setLoading(false);
    }
  };

  const loadTags = async () => {
    try {
      const [t, c] = await Promise.all([tagApi.list('tag'), tagApi.list('category')]);
      setTags(t);
      setCategories(c);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    loadTags();
  }, []);

  useEffect(() => {
    loadHistories();
  }, [page, search, filterMode, filterStyle, filterCategory, filterTag]);

  const totalPages = Math.ceil(historyTotal / pageSize);
  const allSelected = histories.length > 0 && histories.every(h => selectedHistoryIds.includes(h.id));

  const handleBatchDelete = async () => {
    if (selectedHistoryIds.length === 0) return;
    if (!confirm(`确定删除选中的 ${selectedHistoryIds.length} 条记录？`)) return;
    await historyApi.batchDelete(selectedHistoryIds);
    selectedHistoryIds.forEach(id => removeHistory(id));
    setSelectedHistoryIds([]);
  };

  const handleBatchExport = async (format: 'txt' | 'md' | 'json') => {
    const ids = selectedHistoryIds.length > 0 ? selectedHistoryIds : undefined;
    const blob = await historyApi.export(ids, format);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `textcraft_export_${Date.now()}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col">
      <header className="shrink-0 px-6 py-5 border-b border-white/5">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-midnight-100 flex items-center gap-3">
              <BookOpen className="w-7 h-7 text-amber-glow" />
              历史创作记录
            </h1>
            <p className="text-sm text-midnight-400 mt-1 ml-10">
              共 <span className="text-amber-soft font-semibold">{historyTotal}</span> 条历史 · 
              已选 <span className="text-sapphire font-semibold">{selectedHistoryIds.length}</span> 条
            </p>
          </div>

          {selectedHistoryIds.length > 0 && (
            <div className="flex items-center gap-2 p-1.5 rounded-xl bg-amber-glow/10 border border-amber-glow/25">
              <span className="text-xs text-amber-soft px-2 font-medium">批量操作</span>
              <button
                onClick={() => handleBatchExport('md')}
                className="btn-secondary !py-1.5 !px-3 text-xs"
              >
                <Download className="w-3.5 h-3.5" /> MD
              </button>
              <button
                onClick={() => handleBatchExport('txt')}
                className="btn-secondary !py-1.5 !px-3 text-xs"
              >
                <Download className="w-3.5 h-3.5" /> TXT
              </button>
              <button
                onClick={() => handleBatchExport('json')}
                className="btn-secondary !py-1.5 !px-3 text-xs"
              >
                <Download className="w-3.5 h-3.5" /> JSON
              </button>
              <button onClick={handleBatchDelete} className="btn-ghost !py-1.5 !px-3 text-xs text-rose-alert hover:bg-rose-alert/10">
                <Trash2 className="w-3.5 h-3.5" /> 删除
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="shrink-0 px-6 py-4 border-b border-white/5 bg-midnight-900/20 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[260px] max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-midnight-500" />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="搜索历史标题、内容..."
              className="input-base !pl-10 !py-2.5 text-sm"
            />
          </div>

          <select
            value={filterMode}
            onChange={e => { setFilterMode(e.target.value as any); setPage(1); }}
            className="input-base !py-2.5 !px-3 text-sm max-w-[140px]"
          >
            <option value="">全部模式</option>
            {(Object.keys(MODE_LABELS) as ProcessMode[]).map(m =>
              <option key={m} value={m}>{MODE_LABELS[m]}</option>
            )}
          </select>

          <select
            value={filterStyle}
            onChange={e => { setFilterStyle(e.target.value as any); setPage(1); }}
            className="input-base !py-2.5 !px-3 text-sm max-w-[140px]"
          >
            <option value="">全部风格</option>
            {(Object.keys(STYLE_LABELS) as StyleType[]).map(s =>
              <option key={s} value={s}>{STYLE_LABELS[s]}</option>
            )}
          </select>

          <select
            value={filterCategory}
            onChange={e => { setFilterCategory(e.target.value); setPage(1); }}
            className="input-base !py-2.5 !px-3 text-sm max-w-[160px]"
          >
            <option value="">全部分类</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>

          <select
            value={filterTag}
            onChange={e => { setFilterTag(e.target.value); setPage(1); }}
            className="input-base !py-2.5 !px-3 text-sm max-w-[140px]"
          >
            <option value="">全部标签</option>
            {tags.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>

          <button onClick={loadHistories} className="btn-secondary !py-2.5 !px-4 text-sm">
            <Filter className="w-4 h-4" /> 刷新
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-6">
        {loading && histories.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="glass-card p-5 animate-pulse-soft" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="h-5 bg-white/5 rounded mb-3 w-2/3 shimmer" />
                <div className="h-3 bg-white/5 rounded mb-2 shimmer" />
                <div className="h-3 bg-white/5 rounded mb-2 w-4/5 shimmer" />
                <div className="h-3 bg-white/5 rounded w-3/5 shimmer" />
              </div>
            ))}
          </div>
        ) : histories.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-5 rounded-3xl bg-midnight-800 border border-white/10 flex items-center justify-center">
              <BookOpen className="w-10 h-10 text-midnight-600" />
            </div>
            <h3 className="font-display text-xl font-semibold text-midnight-300 mb-2">暂无历史记录</h3>
            <p className="text-sm text-midnight-500">到创作工作台生成您的第一条智能文案吧</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <label className="chip cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={e => {
                    if (e.target.checked) {
                      setSelectedHistoryIds(histories.map(h => h.id));
                    } else {
                      setSelectedHistoryIds([]);
                    }
                  }}
                  className="w-3.5 h-3.5 accent-amber-glow"
                />
                全选当前页
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {histories.map(item => (
                <div
                  key={item.id}
                  onClick={() => setShowDetail(item)}
                  className={`group glass-card p-5 cursor-pointer transition-all duration-200 hover:shadow-card-hover hover:-translate-y-1 hover:border-amber-glow/20
                    ${selectedHistoryIds.includes(item.id) ? 'ring-2 ring-amber-glow/50 border-amber-glow/30' : ''}
                  `}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <label onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedHistoryIds.includes(item.id)}
                          onChange={() => toggleHistorySelection(item.id)}
                          className="w-4 h-4 rounded accent-amber-glow"
                        />
                      </label>
                      <h3 className="font-semibold text-midnight-100 truncate flex-1">{item.title}</h3>
                    </div>
                    <button
                      onClick={e => { e.stopPropagation(); }}
                      className="btn-ghost !p-1.5 opacity-0 group-hover:opacity-100 transition"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-3">
                    <span className="chip !py-0.5 !text-[10px] !bg-sapphire/10 !border-sapphire/20 !text-sapphire-soft">
                      {MODE_LABELS[item.mode]}
                    </span>
                    <span className="chip !py-0.5 !text-[10px] !bg-amber-glow/10 !border-amber-glow/25 !text-amber-soft">
                      {STYLE_LABELS[item.style]}
                    </span>
                    {item.results[0] && (
                      <span className={`chip !py-0.5 !text-[10px] ${
                        item.results[0].similarity >= 85 ? '!bg-rose-alert/10 !border-rose-alert/25 !text-rose-soft' :
                        item.results[0].similarity >= 60 ? '!bg-amber-glow/10 !border-amber-glow/25 !text-amber-soft' :
                        '!bg-jade/10 !border-jade/20 !text-jade'
                      }`}>
                        相似度 {item.results[0].similarity}%
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-midnight-400 leading-relaxed line-clamp-3 mb-4 min-h-[60px]">
                    {item.results.map(r => r.processed).join(' ').slice(0, 140)}
                    {item.results.reduce((s, r) => s + r.processed.length, 0) > 140 && '...'}
                  </p>

                  <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-midnight-500">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3 h-3" />
                      {new Date(item.createdAt).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div className="flex items-center gap-2">
                      {item.tags.slice(0, 2).map(tid => {
                        const tag = tags.find(x => x.id === tid);
                        if (!tag) return null;
                        return (
                          <span key={tid} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px]"
                            style={{ background: `${tag.color}15`, color: tag.color, border: `1px solid ${tag.color}30` }}>
                            <TagIcon className="w-2.5 h-2.5" />{tag.name}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {totalPages > 1 && (
        <div className="shrink-0 px-6 py-4 border-t border-white/5 flex items-center justify-between bg-midnight-900/20">
          <p className="text-xs text-midnight-500">
            第 {historyPage} / {totalPages} 页 · 共 {historyTotal} 条
          </p>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="btn-secondary !py-1.5 !px-3 text-xs"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(totalPages - 4, page - 2) + i);
              return (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all
                    ${page === p
                      ? 'bg-amber-glow text-midnight-950 shadow-glow-amber'
                      : 'bg-white/5 text-midnight-300 hover:bg-white/10 border border-white/10'
                    }`}
                >{p}</button>
              );
            })}
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="btn-secondary !py-1.5 !px-3 text-xs"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {showDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setShowDetail(null)}>
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-5xl max-h-[88vh] glass-card overflow-hidden flex flex-col animate-slide-up"
          >
            <div className="p-5 border-b border-white/5 flex items-start justify-between gap-4 bg-gradient-to-r from-midnight-800/80 to-transparent">
              <div>
                <h2 className="font-display text-xl font-bold text-midnight-100 mb-1.5">{showDetail.title}</h2>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="chip !py-0.5 text-[11px]">{MODE_LABELS[showDetail.mode]}</span>
                  <span className="chip !py-0.5 text-[11px] !bg-amber-glow/10 !border-amber-glow/20 !text-amber-soft">{STYLE_LABELS[showDetail.style]}</span>
                  <span className="text-[11px] text-midnight-500">创建于 {new Date(showDetail.createdAt).toLocaleString()}</span>
                </div>
              </div>
              <button onClick={() => setShowDetail(null)} className="btn-ghost !p-2">
                <ChevronRight className="w-5 h-5 rotate-45" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-4">
              {showDetail.results.map((r, i) => (
                <div key={r.id || i} className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-midnight-900/50 border border-white/10">
                    <h4 className="text-xs font-semibold text-midnight-400 uppercase tracking-wider mb-2">原文 #{i + 1}</h4>
                    <p className="text-sm text-midnight-200 leading-7 whitespace-pre-wrap">{r.original}</p>
                    <p className="text-[10px] text-midnight-500 mt-2">{r.wordCount.original}字</p>
                  </div>
                  <div className="p-4 rounded-xl bg-amber-glow/[0.04] border border-amber-glow/20">
                    <h4 className="text-xs font-semibold text-amber-soft uppercase tracking-wider mb-2">AI生成 #{i + 1}</h4>
                    <p className="text-sm text-midnight-100 leading-7 whitespace-pre-wrap">{r.processed}</p>
                    <div className="flex items-center justify-between mt-2">
                      <p className="text-[10px] text-midnight-500">{r.wordCount.processed}字</p>
                      <p className={`text-[10px] font-semibold ${r.similarity >= 85 ? 'text-rose-alert' : r.similarity >= 60 ? 'text-amber-glow' : 'text-jade'}`}>
                        相似度 {r.similarity}%
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
