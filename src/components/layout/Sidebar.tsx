import { NavLink, useLocation } from 'react-router-dom';
import {
  PenTool, History, Tags, Download, Settings, Sparkles,
  FileText, Wand2
} from 'lucide-react';
import { STYLE_LABELS } from '@shared/types';

export function Sidebar() {
  const loc = useLocation();
  const navItems = [
    { path: '/', label: '创作工作台', icon: PenTool, badge: '' },
    { path: '/history', label: '历史记录', icon: History, badge: '' },
    { path: '/tags', label: '标签分类', icon: Tags, badge: '' },
    { path: '/export', label: '批量导出', icon: Download, badge: '' },
  ];

  return (
    <aside className="w-64 shrink-0 h-full flex flex-col border-r border-white/5 bg-midnight-900/40 backdrop-blur-sm">
      <div className="p-6 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-amber-glow to-amber-soft flex items-center justify-center shadow-glow-amber">
            <Wand2 className="w-5 h-5 text-midnight-950" strokeWidth={2.5} />
            <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-jade flex items-center justify-center">
              <Sparkles className="w-2.5 h-2.5 text-white" strokeWidth={3} />
            </div>
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-midnight-50 leading-tight">TextCraft</h1>
            <p className="text-[11px] text-midnight-400">智能文本创作工坊</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto scrollbar-thin">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = item.path === '/' ? loc.pathname === '/' : loc.pathname.startsWith(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon className="w-4.5 h-4.5 shrink-0" strokeWidth={2} />
              <span className="text-sm font-medium flex-1">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/5 space-y-3">
        <div className="glass-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="w-4 h-4 text-amber-glow" />
            <span className="text-xs font-semibold text-midnight-200">风格引擎</span>
          </div>
          <div className="space-y-1.5">
            {Object.entries(STYLE_LABELS).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between text-[11px]">
                <span className="text-midnight-400">{label}</span>
                <div className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-jade animate-pulse-soft" />
                  <span className="text-jade font-medium">就绪</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button className="btn-ghost w-full justify-start text-xs text-midnight-400">
          <Settings className="w-4 h-4" />
          设置中心
        </button>
      </div>
    </aside>
  );
}
