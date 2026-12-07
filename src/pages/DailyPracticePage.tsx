import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Flame,
  Infinity as InfinityIcon,
  Layers,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { CHAPTERS, SUBJECT_METAS, SUBJECT_ORDER } from '../data/syllabus';
import { DifficultyLevel, QuestionItem, QuizConfig, StudentProgress, SubjectId } from '../types';
import { getDailyQuizQuestions, getObjectiveQuestions, shuffleQuestions } from '../utils/questionBank';
import { getTodayKey } from '../utils/storage';

interface DailyPracticePageProps {
  progress: StudentProgress;
  onLaunchQuiz: (config: QuizConfig, questions: QuestionItem[]) => void;
  onOpenAiGenerator?: () => void;
}

export const DailyPracticePage: React.FC<DailyPracticePageProps> = ({
  progress,
  onLaunchQuiz,
  onOpenAiGenerator,
}) => {
  const [randSubject, setRandSubject] = useState<SubjectId | 'all'>('all');
  const [randDiff, setRandDiff] = useState<DifficultyLevel | 'all'>('all');
  const [randCount, setRandCount] = useState<number>(15);
  const [randMode, setRandMode] = useState<'timed' | 'practice'>('timed');
  const [selectedChapter, setSelectedChapter] = useState<string>(CHAPTERS[0].id);

  const objectivePool = useMemo(() => getObjectiveQuestions(), []);
  const todayCompleted = progress.dailyStreak.completedDates.includes(getTodayKey());

  // Compute weak chapters (<70% accuracy in attempts)
  const weakChapterIds = useMemo(() => {
    const map = new Map<string, { c: number; t: number }>();
    for (const att of progress.quizAttempts) {
      for (const [chId, stats] of Object.entries(att.chapterBreakdown)) {
        const cur = map.get(chId) ?? { c: 0, t: 0 };
        map.set(chId, { c: cur.c + stats.correct, t: cur.t + stats.total });
      }
    }
    const weak: string[] = [];
    map.forEach((v, k) => {
      if (v.t > 0 && v.c / v.t < 0.7) weak.push(k);
    });
    return weak;
  }, [progress.quizAttempts]);

  const launchMode = (
    source: QuizConfig['source'],
    title: string,
    pool: QuestionItem[],
    count: number,
    mode: 'timed' | 'practice',
    minutes: number
  ) => {
    const picked = shuffleQuestions(pool).slice(0, count);
    onLaunchQuiz(
      {
        id: `${source}-${Date.now()}`,
        title,
        source,
        mode,
        questionCount: picked.length,
        durationSeconds: minutes * 60,
      },
      picked
    );
  };

  const bookmarkedQuestions = useMemo(
    () => objectivePool.filter((q) => progress.bookmarks.includes(q.id)),
    [objectivePool, progress.bookmarks]
  );

  const incorrectQuestions = useMemo(
    () => objectivePool.filter((q) => progress.incorrectBank.includes(q.id)),
    [objectivePool, progress.incorrectBank]
  );

  const weakQuestions = useMemo(() => {
    if (weakChapterIds.length === 0) return objectivePool.filter((q) => q.difficulty === 'hard');
    return objectivePool.filter((q) => weakChapterIds.includes(q.chapterId));
  }, [objectivePool, weakChapterIds]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
            10 Interactive Practice Engines · Streak: {progress.dailyStreak.currentStreak} Days
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
            Daily Quiz & Practice Studio
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 max-w-2xl">
            Build daily momentum with curated 10-question Social Science streaks, random generators, unlimited instant-check drills, weak-topic repair, and bookmarked revision.
          </p>
        </div>
        {onOpenAiGenerator && (
          <button
            type="button"
            onClick={onOpenAiGenerator}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            GENERATE NEW QUESTIONS
          </button>
        )}
      </div>

      {/* Custom Random Question Generator */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Shuffle className="h-5 w-5 text-emerald-600" />
          <h2 className="font-display text-xl font-bold">Random Question Generator & Custom Drill</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-500">Subject</label>
            <select
              value={randSubject}
              onChange={(e) => setRandSubject(e.target.value as SubjectId | 'all')}
              className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 text-sm"
            >
              <option value="all">Mixed (All 4 Subjects)</option>
              {SUBJECT_ORDER.map((s) => (
                <option key={s} value={s}>
                  {SUBJECT_METAS[s].name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-500">Difficulty</label>
            <select
              value={randDiff}
              onChange={(e) => setRandDiff(e.target.value as DifficultyLevel | 'all')}
              className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 text-sm"
            >
              <option value="all">All Levels</option>
              <option value="easy">Easy (NCERT)</option>
              <option value="medium">Medium (Board)</option>
              <option value="hard">Hard (HOTS)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-500">Questions</label>
            <select
              value={randCount}
              onChange={(e) => setRandCount(Number(e.target.value))}
              className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 text-sm"
            >
              <option value={10}>10 Questions</option>
              <option value={15}>15 Questions</option>
              <option value={25}>25 Questions</option>
              <option value={40}>40 Questions</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-500">Mode</label>
            <select
              value={randMode}
              onChange={(e) => setRandMode(e.target.value as 'timed' | 'practice')}
              className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 text-sm"
            >
              <option value="timed">Timed Test</option>
              <option value="practice">Practice (Instant Check)</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const pool = objectivePool.filter((q) => {
              if (randSubject !== 'all' && q.subject !== randSubject) return false;
              if (randDiff !== 'all' && q.difficulty !== randDiff) return false;
              return true;
            });
            launchMode(
              'random',
              `Custom Random Drill (${randCount} Qs)`,
              pool,
              randCount,
              randMode,
              Math.max(10, randCount)
            );
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Play className="h-4 w-4" />
          Generate & Start Quiz
        </button>
      </div>

      {/* 10 Practice Modes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* 1. Daily Quiz */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <Flame className="h-5 w-5 text-amber-600" />
            <h3 className="font-display text-xl font-bold">Daily Social Science Quiz</h3>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              Today’s balanced 10-question challenge covering History, Geography, Political Science, and Economics.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onLaunchQuiz(
                {
                  id: `daily-${getTodayKey()}`,
                  title: `Daily Social Science Quiz (${getTodayKey()})`,
                  source: 'daily',
                  mode: 'timed',
                  questionCount: 10,
                  durationSeconds: 600,
                },
                getDailyQuizQuestions(10)
              )
            }
            className="w-full rounded-lg bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            {todayCompleted ? 'Replay Today’s Daily Quiz' : 'Start Daily Quiz (10 Qs · 10m)'}
          </button>
        </div>

        {/* 2. Unlimited Practice Mode */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <InfinityIcon className="h-5 w-5 text-emerald-600" />
            <h3 className="font-display text-xl font-bold">Unlimited Practice Mode</h3>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              Untimed 50-question continuous session with instant answer verification and detailed NCERT explanations.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              launchMode('unlimited', 'Unlimited Practice Marathon (50 Qs)', objectivePool, 50, 'practice', 60)
            }
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 py-2.5 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            Launch Unlimited Practice
          </button>
        </div>

        {/* 3. Chapter Challenge */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <Target className="h-5 w-5 text-sky-600" />
            <h3 className="font-display text-xl font-bold">Chapter Challenge</h3>
            <select
              value={selectedChapter}
              onChange={(e) => setSelectedChapter(e.target.value)}
              className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 text-xs"
            >
              {CHAPTERS.map((c) => (
                <option key={c.id} value={c.id}>
                  {SUBJECT_METAS[c.subject].shortName}: {c.title}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => {
              const ch = CHAPTERS.find((c) => c.id === selectedChapter)!;
              const pool = objectivePool.filter((q) => q.chapterId === selectedChapter);
              launchMode('chapter', `Chapter Challenge: ${ch.title}`, pool, 15, 'timed', 15);
            }}
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 py-2.5 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            Start 15-Q Chapter Challenge
          </button>
        </div>

        {/* 4. Mixed Subject Test */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <Layers className="h-5 w-5 text-teal-600" />
            <h3 className="font-display text-xl font-bold">Mixed Subject Test</h3>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              20-question timed sprint combining History, Geography, Political Science, and Economics.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              launchMode('mixed', 'Mixed 4-Subject Board Test (20 Qs)', objectivePool, 20, 'timed', 20)
            }
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 py-2.5 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            Start Mixed Test (20m)
          </button>
        </div>

        {/* 5. Quick Revision Test */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <Zap className="h-5 w-5 text-amber-500" />
            <h3 className="font-display text-xl font-bold">Quick Revision Test</h3>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              5-minute rapid-fire check of 10 high-frequency NCERT facts and key definitions.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              launchMode(
                'quick-revision',
                '5-Minute Quick Revision Sprint',
                objectivePool.filter((q) => q.difficulty === 'easy'),
                10,
                'timed',
                5
              )
            }
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 py-2.5 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            Start 5-Min Sprint
          </button>
        </div>

        {/* 6. Previous-Year-Style Practice */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            <h3 className="font-display text-xl font-bold">Previous-Year-Style Practice</h3>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              Curated set of board-pattern Assertion–Reason, Case-Based, and competency MCQs.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              launchMode(
                'pyq',
                'Board Pattern PYQ-Style Drill (15 Qs)',
                objectivePool.filter((q) => q.type === 'pyq-style' || q.type === 'assertion-reason'),
                15,
                'timed',
                18
              )
            }
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 py-2.5 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            Start Board-Style Drill
          </button>
        </div>

        {/* 7. Bookmarked Questions */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <Bookmark className="h-5 w-5 text-amber-600" />
            <h3 className="font-display text-xl font-bold">Bookmarked Questions ({bookmarkedQuestions.length})</h3>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              Revisit every question you bookmarked across quizzes and the question bank.
            </p>
          </div>
          <button
            type="button"
            disabled={bookmarkedQuestions.length === 0}
            onClick={() =>
              launchMode(
                'bookmarks',
                'Bookmarked Questions Revision',
                bookmarkedQuestions,
                bookmarkedQuestions.length,
                'practice',
                20
              )
            }
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 py-2.5 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40"
          >
            {bookmarkedQuestions.length > 0 ? 'Practice Bookmarked' : 'Bookmark Questions First'}
          </button>
        </div>

        {/* 8. Incorrect Questions Practice */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <RotateCcw className="h-5 w-5 text-red-600" />
            <h3 className="font-display text-xl font-bold">Incorrect Questions ({incorrectQuestions.length})</h3>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              Automatically collects questions you missed so you can turn mistakes into strengths.
            </p>
          </div>
          <button
            type="button"
            disabled={incorrectQuestions.length === 0}
            onClick={() =>
              launchMode(
                'incorrect',
                'Incorrect Questions Repair Drill',
                incorrectQuestions,
                Math.min(20, incorrectQuestions.length),
                'practice',
                20
              )
            }
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 py-2.5 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40"
          >
            {incorrectQuestions.length > 0 ? 'Repair Incorrect Answers' : 'No Mistakes Logged Yet'}
          </button>
        </div>

        {/* 9. Weak Topic Practice */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <Target className="h-5 w-5 text-amber-600" />
            <h3 className="font-display text-xl font-bold">Weak Topic Practice</h3>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              Targets chapters where your recorded accuracy is below 70% (or HOTS challenges if none yet).
            </p>
          </div>
          <button
            type="button"
            onClick={() => launchMode('weak-topics', 'Weak Chapter Targeted Drill (15 Qs)', weakQuestions, 15, 'practice', 15)}
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 py-2.5 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            Drill Weak Topics ({weakChapterIds.length > 0 ? `${weakChapterIds.length} chapters` : 'HOTS Focus'})
          </button>
        </div>
      </div>
    </div>
  );
};
