import { useState } from 'react';
import { useWorkbench } from '@/store/useStore';
import {
  Wand2, Shuffle, GitBranch, Briefcase, Sparkles, Feather, Minimize2,
  Hash, Expand, Shrink, AlertTriangle, ChevronDown, ChevronRight
} from 'lucide-react';
import { MODE_LABELS, STYLE_LABELS, ProcessMode, StyleType } from '@shared/types';

const modeConfig: Record<ProcessMode, {
  icon: any; desc: string; gradient: string; border: string; accent: string;
}> = {
  polish: {
    icon: Wand2,
    desc: '优化表达、修正语病、增强流畅度',
    gradient: 'from-jade/20 to-jade/5',
    border: 'border-jade/30',
    accent: 'text-jade'
  },
  rewrite: {
    icon: Shuffle,
    desc: '同义替换、句式变换、保留原意',
    gradient: 'from-sapphire/20 to-sapphire/5',
    border: 'border-sapphire/30',
    accent: 'text-sapphire'
  },
  restructure: {
    icon: GitBranch,
    desc: '语义重组、结构重排、逻辑优化',
    gradient: 'from-amber-glow/20 to-amber-glow/5',
    border: 'border-amber-glow/30',
    accent: 'text-amber-glow'
  }
};

const styleConfig: Record<StyleType, {
  icon: any; desc: string; bg: string; emoji: string;
}> = {
  formal: {
    icon: Briefcase,
    desc: '专业严谨、商务报告',
    bg: 'from-blue-600/25 via-blue-500/10 to-transparent',
    emoji: '💼'
  },
  lively: {
    icon: Sparkles,
    desc: '活力种草、社交传播',
    bg: 'from-pink-500/25 via-rose-500/10 to-transparent',
    emoji: '✨'
  },
  ancient: {
    icon: Feather,
    desc: '古韵雅致、文学气息',
    bg: 'from-emerald-600/25 via-teal-500/10 to-transparent',
    emoji: '🏮'
  },
  minimal: {
    icon: Minimize2,
    desc: '简洁精炼、一语中的',
    bg: 'from-zinc-500/25 via-gray-400/10 to-transparent',
    emoji: '🎯'
  }
};

export function ControlPanel() {
  const {
    processMode, setProcessMode,
    selectedStyle, setSelectedStyle,
    keywords, addKeyword, removeKeyword, setKeywords,
    expandRatio, shrinkRatio, setExpandRatio, setShrinkRatio,
  } = useWorkbench();

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [kwInput, setKwInput] = useState('');

  return (
    <div className="space-y-4">
      <div className="glass-card p-5">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-jade to-jade-deep flex items-center justify-center">
            <Wand2 className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-midnight-100 text-sm">处理模式</h3>
            <p className="text-[11px] text-midnight-500">选择核心文本处理方式</p>
          </div>
        </div>
        <div className="space-y-2">
          {(Object.entries(modeConfig) as [ProcessMode, typeof modeConfig[ProcessMode]][]).map(([mode, cfg]) => {
            const Icon = cfg.icon;
            const active = processMode === mode;
            return (
              <button
                key={mode}
                onClick={() => setProcessMode(mode)}
                className={`w-full relative p-3.5 rounded-xl border text-left transition-all duration-200 overflow-hidden
                  ${active
                    ? `${cfg.border} bg-gradient-to-br ${cfg.gradient}`
                    : 'border-white/8 bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/15'
                  }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center border transition-colors
                    ${active ? `border-current ${cfg.accent} bg-current/10` : 'border-white/10 text-midnight-400 bg-midnight-700/40'}`}>
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className={`font-semibold text-sm ${active ? 'text-midnight-50' : 'text-midnight-200'}`}>
                        {MODE_LABELS[mode]}
                      </h4>
                      {active && <div className="w-1.5 h-1.5 rounded-full bg-current animate-pulse-soft" />}
                    </div>
                    <p className="text-[11px] text-midnight-400 mt-0.5 leading-relaxed">{cfg.desc}</p>
                  </div>
                  {active && <ChevronRight className="w-4 h-4 mt-1 text-midnight-400" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="glass-card p-5">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-midnight-100 text-sm">风格引擎</h3>
            <p className="text-[11px] text-midnight-500">AI驱动的语义风格迁移</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {(Object.entries(styleConfig) as [StyleType, typeof styleConfig[StyleType]][]).map(([style, cfg]) => {
            const Icon = cfg.icon;
            const active = selectedStyle === style;
            return (
              <button
                key={style}
                onClick={() => setSelectedStyle(style)}
                className={`group relative p-3 rounded-xl border overflow-hidden transition-all duration-250
                  ${active
                    ? 'border-amber-glow/40 ring-1 ring-amber-glow/30 bg-midnight-800'
                    : 'border-white/8 bg-white/[0.02] hover:border-white/20'
                  }`}
              >
                {active && (
                  <div className={`absolute inset-0 bg-gradient-to-br ${cfg.bg} opacity-60`} />
                )}
                <div className="relative flex items-center gap-2.5">
                  <span className="text-xl">{cfg.emoji}</span>
                  <div className="text-left">
                    <h4 className={`text-sm font-bold ${active ? 'text-midnight-50' : 'text-midnight-200 group-hover:text-midnight-100'}`}>
                      {STYLE_LABELS[style]}
                    </h4>
                    <p className="text-[10px] text-midnight-400 leading-tight">{cfg.desc}</p>
                  </div>
                </div>
                {active && (
                  <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-glow shadow-[0_0_6px_rgba(245,158,11,0.6)]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <button
        onClick={() => setShowAdvanced(s => !s)}
        className="w-full glass-card p-4 flex items-center justify-between hover:bg-white/[0.04] transition"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-midnight-700/60 border border-white/10 flex items-center justify-center">
            <AlertTriangle className="w-4 h-4 text-amber-glow" />
          </div>
          <div className="text-left">
            <h3 className="font-semibold text-midnight-100 text-sm">高级选项</h3>
            <p className="text-[11px] text-midnight-500">关键词植入 · 篇幅调整</p>
          </div>
        </div>
        {showAdvanced
          ? <ChevronDown className="w-4 h-4 text-midnight-400" />
          : <ChevronRight className="w-4 h-4 text-midnight-400" />
        }
      </button>

      {showAdvanced && (
        <div className="glass-card p-5 space-y-5 animate-slide-up">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Hash className="w-3.5 h-3.5 text-sapphire" />
              <label className="text-xs font-semibold text-midnight-200">关键词植入</label>
              <span className="text-[10px] text-midnight-500 ml-auto">最多20个</span>
            </div>
            <div className="flex gap-2 mb-3">
              <input
                value={kwInput}
                onChange={e => setKwInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    addKeyword(kwInput);
                    setKwInput('');
                  }
                }}
                placeholder="输入关键词后回车添加..."
                className="flex-1 input-base !py-2 text-sm"
              />
              <button
                onClick={() => { addKeyword(kwInput); setKwInput(''); }}
                className="btn-secondary !px-4 !py-2 text-sm"
              >
                添加
              </button>
            </div>
            {keywords.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {keywords.map((kw, i) => (
                  <span
                    key={i}
                    className="chip !bg-sapphire/10 !border-sapphire/25 !text-sapphire-soft pr-2"
                  >
                    <span className="font-medium">{kw}</span>
                    <button
                      onClick={() => removeKeyword(i)}
                      className="ml-1 w-4 h-4 rounded-full bg-white/10 hover:bg-rose-alert/30 flex items-center justify-center text-[10px] transition-colors"
                    >
                      ×
                    </button>
                  </span>
                ))}
                <button
                  onClick={() => setKeywords([])}
                  className="text-[11px] text-midnight-500 hover:text-rose-soft underline underline-offset-2"
                >
                  清空全部
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-midnight-500 italic">未添加关键词，系统将自动优化语义分布</p>
            )}
          </div>

          <div className="border-t border-white/5 pt-5">
            <div className="flex items-center gap-2 mb-4">
              <Expand className="w-3.5 h-3.5 text-jade" />
              <label className="text-xs font-semibold text-midnight-200">篇幅调整</label>
              <span className="text-[10px] text-midnight-500 ml-auto">
                {expandRatio ? `扩写 ${Math.round(expandRatio * 100)}%` : shrinkRatio ? `缩写 ${Math.round(shrinkRatio * 100)}%` : '保持原文'}
              </span>
            </div>

            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/8">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <Expand className={`w-4 h-4 ${expandRatio ? 'text-jade' : 'text-midnight-500'}`} />
                    <span className={`text-sm font-medium ${expandRatio ? 'text-midnight-100' : 'text-midnight-400'}`}>扩写增强</span>
                  </div>
                  <span className="text-xs font-mono text-jade font-bold">
                    {expandRatio ? `${Math.round(expandRatio * 100)}%` : '关闭'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0} max={200} step={10}
                  value={expandRatio ? (expandRatio - 1) * 100 : 0}
                  onChange={e => {
                    const v = Number(e.target.value);
                    setExpandRatio(v === 0 ? undefined : 1 + v / 100);
                  }}
                  className="w-full h-1.5 rounded-full appearance-none bg-midnight-700
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
                    [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gradient-to-br
                    [&::-webkit-slider-thumb]:from-jade [&::-webkit-slider-thumb]:to-jade-deep
                    [&::-webkit-slider-thumb]:shadow-lg cursor-pointer"
                />
                <div className="flex justify-between mt-1.5 text-[10px] text-midnight-500">
                  <span>关闭</span><span>+50%</span><span>+100%</span><span>+150%</span><span>+200%</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/8">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <Shrink className={`w-4 h-4 ${shrinkRatio ? 'text-rose-alert' : 'text-midnight-500'}`} />
                    <span className={`text-sm font-medium ${shrinkRatio ? 'text-midnight-100' : 'text-midnight-400'}`}>精炼缩写</span>
                  </div>
                  <span className="text-xs font-mono text-rose-alert font-bold">
                    {shrinkRatio ? `${Math.round(shrinkRatio * 100)}%` : '关闭'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0} max={70} step={5}
                  value={shrinkRatio ? (1 - shrinkRatio) * 100 : 0}
                  onChange={e => {
                    const v = Number(e.target.value);
                    setShrinkRatio(v === 0 ? undefined : 1 - v / 100);
                  }}
                  className="w-full h-1.5 rounded-full appearance-none bg-midnight-700
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
                    [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gradient-to-br
                    [&::-webkit-slider-thumb]:from-rose-alert [&::-webkit-slider-thumb]:to-rose-600
                    [&::-webkit-slider-thumb]:shadow-lg cursor-pointer"
                />
                <div className="flex justify-between mt-1.5 text-[10px] text-midnight-500">
                  <span>关闭</span><span>30%</span><span>50%</span><span>70%</span><span>90%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
