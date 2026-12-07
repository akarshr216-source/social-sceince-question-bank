import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  Clock,
  Compass,
  Flame,
  Infinity as InfinityIcon,
  Layers,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import { MAP_LOCATIONS } from '../data/mapData';
import { CHAPTERS, EXCLUDED_CHAPTERS, SUBJECT_METAS, SUBJECT_ORDER } from '../data/syllabus';
import { AppRoute, DifficultyLevel, StudentProgress, SubjectId } from '../types';
import { getAllQuestions } from '../utils/questionBank';
import { computeOverallStats } from '../utils/storage';

interface HomePageProps {
  progress: StudentProgress;
  onNavigate: (route: AppRoute) => void;
  onOpenSubjectChapter: (subject: SubjectId, chapterId?: string) => void;
  onStartSubjectTest: (subject: SubjectId, level: DifficultyLevel) => void;
  onStartDailyQuiz: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  progress,
  onNavigate,
  onOpenSubjectChapter,
  onStartSubjectTest,
  onStartDailyQuiz,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [quickTestSubject, setQuickTestSubject] = useState<SubjectId>('history');

  const totalQuestions = useMemo(() => getAllQuestions().length, []);
  const overall = useMemo(() => computeOverallStats(progress), [progress]);

  const matchingChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return CHAPTERS.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.topics.some((t) => t.toLowerCase().includes(q)) ||
        SUBJECT_METAS[c.subject].name.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [searchQuery]);

  return (
    <div className="space-y-16 pb-16">
      {/* 1. HERO SECTION */}
      <section className="border-b border-stone-200 dark:border-stone-800 bg-gradient-to-b from-[#F4F0E8]/70 to-transparent dark:from-[#1C1A17] dark:to-transparent">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                CBSE Class 10 Board Exam Preparation · Session 2026–2027 · Code 087
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-stone-900 dark:text-stone-50 text-balance leading-[1.12]">
                Social Science Study Hub
              </h1>

              <p className="text-base sm:text-lg text-stone-600 dark:text-stone-300 leading-relaxed max-w-xl">
                Master History, Geography, Political Science, and Economics with NCERT-aligned revision notes,{' '}
                {totalQuestions.toLocaleString()}+ bank questions, 12 difficulty-tiered timed tests, official 80-mark board mocks, interactive India map drills, and AI-powered new question generation.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('ai-generator')}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors"
                >
                  <Sparkles className="h-4 w-4" />
                  GENERATE NEW QUESTIONS
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('full-mock')}
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#25221e] px-5 py-3 text-sm font-semibold text-stone-800 dark:text-stone-100 hover:border-emerald-600 transition-colors"
                >
                  Full 80M CBSE Mock
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-stone-700 dark:text-stone-300 hover:text-emerald-700 dark:hover:text-emerald-400"
                >
                  Browse {CHAPTERS.length} Board Chapters
                </button>
              </div>
            </div>

            {/* Hero 16:9 Visual Card */}
            <div className="lg:col-span-6">
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-200 dark:bg-[#25221e] shadow-sm">
                <img
                  src="/src/assets/images/hero_social_science_study_1796651743618.jpg"
                  alt="Vintage globe, constitution desk, and Social Science atlas study workspace"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. WELCOME MESSAGE & 4-COLUMN LIVE KPI STRIP */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50">
              Complete 2026–27 Board Readiness System
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-300 max-w-2xl">
              Every chapter matches the official 2026–27 NCERT & CBSE Code 087 weightage (20 marks per discipline), filtering strictly to {CHAPTERS.length} Board Exam chapters while marking {EXCLUDED_CHAPTERS.length} internal units “Not for Board Examination”.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('syllabus-audit')}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#25221e] px-4 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:border-emerald-600 shrink-0"
          >
            View Syllabus Verification Audit
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
            <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Verified Question Bank</div>
            <div className="font-mono text-3xl font-bold text-stone-900 dark:text-stone-50 mt-1 tabular-nums">
              {totalQuestions.toLocaleString()}+
            </div>
            <div className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">14 Formats + AI Generator</div>
          </div>

          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
            <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Timed Tests Completed</div>
            <div className="font-mono text-3xl font-bold text-stone-900 dark:text-stone-50 mt-1 tabular-nums">
              {overall.totalTestsAttempted}
            </div>
            <div className="text-xs text-stone-500 mt-1">12 Mini + Full 80M Mocks</div>
          </div>

          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
            <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Overall Accuracy</div>
            <div className="font-mono text-3xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {overall.overallPercentage}%
            </div>
            <div className="text-xs text-stone-500 mt-1">{overall.totalQuestionsSolved} questions solved</div>
          </div>

          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
            <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Daily Revision Streak</div>
            <div className="font-mono text-3xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
              {progress.dailyStreak.currentStreak}d
            </div>
            <div className="text-xs text-stone-500 mt-1">{progress.bookmarks.length} bookmarked questions</div>
          </div>
        </div>
      </section>

      {/* 3. FOUR INDEPENDENT SUBJECT CARDS + CHAPTER QUICK SEARCH */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
              Four Disciplines · 20 Marks Each in Board Exam
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50">
              Explore Social Science Subjects
            </h2>
          </div>

          <div className="relative w-full md:w-96">
            <Search className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search any NCERT chapter or topic (e.g., GST, Salt March, Soil)..."
              className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#25221e] pl-10 pr-4 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>

        {matchingChapters.length > 0 && (
          <div className="rounded-2xl border border-emerald-600/30 bg-white dark:bg-[#25221e] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {matchingChapters.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onOpenSubjectChapter(ch.subject, ch.id)}
                className="rounded-xl border border-stone-200 dark:border-stone-800 p-3 text-left hover:border-emerald-600 transition-colors"
              >
                <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                  {SUBJECT_METAS[ch.subject].name} · Ch {ch.number}
                </div>
                <div className="font-semibold text-sm text-stone-900 dark:text-stone-100 mt-0.5">{ch.title}</div>
                <div className="text-xs text-stone-500 mt-1 line-clamp-1">{ch.topics.join(' · ')}</div>
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {SUBJECT_ORDER.map((subjId) => {
            const meta = SUBJECT_METAS[subjId];
            const chCount = CHAPTERS.filter((c) => c.subject === subjId).length;
            return (
              <button
                key={subjId}
                type="button"
                onClick={() => onOpenSubjectChapter(subjId)}
                className="group rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] overflow-hidden text-left hover:border-emerald-600 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden bg-stone-200 dark:bg-[#1C1A17]">
                    <img
                      src={meta.imagePath}
                      alt={meta.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="text-xs font-mono text-stone-500 dark:text-stone-400">
                      {chCount} Chapters · {meta.marksWeightage} Marks
                    </div>
                    <h3 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                      {meta.name}
                    </h3>
                    <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{meta.bookTitle}</div>
                    <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed line-clamp-3">
                      {meta.description}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-4 pt-2 flex items-center justify-between text-xs font-semibold text-stone-800 dark:text-stone-200">
                  <span>Open Chapters & Notes</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. EASY, MEDIUM, HARD TIMED TEST SHORTCUTS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                12 Custom Practice Tests · 15 Questions · 30 Marks · 30 Minutes
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50">
                Quick-Launch Easy, Medium & Hard Subject Tests
              </h2>
            </div>

            <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17]">
              {SUBJECT_ORDER.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setQuickTestSubject(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    quickTestSubject === s
                      ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                      : 'text-stone-500'
                  }`}
                >
                  {SUBJECT_METAS[s].name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                level: 'easy' as DifficultyLevel,
                title: 'Easy · Foundation Test',
                desc: 'Direct NCERT definitions, dates, terms & simple concepts (30M)',
              },
              {
                level: 'medium' as DifficultyLevel,
                title: 'Medium · CBSE Board Level',
                desc: 'Assertion–Reason, source/case analysis & standard board items (30M)',
              },
              {
                level: 'hard' as DifficultyLevel,
                title: 'Hard · HOTS & Analytical',
                desc: 'Multi-concept synthesis, data reasoning & competency challenges (30M)',
              },
            ].map((item) => (
              <div
                key={item.level}
                className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-1">
                  <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                    {SUBJECT_METAS[quickTestSubject].name} · 30 Min
                  </div>
                  <h3 className="font-display text-lg font-bold text-stone-900 dark:text-stone-50">{item.title}</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-300">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartSubjectTest(quickTestSubject, item.level)}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 py-2.5 text-xs font-semibold text-white dark:text-stone-900 hover:opacity-90"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Start {item.level.toUpperCase()} Test
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5 & 6. AI QUESTION & PAPER GENERATOR + FULL SYLLABUS CBSE MOCK SPOTLIGHT */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Question & Paper Generator Spotlight */}
        <div className="rounded-2xl border border-emerald-600/35 bg-emerald-500/5 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
              <Sparkles className="h-4 w-4" />
              AI Question Generation System · Quality Verified
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50">
              Generate Fresh NCERT Questions & Papers
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              Create unlimited non-repeating Easy, Medium, and Hard questions across all 13 CBSE formats—or generate fresh 30-mark subject papers and 80-mark full board mocks with automatic spelling & grammar verification.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('ai-generator')}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700"
            >
              <Sparkles className="h-4 w-4" />
              GENERATE NEW QUESTIONS
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ai-generator')}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#25221e] px-4 py-3 text-xs sm:text-sm font-semibold"
            >
              <InfinityIcon className="h-4 w-4 text-emerald-600" />
              Unlimited Practice
            </button>
          </div>
        </div>

        {/* Full Syllabus Mock Spotlight */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-amber-700 dark:text-amber-400">
              <Award className="h-4 w-4" />
              Official CBSE 2026–27 Code 087 Pattern · 80 Marks · 3 Hours
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50">
              Full Syllabus CBSE Mock Exam
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              38 compulsory questions balanced evenly across Section A History (20M), Section B Geography (20M), Section C Political Science (20M), and Section D Economics (20M) with internal choices & 5-mark map work.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('full-mock')}
              className="inline-flex items-center gap-2 rounded-xl bg-stone-900 dark:bg-stone-100 px-5 py-3 text-xs sm:text-sm font-semibold text-white dark:text-stone-900"
            >
              Open Full Board Mock Hub
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('subject-tests')}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 px-4 py-3 text-xs sm:text-sm font-semibold"
            >
              View 12 Subject Tests
            </button>
          </div>
        </div>
      </section>

      {/* 7, 8, 9. DAILY QUIZ, REVISION VAULT, OSWAAL BANK, MAP LAB & DASHBOARD SHORTCUTS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Daily Quiz Card */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <Flame className="h-6 w-6 text-amber-600" />
            <h3 className="font-display text-xl font-bold">Daily Social Science Quiz</h3>
            <p className="text-sm text-stone-600 dark:text-stone-300">
              10 balanced questions across all 4 subjects every day. Build your study streak and repair weak chapters.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onStartDailyQuiz}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Start Daily Quiz ({progress.dailyStreak.currentStreak}d streak)
            </button>
            <button
              type="button"
              onClick={() => onNavigate('daily-practice')}
              className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-semibold"
            >
              Practice Studio
            </button>
          </div>
        </div>

        {/* Important Questions & Revision Vault + Oswaal Bank */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <BookMarked className="h-6 w-6 text-emerald-600" />
            <h3 className="font-display text-xl font-bold">Revision Vault & Oswaal-Style Bank</h3>
            <p className="text-sm text-stone-600 dark:text-stone-300">
              Access 10 curated revision vaults (2M/3M/5M, Dates, Definitions, Last-Minute Notes) and Oswaal-style competency & user-imported questions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('important')}
              className="rounded-lg bg-stone-900 dark:bg-stone-100 px-4 py-2 text-xs font-semibold text-white dark:text-stone-900"
            >
              Important & Revision
            </button>
            <button
              type="button"
              onClick={() => onNavigate('oswaal')}
              className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-semibold"
            >
              Oswaal-Style Bank
            </button>
          </div>
        </div>

        {/* Map Practice & Analytics */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <MapPin className="h-6 w-6 text-sky-600" />
            <h3 className="font-display text-xl font-bold">Interactive Map Lab & Analytics</h3>
            <p className="text-sm text-stone-600 dark:text-stone-300">
              Practice {MAP_LOCATIONS.length} prescribed History & Geography map locations with Explore, Identify, and Click-to-Locate drills, then inspect your progress.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('maps')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 px-4 py-2 text-xs font-semibold text-white dark:text-stone-900"
            >
              <Compass className="h-3.5 w-3.5" />
              Open Map Lab
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-semibold"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Dashboard
            </button>
          </div>
        </div>
      </section>

      {/* 10. FOOTER */}
      <footer className="border-t border-stone-200 dark:border-stone-800 pt-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 no-print">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8">
          <div className="md:col-span-2 space-y-2">
            <div className="inline-flex items-center gap-2 font-display text-lg font-bold text-stone-900 dark:text-stone-50">
              <BookOpen className="h-5 w-5 text-emerald-600" />
              Social Science Study Hub
            </div>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 max-w-md">
              CBSE Class 10 Board Exam Preparation (Academic Session 2026–2027 · Subject Code 087). Designed for NCERT conceptual clarity, timed exam discipline, and interactive revision.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider">Study Modules</div>
            <div className="flex flex-col gap-1.5 text-stone-600 dark:text-stone-400">
              <button type="button" onClick={() => onNavigate('subjects')} className="text-left hover:text-emerald-600">
                All 4 Subjects & Chapters
              </button>
              <button type="button" onClick={() => onNavigate('question-bank')} className="text-left hover:text-emerald-600">
                Chapter-Wise Question Bank
              </button>
              <button type="button" onClick={() => onNavigate('oswaal')} className="text-left hover:text-emerald-600">
                Oswaal-Style & User Import Bank
              </button>
              <button type="button" onClick={() => onNavigate('important')} className="text-left hover:text-emerald-600">
                Important Questions & Revision Vault
              </button>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider">Tests & AI Practice</div>
            <div className="flex flex-col gap-1.5 text-stone-600 dark:text-stone-400">
              <button type="button" onClick={() => onNavigate('ai-generator')} className="text-left hover:text-emerald-600">
                AI Question & Paper Generator
              </button>
              <button type="button" onClick={() => onNavigate('subject-tests')} className="text-left hover:text-emerald-600">
                12 Subject Timed Tests (30M)
              </button>
              <button type="button" onClick={() => onNavigate('full-mock')} className="text-left hover:text-emerald-600">
                Full 80-Mark CBSE Mock Exam
              </button>
              <button type="button" onClick={() => onNavigate('daily-practice')} className="text-left hover:text-emerald-600">
                Daily Quiz & Unlimited Practice
              </button>
              <button type="button" onClick={() => onNavigate('syllabus-audit')} className="text-left hover:text-emerald-600">
                CBSE 2026–27 Syllabus Audit
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-stone-200 dark:border-stone-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <span>© 2026–2027 Social Science Study Hub · CBSE Class 10 Board Exam Preparation</span>
          <span className="inline-flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5" />
            All progress saved locally in your browser
          </span>
        </div>
      </footer>
    </div>
  );
};
