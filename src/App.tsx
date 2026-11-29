import { useCallback, useEffect, useMemo, useState } from 'react';
import { CURRICULUM_MODULES, TOTAL_LESSONS } from './data/curriculum';
import type { AppTab, LessonVisualId } from './types/curriculum';
import { getAdjacentLesson, getLessonById } from './utils/gsMath';
import { TopBar } from './components/TopBar';
import { CurriculumSidebar } from './components/CurriculumSidebar';
import { StageCanvas } from './components/StageCanvas';
import { StepTimeline } from './components/StepTimeline';
import { StepInspector } from './components/StepInspector';
import { SandboxView } from './components/SandboxView';
import { CheatsheetView } from './components/CheatsheetView';
import { SearchModal } from './components/SearchModal';

const STORAGE_PROGRESS_KEY = 'gaussian-lab-completed-v1';
const STORAGE_THEME_KEY = 'gaussian-lab-theme-v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('learn');
  const [activeLessonId, setActiveLessonId] = useState<LessonVisualId>('rgb-pinhole');
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [completedLessons, setCompletedLessons] = useState<Set<LessonVisualId>>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_PROGRESS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LessonVisualId[];
        return new Set(parsed);
      }
    } catch {
      // Ignore storage read errors
    }
    return new Set();
  });

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage write errors
    }
  }, [isDark]);

  // Persist completed lessons
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_PROGRESS_KEY,
        JSON.stringify(Array.from(completedLessons))
      );
    } catch {
      // Ignore storage write errors
    }
  }, [completedLessons]);

  const currentData = useMemo(
    () => getLessonById(CURRICULUM_MODULES, activeLessonId) ?? {
      module: CURRICULUM_MODULES[0],
      lesson: CURRICULUM_MODULES[0].lessons[0],
    },
    [activeLessonId]
  );

  const { module: activeModule, lesson: activeLesson } = currentData;
  const safeStepIndex = Math.min(activeStepIndex, activeLesson.steps.length - 1);
  const activeStep = activeLesson.steps[safeStepIndex];
  const nextLesson = useMemo(
    () => getAdjacentLesson(CURRICULUM_MODULES, activeLesson.id, 1),
    [activeLesson.id]
  );

  // Mark lesson as completed when user reaches its final step
  useEffect(() => {
    if (activeTab === 'learn' && safeStepIndex === activeLesson.steps.length - 1) {
      setCompletedLessons((prev) => {
        if (prev.has(activeLesson.id)) return prev;
        const next = new Set(prev);
        next.add(activeLesson.id);
        return next;
      });
    }
  }, [activeLesson.id, activeLesson.steps.length, activeTab, safeStepIndex]);

  const handleSelectLesson = useCallback((lessonId: LessonVisualId, stepIdx: number = 0) => {
    setActiveLessonId(lessonId);
    setActiveStepIndex(stepIdx);
    setActiveTab('learn');
  }, []);

  const handlePrevStep = useCallback(() => {
    setActiveStepIndex((idx) => Math.max(0, idx - 1));
  }, []);

  const handleNextStep = useCallback(() => {
    if (safeStepIndex < activeLesson.steps.length - 1) {
      setActiveStepIndex(safeStepIndex + 1);
    } else if (nextLesson) {
      setCompletedLessons((prev) => new Set(prev).add(activeLesson.id));
      setActiveLessonId(nextLesson.id);
      setActiveStepIndex(0);
    }
  }, [activeLesson.id, activeLesson.steps.length, nextLesson, safeStepIndex]);

  // Global keyboard shortcuts: Left/Right arrows step through visual lesson, Cmd/Ctrl+K opens search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape' && isSearchOpen) {
        setIsSearchOpen(false);
        return;
      }
      if (isSearchOpen || activeTab !== 'learn') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextStep();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevStep();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, handleNextStep, handlePrevStep, isSearchOpen]);

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[var(--studio-bg)] text-[var(--studio-ink)] overflow-x-hidden lg:overflow-hidden">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenSearch={() => setIsSearchOpen(true)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onToggleMobileMenu={() => setIsMobileMenuOpen((o) => !o)}
      />

      {activeTab === 'learn' && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Left Column: Curriculum Tree */}
          <CurriculumSidebar
            modules={CURRICULUM_MODULES}
            activeLessonId={activeLesson.id}
            completedLessons={completedLessons}
            onSelectLesson={(id) => handleSelectLesson(id, 0)}
            totalLessons={TOTAL_LESSONS}
            isOpenMobile={isMobileMenuOpen}
            onCloseMobile={() => setIsMobileMenuOpen(false)}
          />

          {/* Center + Right Split Workspace */}
          <div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 lg:p-5 min-w-0 min-h-0 lg:overflow-hidden">
            {/* Center Column: Lesson Title + Central Interactive Visual Stage + Bottom Stepper */}
            <main className="flex-1 flex flex-col gap-3.5 min-w-0 min-h-0">
              {/* Lesson Header Bar */}
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-0.5 shrink-0">
                <div className="min-w-0">
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-[var(--studio-ink)] tracking-tight">
                    {activeLesson.title}
                  </h1>
                  <p className="text-xs text-[var(--studio-ink-muted)] mt-0.5 truncate">
                    {activeLesson.englishSubtitle}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-[var(--studio-ink-muted)] whitespace-nowrap shrink-0">
                  <span className="font-mono font-bold text-[var(--studio-ink)]">
                    {activeModule.indexLabel}
                  </span>
                  <span>{activeModule.title}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    第 {activeLesson.lessonNumberInModule} / {activeModule.lessons.length} 课
                  </span>
                </div>
              </div>

              {/* Central Hero Visual Stage */}
              <StageCanvas
                lesson={activeLesson}
                step={activeStep}
                stepIndex={safeStepIndex}
              />

              {/* Bottom Horizontal Numbered Timeline */}
              <StepTimeline
                steps={activeLesson.steps}
                activeIndex={safeStepIndex}
                onSelectStep={setActiveStepIndex}
              />
            </main>

            {/* Right Column: Concept Card + Pseudocode + Live Metrics */}
            <StepInspector
              lesson={activeLesson}
              step={activeStep}
              stepIndex={safeStepIndex}
              totalSteps={activeLesson.steps.length}
              nextLessonTitle={nextLesson?.title ?? null}
              onPrevStep={handlePrevStep}
              onNextStep={handleNextStep}
            />
          </div>
        </div>
      )}

      {activeTab === 'sandbox' && <SandboxView />}

      {activeTab === 'cheatsheet' && (
        <CheatsheetView onJumpToLesson={(id) => handleSelectLesson(id, 0)} />
      )}

      <SearchModal
        isOpen={isSearchOpen}
        modules={CURRICULUM_MODULES}
        onClose={() => setIsSearchOpen(false)}
        onJump={(lessonId, stepIdx) => handleSelectLesson(lessonId, stepIdx)}
      />
    </div>
  );
}
