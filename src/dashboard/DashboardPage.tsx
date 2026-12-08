import React, { useMemo } from 'react';
import { Award, BarChart3, Flame, MapPin, Play, RotateCcw, TrendingUp } from 'lucide-react';
import { MAP_CATEGORIES } from '../data/mapCategories';
import { CHAPTERS, SUBJECT_METAS, SUBJECT_ORDER } from '../data/syllabus';
import { DifficultyLevel, FormalTestAttempt, QuizAttemptRecord, StudentProgress, SubjectId } from '../types';
import { computeOverallStats } from '../utils/storage';

interface DashboardPageProps {
  progress: StudentProgress;
  onInspectFormalAttempt: (attempt: FormalTestAttempt) => void;
  onInspectQuizAttempt: (attempt: QuizAttemptRecord) => void;
  onDrillWeakChapter: (chapterId: string) => void;
  onStartMock: () => void;
  onOpenMapCentre?: () => void;
  onResetProgress: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  progress,
  onInspectFormalAttempt,
  onInspectQuizAttempt,
  onDrillWeakChapter,
  onStartMock,
  onOpenMapCentre,
  onResetProgress,
}) => {
  const stats = useMemo(() => computeOverallStats(progress), [progress]);

  // Subject-wise accuracy
  const subjectStats = useMemo(() => {
    const map: Record<SubjectId, { obtained: number; max: number; count: number }> = {
      history: { obtained: 0, max: 0, count: 0 },
      geography: { obtained: 0, max: 0, count: 0 },
      'political-science': { obtained: 0, max: 0, count: 0 },
      economics: { obtained: 0, max: 0, count: 0 },
    };

    for (const q of progress.quizAttempts) {
      for (const ch of Object.values(q.chapterBreakdown)) {
        map[ch.subject].obtained += ch.correct;
        map[ch.subject].max += ch.total;
        map[ch.subject].count += 1;
      }
    }
    for (const f of progress.formalAttempts) {
      if (f.subject) {
        map[f.subject].obtained += f.totalMarks;
        map[f.subject].max += f.maxMarks;
        map[f.subject].count += 1;
      }
    }
    return map;
  }, [progress.quizAttempts, progress.formalAttempts]);

  // Difficulty breakdown
  const difficultyStats = useMemo(() => {
    const map: Record<DifficultyLevel, { obtained: number; max: number; count: number }> = {
      easy: { obtained: 0, max: 0, count: 0 },
      medium: { obtained: 0, max: 0, count: 0 },
      hard: { obtained: 0, max: 0, count: 0 },
    };
    for (const q of progress.quizAttempts) {
      if (q.difficulty !== 'mixed') {
        map[q.difficulty].obtained += q.scoreObtained;
        map[q.difficulty].max += q.maxScore;
        map[q.difficulty].count += 1;
      }
    }
    for (const f of progress.formalAttempts) {
      map[f.level].obtained += f.totalMarks;
      map[f.level].max += f.maxMarks;
      map[f.level].count += 1;
    }
    return map;
  }, [progress.quizAttempts, progress.formalAttempts]);

  // Chapter-wise accuracy
  const chapterMetrics = useMemo(() => {
    const map = new Map<string, { correct: number; total: number; subject: SubjectId; title: string }>();
    for (const ch of CHAPTERS) {
      map.set(ch.id, { correct: 0, total: 0, subject: ch.subject, title: ch.title });
    }
    for (const q of progress.quizAttempts) {
      for (const [id, data] of Object.entries(q.chapterBreakdown)) {
        const cur = map.get(id);
        if (cur) {
          cur.correct += data.correct;
          cur.total += data.total;
        }
      }
    }
    return Array.from(map.entries())
      .map(([id, v]) => ({
        id,
        ...v,
        pct: v.total > 0 ? Math.round((v.correct / v.total) * 100) : null,
      }))
      .filter((x) => x.total > 0);
  }, [progress.quizAttempts]);

  const weakChapters = useMemo(() => chapterMetrics.filter((c) => (c.pct ?? 100) < 70), [chapterMetrics]);
  const strongChapters = useMemo(() => chapterMetrics.filter((c) => (c.pct ?? 0) >= 70), [chapterMetrics]);

  // Combined recent timeline sorted descending
  const recentTests = useMemo(() => {
    const list: (
      | { kind: 'formal'; item: FormalTestAttempt }
      | { kind: 'quiz'; item: QuizAttemptRecord }
    )[] = [
      ...progress.formalAttempts.map((item) => ({ kind: 'formal' as const, item })),
      ...progress.quizAttempts.map((item) => ({ kind: 'quiz' as const, item })),
    ];
    return list.sort((a, b) => b.item.timestamp - a.item.timestamp);
  }, [progress.formalAttempts, progress.quizAttempts]);

  // Improvement over time series (chronological last 12 attempts)
  const trendPoints = useMemo(() => {
    const chrono = [...recentTests].reverse().slice(-12);
    return chrono.map((entry, idx) => ({
      idx: idx + 1,
      pct: entry.item.percentage,
      label: entry.item.title,
    }));
  }, [recentTests]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
            Persistent Student Analytics · Saved Automatically in Browser Storage
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
            Performance & Board Readiness Dashboard
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300">
            Track marks, accuracy by subject and difficulty, weak chapters needing revision, and score growth over time.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onStartMock}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Play className="h-3.5 w-3.5" />
            Take Mock Test
          </button>
          <button
            type="button"
            onClick={onResetProgress}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Data
          </button>
        </div>
      </div>

      {/* Top 4 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs text-stone-500">Total Tests Attempted</div>
          <div className="mt-1 font-mono text-3xl font-bold tabular-nums">{stats.totalTestsAttempted}</div>
          <div className="mt-1 text-xs text-stone-500">{stats.totalQuestionsSolved} questions solved</div>
        </div>
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs text-stone-500">Total Marks Obtained</div>
          <div className="mt-1 font-mono text-3xl font-bold tabular-nums">
            {stats.totalMarksObtained}
            <span className="text-base text-stone-400"> / {stats.totalMaxMarks}</span>
          </div>
          <div className="mt-1 text-xs text-stone-500">Across quizzes & mock papers</div>
        </div>
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs text-stone-500">Overall Percentage</div>
          <div className="mt-1 font-mono text-3xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {stats.overallPercentage}%
          </div>
          <div className="mt-1 text-xs text-stone-500">
            {progress.mapAttempts.length} map drills completed
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs text-stone-500">Daily Streak</div>
          <div className="mt-1 font-mono text-3xl font-bold text-amber-600 dark:text-amber-400 tabular-nums inline-flex items-center gap-2">
            <Flame className="h-6 w-6" />
            {progress.dailyStreak.currentStreak}d
          </div>
          <div className="mt-1 text-xs text-stone-500">
            {progress.masteredFlashcards.length} flashcards mastered
          </div>
        </div>
      </div>

      {/* Subject-wise & Difficulty-wise Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-5">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-emerald-600" />
            <h2 className="font-display text-lg font-bold">Subject-Wise Performance</h2>
          </div>

          <div className="space-y-4">
            {SUBJECT_ORDER.map((s) => {
              const d = subjectStats[s];
              const pct = d.max > 0 ? Math.round((d.obtained / d.max) * 100) : 0;
              return (
                <div key={s} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold">{SUBJECT_METAS[s].name}</span>
                    <span className="font-mono tabular-nums text-stone-600 dark:text-stone-300">
                      {d.max > 0 ? `${pct}% (${d.obtained}/${d.max})` : 'No attempts yet'}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${SUBJECT_METAS[s].accentBg} transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-600" />
            <h2 className="font-display text-lg font-bold">Easy / Medium / Hard Accuracy</h2>
          </div>

          <div className="space-y-4">
            {(['easy', 'medium', 'hard'] as const).map((lvl) => {
              const d = difficultyStats[lvl];
              const pct = d.max > 0 ? Math.round((d.obtained / d.max) * 100) : 0;
              return (
                <div key={lvl} className="rounded-xl border border-stone-200 dark:border-stone-700 p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold capitalize">{lvl} Level</span>
                    <span className="font-mono font-bold tabular-nums">
                      {d.max > 0 ? `${pct}% · ${d.count} tests` : 'Pending'}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-600" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Improvement Over Time SVG Chart & Chapter Strengths/Weaknesses */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            <h2 className="font-display text-lg font-bold">Improvement Over Time</h2>
          </div>

          {trendPoints.length < 2 ? (
            <div className="rounded-xl border border-dashed border-stone-300 dark:border-stone-700 p-8 text-center text-xs sm:text-sm text-stone-500">
              Complete at least 2 quizzes or timed tests to plot your score trend over time.
            </div>
          ) : (
            <div className="space-y-2">
              <svg viewBox="0 0 420 180" className="w-full h-44">
                {[25, 50, 75, 100].map((v) => {
                  const y = 155 - (v / 100) * 130;
                  return (
                    <g key={v}>
                      <line x1="35" y1={y} x2="405" y2={y} className="stroke-stone-200 dark:stroke-stone-800" strokeDasharray="3 3" />
                      <text x="5" y={y + 4} className="fill-stone-400 font-mono text-[10px]">
                        {v}%
                      </text>
                    </g>
                  );
                })}
                <polyline
                  fill="none"
                  className="stroke-emerald-600 dark:stroke-emerald-400"
                  strokeWidth="2.5"
                  points={trendPoints
                    .map((p, i) => {
                      const x = 45 + (i / (trendPoints.length - 1)) * 350;
                      const y = 155 - (p.pct / 100) * 130;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
                {trendPoints.map((p, i) => {
                  const x = 45 + (i / (trendPoints.length - 1)) * 350;
                  const y = 155 - (p.pct / 100) * 130;
                  return (
                    <circle key={i} cx={x} cy={y} r="4" className="fill-emerald-600 dark:fill-emerald-400" />
                  );
                })}
              </svg>
              <div className="text-xs text-stone-500 text-center">Last {trendPoints.length} completed assessments</div>
            </div>
          )}
        </div>

        {/* Weak vs Strong Chapters & Revision Recommendations */}
        <div className="lg:col-span-6 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold">Chapter Accuracy & Revision Recommendations</h2>

          {chapterMetrics.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-300 dark:border-stone-700 p-8 text-center text-xs sm:text-sm text-stone-500">
              Attempt any chapter quiz or daily challenge to unlock Weak vs Strong chapter diagnostics.
            </div>
          ) : (
            <div className="space-y-4">
              {weakChapters.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    Needs Revision (&lt; 70% Accuracy)
                  </div>
                  <div className="space-y-2">
                    {weakChapters.slice(0, 4).map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-semibold">{c.title}</span>
                          <span className="ml-2 font-mono text-amber-700 dark:text-amber-400">{c.pct}%</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDrillWeakChapter(c.id)}
                          className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                        >
                          Practice Now
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {strongChapters.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Strong Chapters (&ge; 70% Accuracy)
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {strongChapters.slice(0, 6).map((c) => (
                      <div
                        key={c.id}
                        className="rounded-lg border border-stone-200 dark:border-stone-700 px-3 py-1.5"
                      >
                        {c.title} · <strong className="font-mono text-emerald-700 dark:text-emerald-400">{c.pct}%</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Chapter-Wise Map Practice & Revision Progress */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-emerald-600" />
            <div>
              <h2 className="font-display text-lg font-bold">Chapter-Wise Map Scores & Revision Progress</h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Each CBSE 2026–27 chapter tracks its own markers, accuracy, mastered locations, and revision queue.
              </p>
            </div>
          </div>
          {onOpenMapCentre && (
            <button
              type="button"
              onClick={onOpenMapCentre}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              Open Map Practice Centre →
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <th className="py-2.5 pr-4">Chapter / Map Topic</th>
                <th className="py-2.5 px-3 font-mono">Attempted</th>
                <th className="py-2.5 px-3 font-mono">Accuracy</th>
                <th className="py-2.5 px-3 font-mono">Best Score</th>
                <th className="py-2.5 px-3 font-mono">Mastered</th>
                <th className="py-2.5 pl-3 text-right font-mono">Needs Revision</th>
              </tr>
            </thead>
            <tbody>
              {MAP_CATEGORIES.map((cfg) => {
                const st = progress.mapCategoryStats?.[cfg.key];
                const totalLocs = cfg.getLocations().length;
                const attempted = st?.questionsAttempted ?? 0;
                if ((cfg.key === 'combined' || cfg.key === 'geo-all') && attempted === 0) return null;
                const acc = attempted > 0 && st ? Math.round((st.correctAnswers / attempted) * 100) : null;
                const best = st && st.attempts.length > 0 ? st.bestScorePct : null;
                const mastered = st?.masteredLocationIds.length ?? 0;
                const revise = st?.revisionLocationIds.length ?? 0;
                return (
                  <tr key={cfg.key} className="border-b last:border-b-0 border-stone-100 dark:border-stone-800/60">
                    <td className="py-2.5 pr-4">
                      <div className="font-medium text-stone-900 dark:text-stone-100">{cfg.title}</div>
                      <div className="text-[11px] font-mono text-stone-500">{cfg.sectionCode}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-stone-700 dark:text-stone-300">
                      {attempted}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {acc !== null ? `${acc}%` : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-stone-700 dark:text-stone-300">
                      {best !== null ? `${best}%` : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-stone-700 dark:text-stone-300">
                      {mastered}/{totalLocs}
                    </td>
                    <td
                      className={`py-2.5 pl-3 text-right font-mono font-semibold tabular-nums ${
                        revise > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-stone-400'
                      }`}
                    >
                      {revise}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recently Attempted Tests */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Recently Attempted Tests & Quizzes</h2>

        {recentTests.length === 0 ? (
          <p className="text-sm text-stone-500">No tests recorded yet. Start with the Daily Quiz or a 30-Minute Subject Test!</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                  <th className="py-2.5 pr-4">Assessment</th>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4 font-mono">Score</th>
                  <th className="py-2.5 pl-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {recentTests.slice(0, 12).map((entry) => {
                  const isFormal = entry.kind === 'formal';
                  const score = isFormal ? entry.item.totalMarks : entry.item.scoreObtained;
                  const max = isFormal ? entry.item.maxMarks : entry.item.maxScore;
                  return (
                    <tr key={entry.item.attemptId} className="border-b border-stone-100 dark:border-stone-800/60">
                      <td className="py-3 pr-4 font-medium">{entry.item.title}</td>
                      <td className="py-3 px-4 text-stone-500">
                        {new Date(entry.item.timestamp).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold tabular-nums">
                        {score}/{max} ({entry.item.percentage}%)
                      </td>
                      <td className="py-3 pl-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            isFormal ? onInspectFormalAttempt(entry.item) : onInspectQuizAttempt(entry.item)
                          }
                          className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                        >
                          Review Key
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
