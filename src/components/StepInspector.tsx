import React from 'react';
import { ArrowLeft, ArrowRight, Lightbulb, Code2 } from 'lucide-react';
import type { Lesson, LessonStep } from '../types/curriculum';

interface StepInspectorProps {
  lesson: Lesson;
  step: LessonStep;
  stepIndex: number;
  totalSteps: number;
  nextLessonTitle: string | null;
  onPrevStep: () => void;
  onNextStep: () => void;
}

export const StepInspector: React.FC<StepInspectorProps> = ({
  lesson,
  step,
  stepIndex,
  totalSteps,
  nextLessonTitle,
  onPrevStep,
  onNextStep,
}) => {
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;
  const nextStepTitle = !isLast ? lesson.steps[stepIndex + 1]?.shortTitle : nextLessonTitle;

  const valueToneClass: Record<string, string> = {
    default: 'text-[var(--studio-ink)] bg-[var(--studio-surface-muted)]',
    vermilion: 'text-[#B84329] dark:text-[#F49A83] bg-[var(--studio-accent-soft)]',
    cobalt: 'text-[#1D4ED8] dark:text-[#93C5FD] bg-blue-500/10',
    teal: 'text-[#0F766E] dark:text-[#5EEAD4] bg-teal-500/10',
    amber: 'text-[#B45309] dark:text-[#FCD34D] bg-amber-500/12',
  };

  return (
    <aside
      aria-label="步骤讲解与伪代码"
      className="w-full lg:w-[360px] xl:w-[392px] shrink-0 lg:h-full lg:overflow-y-auto workbench-scroll space-y-4"
    >
      {/* Card 1: Concept Explanation + Notice + Step Navigation */}
      <article className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-5">
        {/* Metadata Header (Clean unboxed text with separator, zero pills) */}
        <div className="flex items-center justify-between text-xs text-[var(--studio-ink-muted)] mb-2.5">
          <span className="font-mono font-semibold tabular-nums">
            步骤 {stepIndex + 1} / {totalSteps}
          </span>
          <span className="font-medium text-[#DC5B3E] dark:text-[#EB7154]">
            {step.categoryLabel}
          </span>
        </div>

        <h2 className="font-display text-lg font-bold text-[var(--studio-ink)] leading-snug mb-3">
          {step.title}
        </h2>

        <div className="space-y-2.5 text-[13.5px] leading-relaxed text-[var(--studio-ink)]/90">
          {step.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>

        {/* Notice / Engineering Insight Box (Subtle all-around hairline border, no thick left bar) */}
        <div className="mt-4 rounded-xl border border-[#DC5B3E]/25 bg-[var(--studio-accent-soft)]/55 p-3.5 flex gap-2.5">
          <Lightbulb className="w-4 h-4 text-[#DC5B3E] dark:text-[#EB7154] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-[#B84329] dark:text-[#F49A83] mb-1">
              {step.noticeTitle}
            </h3>
            <p className="text-xs leading-relaxed text-[var(--studio-ink)]/85">
              {step.noticeText}
            </p>
          </div>
        </div>

        {/* Back / Next Actions */}
        <div className="mt-4 pt-3.5 border-t border-[var(--studio-border)] flex items-center gap-2.5">
          <button
            type="button"
            onClick={onPrevStep}
            disabled={isFirst}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--studio-border)] text-xs font-semibold text-[var(--studio-ink)] hover:bg-[var(--studio-surface-muted)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>上一步</span>
          </button>

          <button
            type="button"
            onClick={onNextStep}
            disabled={isLast && !nextLessonTitle}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#DC5B3E] hover:bg-[#C64D32] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed min-w-0"
          >
            <span className="truncate">
              {isLast
                ? nextLessonTitle
                  ? `下一节：${nextLessonTitle}`
                  : '已完成全部课程'
                : `下一步：${nextStepTitle}`}
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </article>

      {/* Card 2: Formula / Pseudocode Block (Signature dark ink card) */}
      <section className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[var(--studio-border)] flex items-center gap-2">
          <Code2 className="w-4 h-4 text-[#DC5B3E] dark:text-[#EB7154]" />
          <h3 className="text-xs font-bold text-[var(--studio-ink)]">{step.codeTitle}</h3>
        </div>
        <div className="bg-[var(--studio-code-bg)] p-3.5 overflow-x-auto">
          <pre className="font-mono text-[11.5px] leading-relaxed text-[#E6E1D8] m-0">
            <code>
              {step.codeLines.map((line) => (
                <div
                  key={line.lineNumber}
                  className={`flex gap-3 px-2 py-0.5 rounded-sm ${
                    line.highlight ? 'bg-[#DC5B3E]/20 text-white font-medium' : ''
                  }`}
                >
                  <span className="select-none text-[#6C7582] w-4 text-right shrink-0 tabular-nums">
                    {line.lineNumber}
                  </span>
                  <span className="whitespace-pre">{line.text || ' '}</span>
                </div>
              ))}
            </code>
          </pre>
        </div>
      </section>

      {/* Card 3: Live Metrics / Key Parameter Readout */}
      <section className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4">
        <h3 className="text-xs font-bold text-[var(--studio-ink)] mb-3">{step.metricsTitle}</h3>
        <dl className="divide-y divide-[var(--studio-border)]/70">
          {step.metrics.map((m) => (
            <div key={m.label} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
              <dt className="min-w-0">
                <div className="text-xs font-semibold text-[var(--studio-ink)] truncate">{m.label}</div>
                {m.sublabel && (
                  <div className="text-[11px] text-[var(--studio-ink-muted)] truncate">{m.sublabel}</div>
                )}
              </dt>
              <dd
                className={`font-mono text-[11.5px] font-semibold px-2 py-0.5 rounded-md whitespace-nowrap shrink-0 tabular-nums ${
                  valueToneClass[m.accent ?? 'default']
                }`}
              >
                {m.value}
              </dd>
            </div>
          ))}
        </dl>
        {step.metricsFooter && (
          <p className="mt-3 pt-2.5 border-t border-[var(--studio-border)]/70 text-[11.5px] text-[var(--studio-ink-muted)]">
            {step.metricsFooter}
          </p>
        )}
      </section>
    </aside>
  );
};
