import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import type { CurriculumModule, LessonVisualId } from '../types/curriculum';
import { searchCurriculum } from '../utils/gsMath';

interface SearchModalProps {
  isOpen: boolean;
  modules: CurriculumModule[];
  onClose: () => void;
  onJump: (lessonId: LessonVisualId, stepIndex: number) => void;
}

const SUGGESTED_KEYWORDS = ['鱼眼', 'LiDAR', 'RTK', 'COLMAP', 'OpenCV', 'Init Pos', 'Split', 'Opacity Reset', 'MCMC'];

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  modules,
  onClose,
  onJump,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const results = useMemo(() => searchCurriculum(modules, query), [modules, query]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="全局课程与参数搜索"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-xl rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] shadow-2xl overflow-hidden">
        {/* Search Input Header */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--studio-border)]">
          <Search className="w-4 h-4 text-[var(--studio-ink-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索传感器、位姿变换、深度先验、Split / Clone 或超参数..."
            aria-label="搜索课程内容"
            className="flex-1 bg-transparent text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭搜索窗口"
            className="p-1.5 rounded-lg text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-muted)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results or Quick Keywords */}
        <div className="max-h-[58vh] overflow-y-auto workbench-scroll p-3">
          {!query.trim() ? (
            <div className="p-2 space-y-3">
              <div className="text-xs font-semibold text-[var(--studio-ink-muted)]">
                高频检索关键词
              </div>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_KEYWORDS.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => setQuery(kw)}
                    className="px-3 py-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] text-xs font-medium text-[var(--studio-ink)] hover:border-[#DC5B3E] hover:text-[#DC5B3E] transition-colors cursor-pointer"
                  >
                    {kw}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--studio-ink-muted)]">
              未找到匹配「{query}」的步骤，试试搜索 COLMAP、LiDAR、SH 或 Split。
            </div>
          ) : (
            <ul className="space-y-1">
              {results.map((item) => (
                <li key={`${item.lessonId}-${item.stepIndex}`}>
                  <button
                    type="button"
                    onClick={() => {
                      onJump(item.lessonId, item.stepIndex);
                      onClose();
                    }}
                    className="w-full p-3 rounded-xl text-left hover:bg-[var(--studio-bg)] transition-colors flex items-center justify-between gap-3 group cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] text-[var(--studio-ink-muted)] flex items-center gap-1.5">
                        <span>{item.moduleTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.lessonTitle}</span>
                      </div>
                      <div className="text-xs font-bold text-[var(--studio-ink)] group-hover:text-[#DC5B3E] mt-0.5 truncate">
                        第 {item.stepIndex + 1} 步：{item.stepTitle}
                      </div>
                      <p className="text-[11.5px] text-[var(--studio-ink-muted)] mt-0.5 line-clamp-1">
                        {item.snippet}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[var(--studio-ink-muted)] group-hover:text-[#DC5B3E] shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
