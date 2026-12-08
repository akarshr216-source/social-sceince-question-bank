import React, { useState } from 'react';
import { BookOpen, Flame, Menu, Moon, Sparkles, Sun, X } from 'lucide-react';
import { AppRoute } from '../types';

interface HeaderProps {
  currentRoute: AppRoute;
  theme: 'light' | 'dark';
  streakDays: number;
  onNavigate: (route: AppRoute) => void;
  onToggleTheme: () => void;
  onStartDailyQuiz: () => void;
}

const NAV_ITEMS: { route: AppRoute; label: string }[] = [
  { route: 'subjects', label: 'Subjects' },
  { route: 'subject-tests', label: 'Timed Tests' },
  { route: 'full-mock', label: 'Full Mock' },
  { route: 'question-bank', label: 'Question Bank' },
  { route: 'ai-generator', label: 'AI Generator' },
  { route: 'maps', label: 'Map Centre' },
  { route: 'syllabus-audit', label: 'Syllabus Audit' },
  { route: 'dashboard', label: 'Dashboard' },
];

export const Header: React.FC<HeaderProps> = ({
  currentRoute,
  theme,
  streakDays,
  onNavigate,
  onToggleTheme,
  onStartDailyQuiz,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isNavActive = (route: AppRoute) => {
    if (currentRoute === route) return true;
    if (route === 'subject-tests' && (currentRoute === 'subject-exam' || currentRoute === 'subject-results' || currentRoute === 'subject-solutions')) {
      return true;
    }
    if (route === 'full-mock' && (currentRoute === 'board-exam' || currentRoute === 'board-results' || currentRoute === 'board-solutions')) {
      return true;
    }
    return false;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 dark:border-stone-800 bg-[#FAF8F4]/95 dark:bg-[#141210]/95 backdrop-blur-md no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Zone */}
        <button
          type="button"
          onClick={() => {
            onNavigate('home');
            setMobileOpen(false);
          }}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 group"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
            <BookOpen className="h-4 w-4" />
          </span>
          <div>
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-stone-900 dark:text-stone-50 block leading-none">
              Social Science Hub
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 hidden sm:block mt-0.5">
              CBSE Class 10 · 2026–27
            </span>
          </div>
        </button>

        {/* Center Navigation Links */}
        <nav className="hidden xl:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(item.route);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                    : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                {item.route === 'ai-generator' && <Sparkles className="h-3.5 w-3.5 text-emerald-500" />}
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Action Zone */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#25221e] text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              onStartDailyQuiz();
              setMobileOpen(false);
            }}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            <Flame className="h-3.5 w-3.5 text-amber-300" />
            <span>Daily Quiz</span>
            {streakDays > 0 && <span className="font-mono text-[11px] opacity-90">· {streakDays}d</span>}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="xl:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#25221e] text-stone-700 dark:text-stone-200"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-stone-200 dark:border-stone-800 bg-[#FAF8F4] dark:bg-[#141210] px-4 py-4 space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => {
                  onNavigate(item.route);
                  setMobileOpen(false);
                }}
                className={`px-3 py-2.5 rounded-lg text-xs font-semibold text-left transition-colors ${
                  isNavActive(item.route)
                    ? 'bg-emerald-600 text-white'
                    : 'border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] text-stone-800 dark:text-stone-200'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                onNavigate('important');
                setMobileOpen(false);
              }}
              className="px-3 py-2.5 rounded-lg text-xs font-semibold text-left border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e]"
            >
              Revision Vault
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('oswaal');
                setMobileOpen(false);
              }}
              className="px-3 py-2.5 rounded-lg text-xs font-semibold text-left border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e]"
            >
              Oswaal Bank
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('daily-practice');
                setMobileOpen(false);
              }}
              className="px-3 py-2.5 rounded-lg text-xs font-semibold text-left border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e]"
            >
              Daily Studio
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
