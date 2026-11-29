import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { LessonStep } from '../types/curriculum';

interface StepTimelineProps {
  steps: LessonStep[];
  activeIndex: number;
  onSelectStep: (index: number) => void;
}

export const StepTimeline: React.FC<StepTimelineProps> = ({
  steps,
  activeIndex,
  onSelectStep,
}) => {
  return (
    <section
      aria-label="本节步骤导航"
      className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-4 py-3 shrink-0"
    >
      <div className="flex items-center justify-between gap-4 mb-2.5">
        <span className="text-xs font-semibold text-[var(--studio-ink-muted)]">
          本节拆解步骤
        </span>
        <div className="flex items-center gap-2 text-xs text-[var(--studio-ink-muted)]">
          <span className="hidden sm:inline font-mono text-[11px] opacity-80">
            ← / → 键盘切换
          </span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="font-mono font-semibold text-[var(--studio-ink)] tabular-nums">
            第 {activeIndex + 1} / {steps.length} 步
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectStep(Math.max(0, activeIndex - 1))}
          disabled={activeIndex === 0}
          aria-label="上一步"
          className="w-8 h-8 rounded-lg border border-[var(--studio-border)] flex items-center justify-center text-[var(--studio-ink)] disabled:opacity-35 hover:bg-[var(--studio-surface-muted)] transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <ol
          className="flex-1 grid gap-2 overflow-x-auto pb-0.5 workbench-scroll"
          style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(96px, 1fr))` }}
        >
          {steps.map((step, idx) => {
            const isCurrent = idx === activeIndex;
            const isPast = idx < activeIndex;
            return (
              <li key={step.id} className="relative flex flex-col items-center min-w-0">
                {/* Connecting track line */}
                {idx < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-3.5 left-[56%] right-[-50%] h-[1.5px] ${
                      isPast ? 'bg-[#DC5B3E]' : 'bg-[var(--studio-border)]'
                    }`}
                  />
                )}
                <button
                  type="button"
                  onClick={() => onSelectStep(idx)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="relative z-10 w-full flex flex-col items-center gap-1.5 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5B3E] rounded-md px-1"
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-mono text-xs font-bold transition-colors shrink-0 ${
                      isCurrent
                        ? 'bg-[#DC5B3E] text-white shadow-xs'
                        : isPast
                          ? 'bg-[var(--studio-accent-soft)] text-[#DC5B3E] dark:text-[#EB7154] border border-[#DC5B3E]/40'
                          : 'bg-[var(--studio-surface)] text-[var(--studio-ink-muted)] border border-[var(--studio-border)] group-hover:border-[var(--studio-ink-muted)]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span
                    className={`text-[11px] leading-tight text-center w-full truncate ${
                      isCurrent
                        ? 'font-semibold text-[var(--studio-ink)]'
                        : 'text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    {step.shortTitle}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <button
          type="button"
          onClick={() => onSelectStep(Math.min(steps.length - 1, activeIndex + 1))}
          disabled={activeIndex === steps.length - 1}
          aria-label="下一步"
          className="w-8 h-8 rounded-lg border border-[var(--studio-border)] flex items-center justify-center text-[var(--studio-ink)] disabled:opacity-35 hover:bg-[var(--studio-surface-muted)] transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};
