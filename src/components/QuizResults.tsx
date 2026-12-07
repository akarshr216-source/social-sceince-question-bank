import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { SUBJECT_METAS } from '../data/syllabus';
import { QuestionItem, QuizAttemptRecord } from '../types';
import { QUESTION_TYPE_LABELS } from '../utils/questionBank';
import { formatDuration } from '../utils/storage';

interface QuizResultsProps {
  attempt: QuizAttemptRecord;
  questions: QuestionItem[];
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onToggleSubjectivePoint?: (qId: string, pointIndex: number, pointMarks: number, totalQMarks: number) => void;
  onPracticeIncorrect: (incorrectQuestions: QuestionItem[]) => void;
  onGenerateNewQuiz?: () => void;
  onGenerateAiSet?: () => Promise<void>;
  onRetrySameQuiz: () => void;
  onBackHome: () => void;
}

export const QuizResults: React.FC<QuizResultsProps> = ({
  attempt,
  questions,
  bookmarks,
  onToggleBookmark,
  onToggleSubjectivePoint,
  onPracticeIncorrect,
  onGenerateNewQuiz,
  onGenerateAiSet,
  onRetrySameQuiz,
  onBackHome,
}) => {
  const [generatingSet, setGeneratingSet] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'incorrect' | 'correct'>('all');

  const incorrectList = useMemo(
    () => questions.filter((q) => attempt.incorrectQuestionIds.includes(q.id)),
    [questions, attempt.incorrectQuestionIds]
  );

  const chapterEntries = useMemo(
    () => Object.entries(attempt.chapterBreakdown ?? {}),
    [attempt.chapterBreakdown]
  );

  const unattemptedCount = useMemo(() => {
    if (typeof attempt.unattemptedCount === 'number') return attempt.unattemptedCount;
    return questions.filter((q) => {
      const a = attempt.answers[q.id];
      return a === undefined || a === '';
    }).length;
  }, [attempt, questions]);

  const incorrectCount = useMemo(() => {
    if (typeof attempt.incorrectCount === 'number') return attempt.incorrectCount;
    return Math.max(0, attempt.totalQuestions - attempt.correctCount - unattemptedCount);
  }, [attempt, unattemptedCount]);

  const filteredQuestions = useMemo(() => {
    if (filterMode === 'incorrect') {
      return questions.filter((q) => attempt.incorrectQuestionIds.includes(q.id));
    }
    if (filterMode === 'correct') {
      return questions.filter((q) => !attempt.incorrectQuestionIds.includes(q.id));
    }
    return questions;
  }, [questions, attempt.incorrectQuestionIds, filterMode]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & Review Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {incorrectList.length > 0 && (
            <button
              type="button"
              onClick={() => onPracticeIncorrect(incorrectList)}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-amber-600/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
            >
              Practice {incorrectList.length} Incorrect
            </button>
          )}
          {onGenerateAiSet && (
            <button
              type="button"
              disabled={generatingSet}
              onClick={async () => {
                setGeneratingSet(true);
                try {
                  await onGenerateAiSet();
                } finally {
                  setGeneratingSet(false);
                }
              }}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
            >
              {generatingSet ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Generate Fresh AI Set
            </button>
          )}
          {onGenerateNewQuiz && (
            <button
              type="button"
              onClick={onGenerateNewQuiz}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              Generate New Quiz
            </button>
          )}
          <button
            type="button"
            onClick={onRetrySameQuiz}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry Same Quiz
          </button>
        </div>
      </div>

      {/* Summary KPI Grid */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 sm:p-8 space-y-6">
        <div>
          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
            Quiz Summary · Complete Answer Key & Explanations
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">{attempt.title}</h1>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1c1a17] p-3.5">
            <div className="text-[11px] text-stone-500">Marks</div>
            <div className="font-mono text-xl font-bold mt-0.5 tabular-nums">
              {attempt.scoreObtained}/{attempt.maxScore}
            </div>
          </div>
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1c1a17] p-3.5">
            <div className="text-[11px] text-stone-500">Accuracy</div>
            <div className="font-mono text-xl font-bold mt-0.5 text-emerald-700 dark:text-emerald-400 tabular-nums">
              {attempt.percentage}%
            </div>
          </div>
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1c1a17] p-3.5">
            <div className="text-[11px] text-stone-500">Correct</div>
            <div className="font-mono text-xl font-bold mt-0.5 text-emerald-700 dark:text-emerald-400 tabular-nums">
              {attempt.correctCount}
            </div>
          </div>
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1c1a17] p-3.5">
            <div className="text-[11px] text-stone-500">Incorrect</div>
            <div className="font-mono text-xl font-bold mt-0.5 text-red-600 dark:text-red-400 tabular-nums">
              {incorrectCount}
            </div>
          </div>
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1c1a17] p-3.5">
            <div className="text-[11px] text-stone-500">Unattempted</div>
            <div className="font-mono text-xl font-bold mt-0.5 text-stone-600 dark:text-stone-300 tabular-nums">
              {unattemptedCount}
            </div>
          </div>
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1c1a17] p-3.5">
            <div className="text-[11px] text-stone-500">Time Taken</div>
            <div className="font-mono text-xl font-bold mt-0.5 tabular-nums">
              {formatDuration(attempt.durationTakenSeconds)}
            </div>
          </div>
        </div>

        {/* Performance by Chapter Table (for Random Chapter Challenge & Mixed Quizzes) */}
        {chapterEntries.length > 1 && (
          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
            <h2 className="font-display text-lg font-bold">Performance Breakdown by Chapter</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {chapterEntries.map(([chId, st]) => {
                const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
                return (
                  <div
                    key={chId}
                    className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-3.5 space-y-1.5"
                  >
                    <div className="text-[11px] font-mono text-stone-500">{SUBJECT_METAS[st.subject].name}</div>
                    <div className="text-sm font-semibold text-stone-900 dark:text-stone-100 line-clamp-1">
                      {st.chapterName}
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span>
                        {st.correct}/{st.total} correct
                      </span>
                      <span className={pct >= 70 ? 'text-emerald-700 dark:text-emerald-400 font-bold' : 'text-amber-600 font-bold'}>
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                      <div className="h-full bg-emerald-600" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Filter Bar for Reviewing All vs Incorrect vs Correct */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">Answer Key & Detailed Explanations</h2>
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17]">
          {[
            { id: 'all', label: `All (${questions.length})` },
            { id: 'incorrect', label: `Incorrect (${incorrectList.length})` },
            { id: 'correct', label: `Correct (${questions.length - incorrectList.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id as typeof filterMode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterMode === tab.id
                  ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-500'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Questions Review List */}
      <div className="space-y-4">
        {filteredQuestions.map((q) => {
          const origIdx = questions.findIndex((item) => item.id === q.id);
          const isObj = Array.isArray(q.options) && q.options.length >= 2 && typeof q.correctIndex === 'number';
          const sel = attempt.answers[q.id];
          const isRight = isObj ? sel === q.correctIndex : !attempt.incorrectQuestionIds.includes(q.id);
          const isBookmarked = bookmarks.includes(q.id);

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="font-mono text-stone-500">
                  Q.{origIdx + 1} · {q.chapterName} · {QUESTION_TYPE_LABELS[q.type]} · {q.marks || 1}M · {q.topic}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(q.id)}
                    className={`inline-flex items-center gap-1 font-semibold ${
                      isBookmarked ? 'text-amber-600 dark:text-amber-400' : 'text-stone-500'
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                    {isBookmarked ? 'Bookmarked' : 'Bookmark'}
                  </button>
                  {isObj &&
                    (isRight ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" /> Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-400">
                        <XCircle className="h-4 w-4" /> {sel === undefined ? 'Unattempted' : 'Incorrect'}
                      </span>
                    ))}
                </div>
              </div>

              {q.passage && (
                <p className="text-xs italic text-stone-600 dark:text-stone-300 bg-stone-50 dark:bg-[#1c1a17] p-3 rounded-lg">
                  “{q.passage}”
                </p>
              )}

              <p className="text-sm sm:text-base font-medium whitespace-pre-line">{q.prompt}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
                <div className="rounded-lg border border-stone-200 dark:border-stone-700 p-3">
                  <span className="text-xs text-stone-500 block">Your Answer</span>
                  <span className="font-medium whitespace-pre-line">
                    {isObj
                      ? typeof sel === 'number' && q.options
                        ? q.options[sel]
                        : 'Not Attempted'
                      : typeof sel === 'string' && sel.trim()
                      ? sel
                      : 'Not Attempted'}
                  </span>
                </div>
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
                  <span className="text-xs text-emerald-700 dark:text-emerald-400 block">
                    {isObj ? 'Correct Answer' : 'Model NCERT Answer'}
                  </span>
                  <span className="font-medium whitespace-pre-line">{q.correctAnswer}</span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
                <strong className="text-stone-900 dark:text-stone-100">Explanation:</strong> {q.explanation}
              </p>

              {!isObj && q.markingPoints && q.markingPoints.length > 0 && (
                <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-3.5 space-y-2">
                  <div className="text-xs font-semibold text-stone-700 dark:text-stone-200">
                    Self-Evaluate Value Points ({q.marks} Marks Max):
                  </div>
                  <div className="space-y-1.5">
                    {q.markingPoints.map((mp, mpIdx) => {
                      const key = `${q.id}-mp-${mpIdx}`;
                      const checked = Boolean(attempt.checkedSubjectivePoints?.[key]);
                      return (
                        <label key={key} className="flex items-start gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              onToggleSubjectivePoint?.(q.id, mpIdx, 1, q.marks || 1)
                            }
                            className="mt-0.5 rounded border-stone-300 text-emerald-600 focus:ring-emerald-600"
                          />
                          <span className="text-stone-700 dark:text-stone-300 flex-1">{mp}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
