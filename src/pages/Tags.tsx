import { useEffect, useState } from 'react';
import { useContent } from '@/store/useStore';
import { tagApi } from '@/lib/api';
import {
  Tag as TagIcon, Folder, Plus, Pencil, Trash2, Check, X, Search,
  LayoutGrid, Palette, Hash
} from 'lucide-react';
import { Tag, TAG_COLORS } from '@shared/types';

type TabType = 'tag' | 'category';

export function Tags() {
  const { tags, categories, setTags, setCategories, addTag, updateTag, removeTag } = useContent();
  const [activeTab, setActiveTab] = useState<TabType>('tag');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Tag | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(TAG_COLORS[0]);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [t, c] = await Promise.all([tagApi.list('tag'), tagApi.list('category')]);
      setTags(t);
      setCategories(c);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const currentList = activeTab === 'tag' ? tags : categories;
  const filtered = currentList.filter(t => t.name.toLowerCase().includes(search.toLowerCase()));

  const handleCreate = async () => {
    if (!newName.trim()) return;
    try {
      const created = await tagApi.create(newName.trim(), newColor, activeTab);
      addTag(created);
      setNewName('');
      setNewColor(TAG_COLORS[0]);
      setShowNewModal(false);
    } catch (e: any) {
      alert(e.message || '创建失败');
    }
  };

  const handleUpdate = async () => {
    if (!editing || !editName.trim()) return;
    try {
      const updated = await tagApi.update(editing.id, { name: editName.trim(), color: editColor });
      updateTag(updated);
      setEditing(null);
    } catch (e: any) {
      alert(e.message || '更新失败');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`确定删除「${name}」？关联记录将失去该标签`)) return;
    try {
      await tagApi.delete(id);
      removeTag(id);
    } catch (e: any) {
      alert(e.message || '删除失败');
    }
  };

  const startEdit = (t: Tag) => {
    setEditing(t);
    setEditName(t.name);
    setEditColor(t.color);
  };

  return (
    <div className="h-full flex flex-col">
      <header className="shrink-0 px-6 py-5 border-b border-white/5 flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-midnight-100 flex items-center gap-3">
            <LayoutGrid className="w-7 h-7 text-sapphire" />
            标签与分类管理
          </h1>
          <p className="text-sm text-midnight-400 mt-1 ml-10">
            共 <span className="text-jade font-semibold">{tags.length}</span> 个标签 · 
            <span className="text-amber-soft font-semibold"> {categories.length}</span> 个分类
          </p>
        </div>

        <button onClick={() => setShowNewModal(true)} className="btn-primary !py-2.5">
          <Plus className="w-4.5 h-4.5" />
          新建{activeTab === 'tag' ? '标签' : '分类'}
        </button>
      </header>

      <div className="shrink-0 px-6 py-4 border-b border-white/5 bg-midnight-900/20">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex p-1 rounded-xl bg-midnight-800/60 border border-white/10">
            {([
              { key: 'tag', icon: Hash, label: '标签', count: tags.length },
              { key: 'category', icon: Folder, label: '分类', count: categories.length },
            ] as const).map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
                    ${active
                      ? 'bg-gradient-to-r from-sapphire/30 to-sapphire/10 text-sapphire-soft shadow-inner'
                      : 'text-midnight-400 hover:text-midnight-200'
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${active ? 'bg-sapphire/30 text-sapphire-soft' : 'bg-white/5 text-midnight-500'}`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-midnight-500" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="搜索名称..."
              className="input-base !pl-10 !py-2.5 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="glass-card p-5 animate-pulse-soft" style={{ animationDelay: `${i * 0.08}s` }}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-white/5 shimmer" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-4 bg-white/5 rounded w-1/2 shimmer" />
                    <div className="h-3 bg-white/5 rounded w-1/3 shimmer" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-5 rounded-3xl bg-midnight-800 border border-white/10 flex items-center justify-center">
              {activeTab === 'tag' ? <TagIcon className="w-10 h-10 text-midnight-600" /> : <Folder className="w-10 h-10 text-midnight-600" />}
            </div>
            <h3 className="font-display text-xl font-semibold text-midnight-300 mb-2">
              暂无{activeTab === 'tag' ? '标签' : '分类'}
            </h3>
            <p className="text-sm text-midnight-500 mb-5">
              {search ? '没有匹配的结果，换个关键词试试' : `点击右上角创建第一个${activeTab === 'tag' ? '标签' : '分类'}`}
            </p>
            {!search && (
              <button onClick={() => setShowNewModal(true)} className="btn-secondary">
                <Plus className="w-4 h-4" />
                立即创建
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(item => (
              <div
                key={item.id}
                className="glass-card p-5 hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 group"
              >
                {editing?.id === item.id ? (
                  <div className="space-y-3 animate-fade-in">
                    <input
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      autoFocus
                      className="input-base !py-2 text-sm"
                      placeholder="名称"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {TAG_COLORS.map(c => (
                        <button
                          key={c}
                          onClick={() => setEditColor(c)}
                          className={`w-6 h-6 rounded-full border-2 transition-all ${editColor === c ? 'border-white scale-110' : 'border-transparent'}`}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setEditing(null)} className="btn-ghost !py-1.5 !px-3 text-xs">
                        <X className="w-3.5 h-3.5" /> 取消
                      </button>
                      <button onClick={handleUpdate} className="btn-secondary !py-1.5 !px-3 text-xs !bg-jade/20 !border-jade/30 !text-jade">
                        <Check className="w-3.5 h-3.5" /> 保存
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border"
                          style={{ background: `${item.color}18`, borderColor: `${item.color}35` }}
                        >
                          {activeTab === 'tag'
                            ? <TagIcon className="w-5 h-5" style={{ color: item.color }} />
                            : <Folder className="w-5 h-5" style={{ color: item.color }} />
                          }
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-midnight-100 truncate" style={{ color: item.color }}>
                            {item.name}
                          </h3>
                          <p className="text-xs text-midnight-500 mt-0.5">
                            {item.count ?? 0} 条记录 · ID: {item.id.slice(0, 10)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => startEdit(item)}
                          className="btn-ghost !p-1.5 text-midnight-400 hover:text-sapphire"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id, item.name)}
                          className="btn-ghost !p-1.5 text-midnight-400 hover:text-rose-alert"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="h-1.5 rounded-full overflow-hidden bg-midnight-900/60">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${Math.min(100, ((item.count ?? 0) / Math.max(1, ...currentList.map(t => t.count ?? 1))) * 100)}%`, background: item.color }}
                      />
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setShowNewModal(false)}>
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md glass-card p-6 animate-slide-up"
          >
            <div className="flex items-center gap-3 mb-5">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center"
                style={{ background: `${newColor}20`, border: `1px solid ${newColor}40` }}
              >
                {activeTab === 'tag'
                  ? <TagIcon className="w-5 h-5" style={{ color: newColor }} />
                  : <Folder className="w-5 h-5" style={{ color: newColor }} />
                }
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-midnight-100">新建{activeTab === 'tag' ? '标签' : '分类'}</h2>
                <p className="text-xs text-midnight-500">创建新的{activeTab === 'tag' ? '标签' : '分类'}用于内容归档</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-midnight-300 mb-2 block">名称</label>
                <input
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder={`输入${activeTab === 'tag' ? '标签' : '分类'}名称`}
                  autoFocus
                  onKeyDown={e => e.key === 'Enter' && handleCreate()}
                  className="input-base text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-midnight-300 mb-2.5 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5" /> 配色方案
                </label>
                <div className="flex flex-wrap gap-2">
                  {TAG_COLORS.map(c => (
                    <button
                      key={c}
                      onClick={() => setNewColor(c)}
                      className={`relative w-9 h-9 rounded-xl transition-all duration-200
                        ${newColor === c
                          ? 'ring-2 ring-white/80 scale-110 shadow-lg'
                          : 'hover:scale-105'
                        }`}
                      style={{ background: `linear-gradient(135deg, ${c}, ${c}99)` }}
                    >
                      {newColor === c && <Check className="absolute inset-0 m-auto w-4.5 h-4.5 text-white" strokeWidth={3} />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-6 pt-5 border-t border-white/5">
              <button onClick={() => setShowNewModal(false)} className="btn-secondary">
                取消
              </button>
              <button onClick={handleCreate} disabled={!newName.trim()} className="btn-primary">
                <Check className="w-4 h-4" /> 确认创建
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
