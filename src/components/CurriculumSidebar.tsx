import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Folder, FolderOpen, FileCode2, Check, X } from 'lucide-react';
import type { CurriculumModule, LessonVisualId } from '../types/curriculum';

interface CurriculumSidebarProps {
  modules: CurriculumModule[];
  activeLessonId: LessonVisualId;
  completedLessons: Set<LessonVisualId>;
  onSelectLesson: (lessonId: LessonVisualId) => void;
  totalLessons: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const CurriculumSidebar: React.FC<CurriculumSidebarProps> = ({
  modules,
  activeLessonId,
  completedLessons,
  onSelectLesson,
  totalLessons,
  isOpenMobile,
  onCloseMobile,
}) => {
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    modules.forEach((m) => {
      initial[m.id] = true;
    });
    return initial;
  });

  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  const completedCount = completedLessons.size;
  const pct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  const sidebarBody = (
    <div className="flex flex-col h-full bg-[var(--studio-bg)] border-r border-[var(--studio-border)]">
      {/* Header */}
      <div className="px-4 py-3.5 flex items-center justify-between border-b border-[var(--studio-border)]/70">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="font-display text-sm font-bold text-[var(--studio-ink)] whitespace-nowrap">
            3DGS 全链路课程
          </h2>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[var(--studio-ink-muted)] tabular-nums">
            {totalLessons} 节专题
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="关闭目录"
            className="lg:hidden p-1 rounded-md text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Collapsible Curriculum Tree */}
      <nav aria-label="课程章节目录" className="flex-1 overflow-y-auto workbench-scroll px-2.5 py-3 space-y-1.5">
        {modules.map((mod) => {
          const isOpen = !!expandedModules[mod.id];
          const modDone = mod.lessons.filter((l) => completedLessons.has(l.id)).length;
          const hasActiveLesson = mod.lessons.some((l) => l.id === activeLessonId);

          return (
            <div key={mod.id} className="select-none">
              <button
                type="button"
                onClick={() => toggleModule(mod.id)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-2 px-2 py-2 rounded-lg text-left hover:bg-[var(--studio-surface-muted)] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] shrink-0" />
                  )}
                  {isOpen || hasActiveLesson ? (
                    <FolderOpen className="w-4 h-4 text-[#DC5B3E] dark:text-[#EB7154] shrink-0" />
                  ) : (
                    <Folder className="w-4 h-4 text-[var(--studio-ink-muted)] shrink-0" />
                  )}
                  <span className="text-[13px] font-semibold text-[var(--studio-ink)] truncate">
                    {mod.indexLabel}. {mod.title}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[var(--studio-ink-muted)] tabular-nums shrink-0">
                  {modDone}/{mod.lessons.length}
                </span>
              </button>

              {isOpen && (
                <ul className="mt-1 ml-3.5 pl-2.5 border-l border-[var(--studio-border)] space-y-0.5">
                  {mod.lessons.map((lesson) => {
                    const isActive = lesson.id === activeLessonId;
                    const isDone = completedLessons.has(lesson.id);
                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectLesson(lesson.id);
                            onCloseMobile();
                          }}
                          aria-current={isActive ? 'true' : undefined}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-[12.5px] transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[var(--studio-accent-soft)] text-[#B84329] dark:text-[#F49A83] font-semibold'
                              : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-muted)]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileCode2
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isActive ? 'text-[#DC5B3E] dark:text-[#EB7154]' : 'opacity-60'
                              }`}
                            />
                            <span className="truncate">{lesson.title}</span>
                          </div>
                          {isDone && (
                            <Check
                              aria-label="已完成"
                              className="w-3.5 h-3.5 text-[#0D9488] shrink-0"
                            />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Progress Footer */}
      <div className="px-4 py-3.5 border-t border-[var(--studio-border)] bg-[var(--studio-surface)]/70">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-semibold text-[var(--studio-ink)]">掌握进度</span>
          <span className="font-mono text-[var(--studio-ink-muted)] tabular-nums">
            {completedCount} / {totalLessons} ({pct}%)
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--studio-surface-muted)] overflow-hidden">
          <div
            className="h-full bg-[#DC5B3E] dark:bg-[#EB7154] rounded-full transition-transform duration-300 origin-left"
            style={{ transform: `scaleX(${Math.max(0.03, completedCount / Math.max(1, totalLessons))})` }}
          />
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent left column */}
      <aside className="hidden lg:block w-[264px] xl:w-[276px] shrink-0 h-full">
        {sidebarBody}
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[290px] max-w-[85vw] h-full z-10 shadow-2xl">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
};
