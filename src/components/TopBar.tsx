import React from 'react';
import { BookOpen, Sliders, FileText, Search, Sun, Moon, PanelLeft } from 'lucide-react';
import type { AppTab } from '../types/curriculum';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenSearch: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onToggleMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenSearch,
  isDark,
  onToggleTheme,
  onToggleMobileMenu,
}) => {
  const navItems: Array<{ id: AppTab; label: string; mobileLabel: string; icon: React.ReactNode }> = [
    { id: 'learn', label: '课程图解', mobileLabel: '图解', icon: <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> },
    { id: 'sandbox', label: '参数沙盒', mobileLabel: '沙盒', icon: <Sliders className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> },
    { id: 'cheatsheet', label: '速查手册', mobileLabel: '速查', icon: <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> },
  ];

  return (
    <header className="h-14 shrink-0 border-b border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 sm:px-4 lg:px-5 flex items-center justify-between gap-2 sm:gap-4 z-30">
      {/* Zone 1: Brand Wordmark (Single line, no subtitle clutter) */}
      <div className="flex items-center gap-2 shrink-0">
        {activeTab === 'learn' && (
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="打开课程目录"
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[var(--studio-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-surface-muted)] transition-colors shrink-0"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        )}
        <a
          href="#learn"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('learn');
          }}
          className="inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5B3E] rounded-md"
        >
          <span
            aria-hidden="true"
            className="w-7 h-7 rounded-md bg-[#1B1F24] dark:bg-[#F2EFE9] text-[#F2EFE9] dark:text-[#1B1F24] flex items-center justify-center font-mono text-xs font-bold tracking-tight"
          >
            3D
          </span>
          <span className="hidden sm:inline font-display text-base font-bold tracking-tight text-[var(--studio-ink)]">
            Gaussian <span className="text-[#DC5B3E] dark:text-[#EB7154]">Lab</span>
          </span>
        </a>
      </div>

      {/* Zone 2: Primary Mode Navigation */}
      <nav aria-label="主导航" className="flex items-center gap-1 sm:gap-2">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5B3E] ${
                isActive
                  ? 'bg-[#DC5B3E] text-white shadow-xs'
                  : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-muted)]'
              }`}
            >
              {item.icon}
              <span className="sm:hidden">{item.mobileLabel}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Utility Search + Theme Toggle */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="搜索课程与参数"
          className="inline-flex items-center justify-center gap-2 w-8 h-8 sm:w-auto sm:h-auto sm:px-3 sm:py-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:border-[var(--studio-ink-muted)]/40 text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Search className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden md:inline">搜索传感器、位姿、参数...</span>
          <kbd className="hidden lg:inline-block font-mono text-[10px] opacity-65 ml-1">⌘K</kbd>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? '切换到浅色纸感主题' : '切换到深色蓝图主题'}
          className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] text-[var(--studio-ink)] hover:bg-[var(--studio-surface-muted)] transition-colors cursor-pointer shrink-0"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
