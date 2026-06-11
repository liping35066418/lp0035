import { useState, useMemo } from 'react';
import { useWorkbench, useContent } from '@/store/useStore';
import {
  Copy, Check, Save, Trash2, RefreshCw, Gauge, Eye, EyeOff,
  AlertCircle, Sparkles, ChevronRight, BookOpen, Tag
} from 'lucide-react';
import {
  STYLE_LABELS, MODE_LABELS, ProcessResult as ProcResult,
  DuplicateLevel
} from '@shared/types';

interface ResultCardProps {
  result: ProcResult;
  index: number;
  onSave?: () => void;
  onRegenerate?: () => void;
}

function highlightDuplicates(text: string, spans: ProcResult['duplicateSpans']) {
  if (!spans.length) return <>{text}</>;

  const sorted = [...spans].sort((a, b) => a.start - b.start);
  const merged: typeof sorted = [];

  for (const span of sorted) {
    if (merged.length === 0 || span.start >= merged[merged.length - 1].end) {
      merged.push({ ...span });
    } else {
      const last = merged[merged.length - 1];
      const priority: Record<DuplicateLevel, number> = { low: 1, medium: 2, high: 3 };
      last.level = priority[span.level] > priority[last.level] ? span.level : last.level;
      last.end = Math.max(last.end, span.end);
    }
  }

  const nodes: JSX.Element[] = [];
  let cursor = 0;
  const chars = [...text];

  for (let i = 0; i < merged.length; i++) {
    const span = merged[i];
    if (cursor < span.start) {
      nodes.push(<span key={`t-${i}`}>{chars.slice(cursor, span.start).join('')}</span>);
    }
    const segText = chars.slice(span.start, span.end).join('');
    nodes.push(
      <mark key={`h-${i}`} className={`duplicate-highlight level-${span.level} font-medium`} title={`重复度：${span.level}`}>
        {segText}
      </mark>
    );
    cursor = span.end;
  }
  if (cursor < chars.length) {
    nodes.push(<span key="tail">{chars.slice(cursor).join('')}</span>);
  }
  return <>{nodes}</>;
}

function SimilarityRing({ value, size = 88 }: { value: number; size?: number }) {
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  const color = value >= 85 ? '#EF4444' : value >= 60 ? '#F59E0B' : '#10B981';
  const label = value >= 85 ? '高重复' : value >= 60 ? '中重复' : '低重复';

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.8s ease-out, stroke 0.3s' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display font-bold text-xl" style={{ color }}>{value}</span>
        <span className="text-[9px] font-medium text-midnight-400 uppercase tracking-wider">{label}</span>
      </div>
    </div>
  );
}

export function ResultCard({ result, index, onSave, onRegenerate }: ResultCardProps) {
  const [copied, setCopied] = useState<'orig' | 'proc' | null>(null);
  const [showOrig, setShowOrig] = useState(true);
  const [saved, setSaved] = useState(false);

  const doCopy = async (type: 'orig' | 'proc', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      setTimeout(() => setCopied(null), 1500);
    } catch { /* ignore */ }
  };

  const doSave = () => {
    onSave?.();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const dupHigh = result.duplicateSpans.filter(s => s.level === 'high').length;
  const dupMed = result.duplicateSpans.filter(s => s.level === 'medium').length;
  const dupLow = result.duplicateSpans.filter(s => s.level === 'low').length;

  return (
    <div className="glass-card overflow-hidden animate-slide-up" style={{ animationDelay: `${index * 60}ms` }}>
      <div className="p-4 border-b border-white/5 flex items-center gap-3 bg-gradient-to-r from-midnight-800/80 to-transparent">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-glow/25 to-amber-glow/5 border border-amber-glow/25 flex items-center justify-center font-display font-bold text-sm text-amber-soft">
          {index + 1}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="chip !py-1 !bg-amber-glow/10 !border-amber-glow/20 !text-amber-soft">
              <Sparkles className="w-3 h-3" />
              {STYLE_LABELS[result.style]}
            </span>
            {(dupHigh + dupMed + dupLow) > 0 && (
              <span className={`chip !py-1 ${dupHigh ? '!bg-rose-alert/10 !border-rose-alert/25 !text-rose-soft' : dupMed ? '!bg-amber-glow/10 !border-amber-glow/25 !text-amber-soft' : '!bg-sapphire/10 !border-sapphire/25 !text-sapphire-soft'}`}>
                <AlertCircle className="w-3 h-3" />
                {dupHigh > 0 && `高${dupHigh} `}
                {dupMed > 0 && `中${dupMed} `}
                {dupLow > 0 && `低${dupLow}`}
                <span className="text-midnight-500 ml-0.5">重复片段</span>
              </span>
            )}
            {result.sensitiveWords.length > 0 && (
              <span className="chip !py-1 !bg-rose-alert/15 !border-rose-alert/30 !text-rose-soft" title={result.sensitiveWords.join('、')}>
                <AlertCircle className="w-3 h-3" />
                敏感词×{result.sensitiveWords.length}
              </span>
            )}
          </div>
        </div>

        <SimilarityRing value={result.similarity} size={72} />

        <div className="flex flex-col gap-1.5">
          <button
            onClick={() => setShowOrig(s => !s)}
            className="btn-ghost !p-2 text-xs"
            title={showOrig ? '隐藏原文' : '显示原文'}
          >
            {showOrig ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
          <button
            onClick={onRegenerate}
            className="btn-ghost !p-2 text-sapphire hover:text-sapphire-soft"
            title="重新生成"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className={`grid ${showOrig ? 'md:grid-cols-2' : 'grid-cols-1'} divide-x-0 md:divide-x divide-white/5`}>
        {showOrig && (
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-midnight-400" />
                <span className="text-xs font-semibold text-midnight-400 uppercase tracking-wider">原文</span>
                <span className="text-[10px] text-midnight-500">{result.wordCount.original}字</span>
              </div>
              <button
                onClick={() => doCopy('orig', result.original)}
                className="btn-ghost !p-1.5 !text-xs gap-1 text-midnight-400"
              >
                {copied === 'orig' ? <Check className="w-3.5 h-3.5 text-jade" /> : <Copy className="w-3.5 h-3.5" />}
                {copied === 'orig' ? '已复制' : '复制'}
              </button>
            </div>
            <div className="p-4 rounded-xl bg-midnight-950/40 border border-white/5 text-sm leading-7 text-midnight-200 whitespace-pre-wrap min-h-[140px] max-h-[260px] overflow-y-auto scrollbar-thin font-sans">
              {result.original}
            </div>
          </div>
        )}

        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-glow" />
              <span className="text-xs font-semibold text-amber-soft uppercase tracking-wider">AI生成</span>
              <span className="text-[10px] text-midnight-500">
                {result.wordCount.processed}字 · {result.wordCount.processed >= result.wordCount.original ? '+' : ''}{Math.round((result.wordCount.processed / result.wordCount.original - 1) * 100)}%
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={doSave}
                className={`btn-ghost !p-1.5 !text-xs gap-1 ${saved ? 'text-jade' : 'text-midnight-400'}`}
                disabled={saved}
              >
                {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                {saved ? '已保存' : '保存'}
              </button>
              <button
                onClick={() => doCopy('proc', result.processed)}
                className="btn-ghost !p-1.5 !text-xs gap-1 text-midnight-400"
              >
                {copied === 'proc' ? <Check className="w-3.5 h-3.5 text-jade" /> : <Copy className="w-3.5 h-3.5" />}
                {copied === 'proc' ? '已复制' : '复制'}
              </button>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-gradient-to-br from-amber-glow/[0.04] via-transparent to-sapphire/[0.03] border border-amber-glow/10 text-sm leading-7 text-midnight-100 whitespace-pre-wrap min-h-[140px] max-h-[260px] overflow-y-auto scrollbar-thin font-sans">
            {highlightDuplicates(result.processed, result.duplicateSpans)}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ResultsSection() {
  const { results, warnings, isProcessing, totalSimilarity, processMode, selectedStyle } = useWorkbench();
  const { categories } = useContent();
  const [showLegend, setShowLegend] = useState(false);

  const stats = useMemo(() => {
    const totalOrig = results.reduce((s, r) => s + r.wordCount.original, 0);
    const totalProc = results.reduce((s, r) => s + r.wordCount.processed, 0);
    const highDupCount = results.filter(r => r.similarity >= 85).length;
    const sensitiveTotal = results.reduce((s, r) => s + r.sensitiveWords.length, 0);
    return { totalOrig, totalProc, highDupCount, sensitiveTotal, ratio: totalProc / Math.max(1, totalOrig) };
  }, [results]);

  if (isProcessing) {
    return (
      <div className="glass-card p-8 h-full flex flex-col items-center justify-center min-h-[420px]">
        <div className="relative w-20 h-20 mb-6">
          <div className="absolute inset-0 rounded-full border-4 border-amber-glow/20" />
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-amber-glow animate-spin" style={{ animationDuration: '1.2s' }} />
          <div className="absolute inset-3 rounded-full border-4 border-transparent border-t-sapphire animate-spin" style={{ animationDuration: '1.8s', animationDirection: 'reverse' }} />
          <Sparkles className="absolute inset-0 m-auto w-7 h-7 text-amber-glow animate-pulse-soft" />
        </div>
        <h3 className="font-display text-xl font-semibold text-midnight-100 mb-2">AI语义引擎处理中</h3>
        <p className="text-sm text-midnight-400 mb-6 max-w-md text-center">
          正在执行 {MODE_LABELS[processMode]} · {STYLE_LABELS[selectedStyle]}风格迁移，请稍候...
        </p>
        <div className="w-full max-w-sm space-y-2">
          {[0, 1, 2].map(i => (
            <div key={i} className="h-2 rounded-full shimmer" style={{ animationDelay: `${i * 0.2}s`, opacity: 0.8 - i * 0.2 }} />
          ))}
        </div>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="glass-card p-10 h-full flex flex-col items-center justify-center min-h-[420px] text-center">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-midnight-700 to-midnight-800 border border-white/10 flex items-center justify-center mb-5">
          <Sparkles className="w-10 h-10 text-midnight-500 animate-pulse-soft" />
        </div>
        <h3 className="font-display text-xl font-semibold text-midnight-200 mb-2">开启智能创作之旅</h3>
        <p className="text-sm text-midnight-400 max-w-sm mb-6 leading-relaxed">
          在左侧输入您的文案内容，选择处理模式与目标风格，点击「开始智能创作」，AI将为您生成优质内容。
        </p>
        <div className="flex items-center gap-6 text-xs text-midnight-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-amber-glow/15 flex items-center justify-center">
              <ChevronRight className="w-3.5 h-3.5 text-amber-glow" />
            </div>
            <span>1. 输入内容</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-sapphire/15 flex items-center justify-center">
              <Tag className="w-3.5 h-3.5 text-sapphire" />
            </div>
            <span>2. 选择风格</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-jade/15 flex items-center justify-center">
              <Gauge className="w-3.5 h-3.5 text-jade" />
            </div>
            <span>3. 生成结果</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="glass-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-0">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-glow/25 to-amber-glow/5 border border-amber-glow/25 flex items-center justify-center">
                <Gauge className="w-4.5 h-4.5 text-amber-glow" />
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-midnight-100">创作结果概览</h3>
                <p className="text-[11px] text-midnight-400 mt-0.5">
                  {MODE_LABELS[processMode]} · {STYLE_LABELS[selectedStyle]} · 共 {results.length} 条
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3">
            <div className="text-center p-3 rounded-xl bg-white/[0.02] border border-white/8 min-w-[92px]">
              <div className="font-display font-bold text-lg text-midnight-100">{stats.totalOrig.toLocaleString()}</div>
              <div className="text-[10px] text-midnight-500 mt-0.5 uppercase tracking-wider">原文字数</div>
            </div>
            <div className="text-center p-3 rounded-xl bg-amber-glow/[0.05] border border-amber-glow/20 min-w-[92px]">
              <div className="font-display font-bold text-lg text-amber-soft">{stats.totalProc.toLocaleString()}</div>
              <div className="text-[10px] text-amber-glow/60 mt-0.5 uppercase tracking-wider">生成字数</div>
            </div>
            <div className="text-center p-3 rounded-xl bg-white/[0.02] border border-white/8 min-w-[92px]">
              <div className={`font-display font-bold text-lg ${totalSimilarity >= 85 ? 'text-rose-alert' : totalSimilarity >= 60 ? 'text-amber-glow' : 'text-jade'}`}>
                {totalSimilarity}%
              </div>
              <div className="text-[10px] text-midnight-500 mt-0.5 uppercase tracking-wider">平均相似度</div>
            </div>
            <div className="text-center p-3 rounded-xl bg-white/[0.02] border border-white/8 min-w-[92px]">
              <div className={`font-display font-bold text-lg ${stats.highDupCount > 0 ? 'text-rose-alert' : 'text-jade'}`}>
                {stats.highDupCount || 0}
              </div>
              <div className="text-[10px] text-midnight-500 mt-0.5 uppercase tracking-wider">高重复风险</div>
            </div>
          </div>
        </div>

        {warnings.length > 0 && (
          <div className="mt-4 p-3 rounded-xl bg-amber-glow/10 border border-amber-glow/25 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-glow shrink-0 mt-0.5" />
            <div className="text-xs text-amber-soft space-y-0.5">
              {warnings.map((w, i) => <div key={i}>⚠️ {w}</div>)}
            </div>
          </div>
        )}

        <button
          onClick={() => setShowLegend(s => !s)}
          className="mt-4 text-[11px] text-midnight-400 hover:text-midnight-200 underline underline-offset-2 flex items-center gap-1"
        >
          {showLegend ? '收起' : '查看'}重复度图例说明
          <ChevronRight className={`w-3 h-3 transition-transform ${showLegend ? 'rotate-90' : ''}`} />
        </button>
        {showLegend && (
          <div className="mt-2 grid grid-cols-3 gap-2 text-[11px] animate-fade-in">
            <div className="flex items-center gap-2 p-2 rounded-lg bg-sapphire/10 border border-sapphire/20">
              <span className="duplicate-highlight level-low px-1.5 py-0.5 rounded text-xs">示例</span>
              <span className="text-sapphire-soft">低重复（相似词，建议关注）</span>
            </div>
            <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-glow/10 border border-amber-glow/20">
              <span className="duplicate-highlight level-medium px-1.5 py-0.5 rounded text-xs">示例</span>
              <span className="text-amber-soft">中重复（相似短语，可优化）</span>
            </div>
            <div className="flex items-center gap-2 p-2 rounded-lg bg-rose-alert/10 border border-rose-alert/20">
              <span className="duplicate-highlight level-high px-1.5 py-0.5 rounded text-xs">示例</span>
              <span className="text-rose-soft">高重复（原文照搬，建议重写）</span>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4 max-h-[calc(100vh-380px)] overflow-y-auto scrollbar-thin pr-2">
        {results.map((r, i) => (
          <ResultCard key={r.id || i} result={r} index={i} />
        ))}
      </div>
    </div>
  );
}
