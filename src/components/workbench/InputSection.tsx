import { useWorkbench } from '@/store/useStore';
import { FileText, AlignLeft, ListChecks, Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { INPUT_MODE_LABELS } from '@shared/types';

export function InputSection() {
  const {
    inputMode, setInputMode,
    longText, setLongText,
    paragraphTexts, addParagraph, removeParagraph, updateParagraph,
    shortTexts, addShortText, removeShortText, updateShortText,
  } = useWorkbench();

  const totalChars = inputMode === 'longtext'
    ? longText.length
    : inputMode === 'paragraph'
      ? paragraphTexts.reduce((s, t) => s + t.length, 0)
      : shortTexts.reduce((s, t) => s + t.length, 0);

  const totalItems = inputMode === 'longtext'
    ? (longText.trim() ? 1 : 0)
    : inputMode === 'paragraph'
      ? paragraphTexts.filter(t => t.trim()).length
      : shortTexts.filter(t => t.trim()).length;

  const modes = [
    { key: 'longtext' as const, icon: FileText, hint: '整篇文章、完整文案' },
    { key: 'paragraph' as const, icon: AlignLeft, hint: '分段批量处理' },
    { key: 'shorttext' as const, icon: ListChecks, hint: '标题、短句、Slogan' },
  ];

  return (
    <div className="glass-card flex flex-col h-full overflow-hidden">
      <div className="p-5 border-b border-white/5 shrink-0">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sapphire/15 border border-sapphire/25 flex items-center justify-center">
              <FileText className="w-4.5 h-4.5 text-sapphire" />
            </div>
            <div>
              <h2 className="section-title">文本输入区</h2>
              <p className="text-xs text-midnight-400 mt-0.5">支持三种输入模式 · 自动检测敏感词</p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="chip !py-1.5">
              <ListChecks className="w-3.5 h-3.5" />
              <span className="text-midnight-300">{totalItems}</span>
              <span className="text-midnight-500">条</span>
            </div>
            <div className="chip !py-1.5">
              <span className="text-midnight-300">{totalChars.toLocaleString()}</span>
              <span className="text-midnight-500">字</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {modes.map(mode => {
            const Icon = mode.icon;
            const active = inputMode === mode.key;
            return (
              <button
                key={mode.key}
                onClick={() => setInputMode(mode.key)}
                className={`group relative p-3 rounded-xl border transition-all duration-200 text-left
                  ${active
                    ? 'bg-amber-glow/10 border-amber-glow/40 text-amber-soft'
                    : 'bg-white/[0.02] border-white/8 hover:bg-white/[0.04] hover:border-white/15 text-midnight-300'
                  }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-amber-glow' : ''}`} strokeWidth={2} />
                  <span className="text-sm font-semibold">{INPUT_MODE_LABELS[mode.key]}</span>
                </div>
                <p className="text-[11px] opacity-70 leading-relaxed">{mode.hint}</p>
                {active && (
                  <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-glow shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-4">
        {inputMode === 'longtext' && (
          <div className="relative h-full min-h-[320px]">
            <textarea
              value={longText}
              onChange={e => setLongText(e.target.value)}
              placeholder={`请输入需要处理的长文本...\n\n支持整篇文章、推广文案、产品描述等内容\n系统将自动进行语义分析和智能处理`}
              className="w-full h-full min-h-[320px] resize-none input-base !text-base leading-relaxed !pt-4 !pb-14 font-sans"
            />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
              <p className="text-[11px] text-midnight-500">
                {longText.length > 0 && longText.length < 50
                  ? '💡 文本较短，建议增加更多内容以获得更好效果'
                  : longText.length > 5000
                    ? '⚠️ 内容较长，处理时间可能增加'
                    : '✨ 输入长度适中，效果最佳'
                }
              </p>
              <div className="flex gap-1">
                {[500, 1000, 3000].map(num => (
                  <button
                    key={num}
                    onClick={() => setLongText(longText + (longText && !longText.endsWith('\n') ? '\n' : '') + `（示例内容${num}字占位符）`)}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-midnight-400 hover:text-midnight-200 hover:bg-white/10 transition"
                  >
                    +{num}样例
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {inputMode === 'paragraph' && (
          <div className="space-y-3">
            {paragraphTexts.map((text, idx) => (
              <div key={idx} className="group relative animate-fade-in">
                <div className="absolute left-0 top-0 bottom-0 flex items-start pt-4 pl-3">
                  <span className="w-6 h-6 rounded-lg bg-midnight-700/60 border border-white/10 flex items-center justify-center text-[11px] font-bold text-midnight-300">
                    {idx + 1}
                  </span>
                </div>
                <textarea
                  value={text}
                  onChange={e => updateParagraph(idx, e.target.value)}
                  placeholder={`段落 ${idx + 1}：输入一段独立的内容...`}
                  className="w-full min-h-[88px] resize-y input-base !pl-11 !pr-12 !py-3 text-sm"
                  rows={3}
                />
                {paragraphTexts.length > 1 && (
                  <button
                    onClick={() => removeParagraph(idx)}
                    className="absolute right-2 top-2 p-1.5 rounded-lg text-midnight-500 hover:text-rose-alert hover:bg-rose-alert/10 opacity-0 group-hover:opacity-100 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <div className="absolute right-2 bottom-2 text-[10px] text-midnight-500 px-1.5">
                  {text.length}字
                </div>
              </div>
            ))}
            <button
              onClick={addParagraph}
              className="w-full py-3.5 rounded-xl border-2 border-dashed border-white/10 text-midnight-400 hover:border-amber-glow/40 hover:text-amber-soft hover:bg-amber-glow/5 transition-all flex items-center justify-center gap-2 text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              添加新段落
            </button>
          </div>
        )}

        {inputMode === 'shorttext' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {shortTexts.map((text, idx) => (
              <div key={idx} className="group relative animate-fade-in">
                <div className="absolute left-0 top-0 bottom-0 flex items-center pt-3 pl-3">
                  <span className="w-5 h-5 rounded-md bg-amber-glow/15 border border-amber-glow/25 flex items-center justify-center text-[10px] font-bold text-amber-soft">
                    {idx + 1}
                  </span>
                </div>
                <input
                  value={text}
                  onChange={e => updateShortText(idx, e.target.value)}
                  placeholder={`短句 ${idx + 1}：如标题、口号、描述`}
                  className="w-full input-base !pl-10 !pr-11 !py-2.5 text-sm"
                />
                {shortTexts.length > 2 && (
                  <button
                    onClick={() => removeShortText(idx)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-midnight-500 hover:text-rose-alert hover:bg-rose-alert/10 opacity-0 group-hover:opacity-100 transition"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={addShortText}
              className="md:col-span-2 py-3 rounded-xl border-2 border-dashed border-white/10 text-midnight-400 hover:border-amber-glow/40 hover:text-amber-soft hover:bg-amber-glow/5 transition-all flex items-center justify-center gap-2 text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              批量添加短句
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export { ChevronDown, ChevronUp };
