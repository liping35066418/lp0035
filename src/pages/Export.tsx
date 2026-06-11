import { useEffect, useState } from 'react';
import { useContent } from '@/store/useStore';
import { historyApi, tagApi } from '@/lib/api';
import {
  Download, Filter, Calendar, FileJson, FileText, BookOpen, Check,
  ChevronRight, AlertCircle, Folder, Tag as TagIcon, Search, Clock
} from 'lucide-react';
import { MODE_LABELS, STYLE_LABELS, HistoryItem, ProcessMode, StyleType } from '@shared/types';

type ExportFormat = 'txt' | 'md' | 'json';

export function Export() {
  const {
    histories, historyTotal, setHistories,
    tags, categories, setTags, setCategories,
    selectedHistoryIds, setSelectedHistoryIds, toggleHistorySelection
  } = useContent();

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [format, setFormat] = useState<ExportFormat>('md');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<ProcessMode | ''>('');
  const [filterStyle, setFilterStyle] = useState<StyleType | ''>('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterTag, setFilterTag] = useState<string>('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [progress, setProgress] = useState(0);
  const [lastExport, setLastExport] = useState<{ time: number; count: number; format: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [h, t, c] = await Promise.all([
        historyApi.list({ page: 1, pageSize: 500 }),
        tagApi.list('tag'),
        tagApi.list('category'),
      ]);
      setHistories(h.items, h.total, 1);
      setTags(t);
      setCategories(c);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const saved = localStorage.getItem('textcraft_last_export');
    if (saved) setLastExport(JSON.parse(saved));
  }, []);

  const dateFiltered = histories.filter(h => {
    if (dateFrom && h.createdAt < new Date(dateFrom).getTime()) return false;
    if (dateTo && h.createdAt > new Date(dateTo).getTime() + 86400000) return false;
    return true;
  });

  const searchFiltered = dateFiltered.filter(h => {
    if (filterMode && h.mode !== filterMode) return false;
    if (filterStyle && h.style !== filterStyle) return false;
    if (filterCategory && h.categoryId !== filterCategory) return false;
    if (filterTag && !h.tags.includes(filterTag)) return false;
    if (search && !h.title.toLowerCase().includes(search.toLowerCase())) {
      const content = h.results.map(r => r.processed + r.original).join(' ');
      if (!content.toLowerCase().includes(search.toLowerCase())) return false;
    }
    return true;
  });

  const filteredIds = searchFiltered.map(h => h.id);
  const selectedFiltered = selectedHistoryIds.filter(id => filteredIds.includes(id));
  const exportIds = selectedHistoryIds.length > 0 ? selectedFiltered : filteredIds;

  const totalWords = searchFiltered.reduce((s, h) =>
    s + h.results.reduce((ss, r) => ss + r.wordCount.original + r.wordCount.processed, 0), 0
  );

  const formatStats: Record<ExportFormat, { icon: any; label: string; desc: string; ext: string }> = {
    txt: { icon: FileText, label: '纯文本 TXT', desc: '最通用格式，无样式', ext: '.txt' },
    md: { icon: BookOpen, label: 'Markdown MD', desc: '富文本，可转换为 PDF/Word', ext: '.md' },
    json: { icon: FileJson, label: '数据 JSON', desc: '包含完整元数据', ext: '.json' },
  };

  const handleExport = async () => {
    if (exportIds.length === 0) return;
    setExporting(true);
    setProgress(0);

    try {
      for (let i = 0; i <= 100; i += 10) {
        await new Promise(r => setTimeout(r, 80));
        setProgress(i);
      }

      const blob = await historyApi.export(
        exportIds.length < historyTotal ? exportIds : undefined,
        format
      );

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const now = new Date();
      const ts = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
      a.href = url;
      a.download = `TextCraft_${ts}_${exportIds.length}条.${format}`;
      a.click();
      URL.revokeObjectURL(url);

      const info = { time: Date.now(), count: exportIds.length, format };
      setLastExport(info);
      localStorage.setItem('textcraft_last_export', JSON.stringify(info));
    } catch (e: any) {
      alert('导出失败：' + e.message);
    } finally {
      setProgress(100);
      setTimeout(() => {
        setExporting(false);
        setProgress(0);
      }, 600);
    }
  };

  const allSelected = searchFiltered.length > 0 && searchFiltered.every(h => selectedHistoryIds.includes(h.id));
  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedHistoryIds(selectedHistoryIds.filter(id => !filteredIds.includes(id)));
    } else {
      const merged = [...new Set([...selectedHistoryIds, ...filteredIds])];
      setSelectedHistoryIds(merged);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <header className="shrink-0 px-6 py-5 border-b border-white/5 flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-midnight-100 flex items-center gap-3">
            <Download className="w-7 h-7 text-jade" />
            批量导出中心
          </h1>
          <p className="text-sm text-midnight-400 mt-1 ml-10">
            筛选并导出您的创作成果 · 当前可导出 <span className="text-amber-soft font-semibold">{searchFiltered.length}</span> 条
            {selectedHistoryIds.length > 0 && <span className="text-sapphire font-semibold"> · 已选 {selectedFiltered.length} 条</span>}
          </p>
        </div>

        <button
          onClick={handleExport}
          disabled={exporting || exportIds.length === 0}
          className="btn-primary !py-2.5 !px-6 relative overflow-hidden"
        >
          {exporting ? (
            <>
              <div
                className="absolute inset-y-0 left-0 bg-white/25 transition-all"
                style={{ width: `${progress}%` }}
              />
              <span className="relative flex items-center gap-2">
                <Clock className="w-4 h-4 animate-spin" />
                导出中 {progress}%
              </span>
            </>
          ) : (
            <>
              <Download className="w-4.5 h-4.5" />
              立即导出 {exportIds.length > 0 ? `(${exportIds.length})` : ''}
            </>
          )}
        </button>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-12 gap-5 p-6 overflow-hidden">
        <aside className="col-span-12 lg:col-span-4 xl:col-span-3 space-y-4 overflow-y-auto scrollbar-thin pr-1">
          <div className="glass-card p-5">
            <h3 className="font-display font-semibold text-midnight-100 mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-glow" />
              导出格式
            </h3>
            <div className="space-y-2">
              {(Object.keys(formatStats) as ExportFormat[]).map(fmt => {
                const cfg = formatStats[fmt];
                const Icon = cfg.icon;
                const active = format === fmt;
                return (
                  <button
                    key={fmt}
                    onClick={() => setFormat(fmt)}
                    className={`w-full p-3.5 rounded-xl border text-left transition-all flex items-center gap-3
                      ${active
                        ? 'bg-amber-glow/10 border-amber-glow/40'
                        : 'bg-white/[0.02] border-white/8 hover:bg-white/[0.04] hover:border-white/15'
                      }`}
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors
                      ${active ? 'bg-amber-glow text-midnight-950' : 'bg-midnight-700/60 border border-white/10 text-midnight-300'}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-semibold text-sm ${active ? 'text-amber-soft' : 'text-midnight-100'}`}>{cfg.label}</span>
                        <span className="text-[10px] text-midnight-500 font-mono">{cfg.ext}</span>
                      </div>
                      <p className="text-[11px] text-midnight-500 mt-0.5">{cfg.desc}</p>
                    </div>
                    {active && (
                      <div className="w-5 h-5 rounded-full bg-amber-glow flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 text-midnight-950" strokeWidth={3} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="font-display font-semibold text-midnight-100 mb-4 flex items-center gap-2">
              <Filter className="w-4 h-4 text-sapphire" />
              筛选条件
            </h3>
            <div className="space-y-3.5">
              <div>
                <label className="text-[11px] font-semibold text-midnight-400 uppercase tracking-wider mb-1.5 block flex items-center gap-1.5">
                  <Search className="w-3 h-3" /> 关键词搜索
                </label>
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="搜索标题或内容..."
                  className="input-base !py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-midnight-400 uppercase tracking-wider mb-1.5 block">处理模式</label>
                <select value={filterMode} onChange={e => setFilterMode(e.target.value as any)} className="input-base !py-2 text-xs">
                  <option value="">全部模式</option>
                  {(Object.keys(MODE_LABELS) as ProcessMode[]).map(m =>
                    <option key={m} value={m}>{MODE_LABELS[m]}</option>
                  )}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-midnight-400 uppercase tracking-wider mb-1.5 block">目标风格</label>
                <select value={filterStyle} onChange={e => setFilterStyle(e.target.value as any)} className="input-base !py-2 text-xs">
                  <option value="">全部风格</option>
                  {(Object.keys(STYLE_LABELS) as StyleType[]).map(s =>
                    <option key={s} value={s}>{STYLE_LABELS[s]}</option>
                  )}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-midnight-400 uppercase tracking-wider mb-1.5 block flex items-center gap-1.5">
                  <Folder className="w-3 h-3" /> 所属分类
                </label>
                <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="input-base !py-2 text-xs">
                  <option value="">全部分类</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-midnight-400 uppercase tracking-wider mb-1.5 block flex items-center gap-1.5">
                  <TagIcon className="w-3 h-3" /> 标签
                </label>
                <select value={filterTag} onChange={e => setFilterTag(e.target.value)} className="input-base !py-2 text-xs">
                  <option value="">全部标签</option>
                  {tags.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-midnight-400 uppercase tracking-wider mb-1.5 block flex items-center gap-1.5">
                    <Calendar className="w-3 h-3" /> 开始日期
                  </label>
                  <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="input-base !py-2 text-xs" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-midnight-400 uppercase tracking-wider mb-1.5 block">结束日期</label>
                  <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="input-base !py-2 text-xs" />
                </div>
              </div>

              {(search || filterMode || filterStyle || filterCategory || filterTag || dateFrom || dateTo) && (
                <button
                  onClick={() => { setSearch(''); setFilterMode(''); setFilterStyle(''); setFilterCategory(''); setFilterTag(''); setDateFrom(''); setDateTo(''); }}
                  className="w-full text-[11px] text-midnight-400 hover:text-rose-soft underline underline-offset-2 pt-1"
                >
                  清除所有筛选条件
                </button>
              )}
            </div>
          </div>

          {lastExport && (
            <div className="glass-card p-4 bg-jade/[0.04] border-jade/20">
              <div className="flex items-center gap-2 mb-2">
                <Check className="w-4 h-4 text-jade" />
                <h4 className="text-xs font-semibold text-jade">上次导出成功</h4>
              </div>
              <div className="text-[11px] text-midnight-400 space-y-0.5">
                <p>时间：{new Date(lastExport.time).toLocaleString()}</p>
                <p>数量：<span className="text-jade font-semibold">{lastExport.count}</span> 条 · 格式：<span className="uppercase text-jade">{lastExport.format}</span></p>
              </div>
            </div>
          )}
        </aside>

        <section className="col-span-12 lg:col-span-8 xl:col-span-9 min-h-0 flex flex-col overflow-hidden">
          <div className="glass-card p-4 mb-4 shrink-0">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {[
                { label: '可导出', value: searchFiltered.length, color: 'text-amber-soft' },
                { label: '已选择', value: selectedFiltered.length, color: 'text-sapphire-soft' },
                { label: '总字数', value: totalWords.toLocaleString(), color: 'text-jade' },
                { label: '总条数', value: historyTotal, color: 'text-midnight-200' },
              ].map((s, i) => (
                <div key={i} className="p-3 rounded-xl bg-white/[0.02] border border-white/8 text-center">
                  <div className={`font-display text-2xl font-bold ${s.color}`}>{s.value}</div>
                  <div className="text-[10px] text-midnight-500 uppercase tracking-wider mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="flex items-center gap-2 text-sm text-midnight-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allSelected && searchFiltered.length > 0}
                  onChange={toggleSelectAll}
                  className="w-4 h-4 accent-amber-glow rounded"
                />
                <span className="text-xs font-medium">
                  {selectedHistoryIds.length > 0
                    ? `已选 ${selectedFiltered.length} / ${searchFiltered.length} 条筛选结果`
                    : `全选当前筛选结果 (${searchFiltered.length})`
                  }
                </span>
              </label>
              {selectedHistoryIds.length > 0 && (
                <button
                  onClick={() => setSelectedHistoryIds(selectedHistoryIds.filter(id => !filteredIds.includes(id)))}
                  className="text-[11px] text-midnight-400 hover:text-rose-soft underline underline-offset-2"
                >
                  清空选择
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-thin pr-1">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="glass-card p-4 flex items-center gap-4 animate-pulse-soft" style={{ animationDelay: `${i * 0.05}s` }}>
                    <div className="w-5 h-5 rounded bg-white/5 shimmer" />
                    <div className="w-10 h-10 rounded-lg bg-white/5 shimmer" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-4 bg-white/5 rounded w-2/5 shimmer" />
                      <div className="h-3 bg-white/5 rounded w-4/5 shimmer" />
                    </div>
                  </div>
                ))}
              </div>
            ) : searchFiltered.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-16 text-center">
                <div className="w-20 h-20 rounded-3xl bg-midnight-800 border border-white/10 flex items-center justify-center mb-5">
                  <AlertCircle className="w-10 h-10 text-midnight-600" />
                </div>
                <h3 className="font-display text-xl font-semibold text-midnight-300 mb-2">没有可导出的内容</h3>
                <p className="text-sm text-midnight-500">调整筛选条件或前往创作工作台生成内容</p>
              </div>
            ) : (
              <div className="space-y-3">
                {searchFiltered.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`glass-card p-4 flex items-start gap-4 hover:shadow-lg hover:border-white/15 transition-all cursor-pointer group
                      ${selectedHistoryIds.includes(item.id) ? 'ring-1 ring-amber-glow/40 border-amber-glow/20 bg-amber-glow/[0.03]' : ''}
                    `}
                    style={{ animation: 'fadeIn 0.3s ease-out', animationDelay: `${idx * 15}ms` }}
                    onClick={() => toggleHistorySelection(item.id)}
                  >
                    <input
                      type="checkbox"
                      checked={selectedHistoryIds.includes(item.id)}
                      onChange={() => toggleHistorySelection(item.id)}
                      onClick={e => e.stopPropagation()}
                      className="mt-1 w-4.5 h-4.5 accent-amber-glow rounded shrink-0"
                    />
                    <div className="w-10 h-10 shrink-0 rounded-lg bg-gradient-to-br from-midnight-700 to-midnight-800 border border-white/10 flex items-center justify-center font-display font-bold text-sm text-midnight-300">
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <h4 className="font-semibold text-midnight-100 truncate flex-1 min-w-0">{item.title}</h4>
                        <span className="chip !py-0.5 !text-[10px] !bg-sapphire/10 !border-sapphire/20 !text-sapphire-soft">
                          {MODE_LABELS[item.mode]}
                        </span>
                        <span className="chip !py-0.5 !text-[10px] !bg-amber-glow/10 !border-amber-glow/25 !text-amber-soft">
                          {STYLE_LABELS[item.style]}
                        </span>
                      </div>
                      <p className="text-xs text-midnight-400 leading-relaxed line-clamp-2">
                        {item.results.map(r => r.processed).join(' ').slice(0, 160)}
                        {item.results.reduce((s, r) => s + r.processed.length, 0) > 160 && '...'}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-[10px] text-midnight-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(item.createdAt).toLocaleDateString('zh-CN')}
                        </span>
                        <span>{item.results.length} 条片段</span>
                        <span>{item.results.reduce((s, r) => s + r.wordCount.processed, 0)} 字</span>
                        {item.tags.length > 0 && (
                          <div className="flex items-center gap-1 ml-auto">
                            {item.tags.slice(0, 3).map(tid => {
                              const tag = tags.find(x => x.id === tid);
                              if (!tag) return null;
                              return (
                                <span key={tid} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px]"
                                  style={{ background: `${tag.color}15`, color: tag.color }}>
                                  {tag.name}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4.5 h-4.5 text-midnight-600 group-hover:text-midnight-400 shrink-0 mt-1 transition-colors" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
