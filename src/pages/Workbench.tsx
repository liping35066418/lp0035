import { useEffect, useState } from 'react';
import { InputSection } from '@/components/workbench/InputSection';
import { ControlPanel } from '@/components/workbench/ControlPanel';
import { ResultsSection } from '@/components/workbench/ResultsSection';
import { useWorkbench, useContent } from '@/store/useStore';
import { textApi, historyApi } from '@/lib/api';
import {
  Wand2, Play, AlertTriangle, Trash2, Save, Gauge,
  History as HistoryIcon, Sparkles, Activity
} from 'lucide-react';
import { MODE_LABELS, STYLE_LABELS, ProcessResult } from '@shared/types';

export function Workbench() {
  const wb = useWorkbench();
  const { addHistory, categories, tags } = useContent();
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  };

  const handleProcess = async () => {
    const texts = wb.getInputTexts();
    if (texts.length === 0) {
      showToast('请先输入需要处理的文本内容', 'error');
      return;
    }

    wb.setIsProcessing(true);
    wb.setResults([]);
    wb.setWarnings([]);
    wb.setActiveTab('results');

    try {
      const filterCheck = await textApi.checkFilter(texts);

      const resp = await textApi.process({
        mode: wb.processMode,
        inputMode: wb.inputMode,
        texts,
        style: wb.selectedStyle,
        keywords: wb.keywords.length > 0 ? wb.keywords : undefined,
        expandRatio: wb.expandRatio,
        shrinkRatio: wb.shrinkRatio,
      });

      wb.setResults(resp.results);
      wb.setTotalSimilarity(resp.totalSimilarity);

      const mergedWarnings = [...resp.warnings];
      if (filterCheck?.hasSensitive) {
        mergedWarnings.push(`输入内容包含敏感词：${filterCheck.words.slice(0, 5).join('、')}${filterCheck.words.length > 5 ? '等' : ''}，已自动过滤处理`);
      }
      wb.setWarnings(mergedWarnings);

      try {
        const saved = await historyApi.create({
          mode: wb.processMode,
          inputMode: wb.inputMode,
          style: wb.selectedStyle,
          results: resp.results,
          tags: [],
          categoryId: undefined,
        });
        addHistory(saved);
      } catch { /* ignore save error */ }

      showToast(`成功生成 ${resp.results.length} 条内容`, 'success');
    } catch (err: any) {
      showToast(err.message || '处理失败，请重试', 'error');
    } finally {
      wb.setIsProcessing(false);
    }
  };

  const handleSaveAll = async () => {
    if (wb.results.length === 0) return;
    try {
      const saved = await historyApi.create({
        mode: wb.processMode,
        inputMode: wb.inputMode,
        style: wb.selectedStyle,
        results: wb.results,
        tags: [],
      });
      addHistory(saved);
      showToast('已保存至历史记录', 'success');
    } catch (e: any) {
      showToast(e.message || '保存失败', 'error');
    }
  };

  return (
    <div className="h-full flex flex-col">
      <header className="shrink-0 px-6 py-4 border-b border-white/5 flex items-center justify-between bg-gradient-to-r from-midnight-900/60 via-midnight-800/40 to-transparent backdrop-blur-sm">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-bold bg-gradient-to-r from-midnight-100 via-amber-soft to-midnight-200 bg-clip-text text-transparent">
              智能创作工作台
            </h1>
            <span className="chip !bg-jade/10 !border-jade/25 !text-jade text-[10px]">
              <Activity className="w-3 h-3" />
              引擎在线
            </span>
          </div>
          <p className="text-xs text-midnight-400 mt-1 ml-0.5">
            NLP 语义处理 · AI 风格仿写 · 相似度检测 · 批量任务管理
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.03] border border-white/10">
            <Gauge className="w-4 h-4 text-sapphire" />
            <div className="text-xs">
              <div className="text-midnight-300 font-medium">
                {MODE_LABELS[wb.processMode]} → <span className="text-amber-soft">{STYLE_LABELS[wb.selectedStyle]}</span>
              </div>
              <div className="text-[10px] text-midnight-500">
                {wb.getInputTexts().length} 条待处理 · {wb.results.length} 条已生成
              </div>
            </div>
          </div>

          <button onClick={() => wb.clearAll()} className="btn-secondary !px-3.5 !py-2.5 text-sm">
            <Trash2 className="w-4 h-4" />
            <span className="hidden md:inline">清空</span>
          </button>
          <button
            onClick={handleSaveAll}
            disabled={wb.results.length === 0}
            className="btn-secondary !px-3.5 !py-2.5 text-sm"
          >
            <Save className="w-4 h-4" />
            <span className="hidden md:inline">保存全部</span>
          </button>
          <button
            onClick={handleProcess}
            disabled={wb.isProcessing}
            className="btn-primary !px-5 !py-2.5 text-sm"
          >
            {wb.isProcessing ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" />
                处理中...
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                <Play className="w-3.5 h-3.5 -ml-1" fill="currentColor" />
                开始智能创作
              </>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 p-6 grid grid-cols-12 gap-5 overflow-hidden">
        <section className="col-span-5 xl:col-span-4 min-h-0 flex flex-col">
          <InputSection />
        </section>

        <section className="col-span-7 xl:col-span-5 min-h-0 flex flex-col overflow-y-auto scrollbar-thin pr-1">
          <ResultsSection />
        </section>

        <aside className="col-span-12 xl:col-span-3 min-h-0 overflow-y-auto scrollbar-thin space-y-4">
          <ControlPanel />
        </aside>
      </main>

      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 animate-slide-up
          ${toast.type === 'success' ? 'bg-jade text-white border border-jade-deep' : ''}
          ${toast.type === 'error' ? 'bg-rose-alert text-white border border-rose-600' : ''}
          ${toast.type === 'info' ? 'bg-sapphire text-white border border-blue-600' : ''}
        `}>
          {toast.type === 'error' ? <AlertTriangle className="w-4.5 h-4.5" /> :
            toast.type === 'success' ? <HistoryIcon className="w-4.5 h-4.5" /> :
              <Sparkles className="w-4.5 h-4.5" />}
          <span className="text-sm font-medium">{toast.msg}</span>
        </div>
      )}
    </div>
  );
}
