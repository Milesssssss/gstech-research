import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { CHEATSHEET_CATEGORIES, CHEATSHEET_ENTRIES } from '../data/cheatsheet';
import type { CheatsheetCategory, LessonVisualId } from '../types/curriculum';

interface CheatsheetViewProps {
  onJumpToLesson: (lessonId: LessonVisualId) => void;
}

export const CheatsheetView: React.FC<CheatsheetViewProps> = ({ onJumpToLesson }) => {
  const [activeCat, setActiveCat] = useState<'all' | CheatsheetCategory['id']>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHEATSHEET_ENTRIES.filter((entry) => {
      if (activeCat !== 'all' && entry.category !== activeCat) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.codeKey.toLowerCase().includes(q) ||
        entry.role.toLowerCase().includes(q) ||
        entry.pitfall.toLowerCase().includes(q)
      );
    });
  }, [activeCat, query]);

  return (
    <main className="flex-1 overflow-y-auto workbench-scroll p-4 lg:p-6">
      <div className="max-w-[1320px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--studio-ink)]">
              3DGS 全链路工程速查手册
            </h1>
            <p className="text-sm text-[var(--studio-ink-muted)] mt-1">
              覆盖全部采集传感器、COLMAP/深度标准输入文件、官方核心训练超参数以及常见故障排障表。
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[var(--studio-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="过滤关键词 (如 LiDAR, percent_dense)..."
              aria-label="过滤速查表条目"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] text-xs text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[#DC5B3E]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="速查表分类"
          className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] w-fit"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCat === 'all'}
            onClick={() => setActiveCat('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeCat === 'all'
                ? 'bg-[#DC5B3E] text-white'
                : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
            }`}
          >
            全部条目 ({CHEATSHEET_ENTRIES.length})
          </button>
          {CHEATSHEET_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCat === cat.id}
              onClick={() => setActiveCat(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                activeCat === cat.id
                  ? 'bg-[#DC5B3E] text-white'
                  : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Responsive Structured Reference Table / Cards */}
        <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--studio-ink-muted)]">
              未找到匹配「{query}」的条目，请尝试更换关键词。
            </div>
          ) : (
            <div className="divide-y divide-[var(--studio-border)]">
              {filtered.map((entry) => (
                <article
                  key={entry.id}
                  className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-5 items-start hover:bg-[var(--studio-bg)]/55 transition-colors"
                >
                  <div className="lg:col-span-3 space-y-1">
                    <h2 className="text-sm font-bold text-[var(--studio-ink)]">{entry.name}</h2>
                    <div className="font-mono text-xs text-[#DC5B3E] dark:text-[#EB7154] break-all">
                      {entry.codeKey}
                    </div>
                    <div className="text-[11.5px] font-mono text-[var(--studio-ink-muted)] tabular-nums">
                      {entry.defaultOrSpec}
                    </div>
                  </div>

                  <div className="lg:col-span-4 text-xs leading-relaxed text-[var(--studio-ink)]/90">
                    <span className="font-semibold text-[var(--studio-ink)]">核心作用：</span>
                    {entry.role}
                  </div>

                  <div className="lg:col-span-4 text-xs leading-relaxed text-[var(--studio-ink-muted)]">
                    <span className="font-semibold text-[#B84329] dark:text-[#F49A83]">工程避坑：</span>
                    {entry.pitfall}
                  </div>

                  <div className="lg:col-span-1 flex lg:justify-end">
                    <button
                      type="button"
                      onClick={() => onJumpToLesson(entry.relatedLessonId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--studio-border)] text-[11.5px] font-semibold text-[var(--studio-ink)] hover:border-[#DC5B3E] hover:text-[#DC5B3E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>看图解</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
};
