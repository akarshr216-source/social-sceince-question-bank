import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Flag,
  Loader2,
  Plus,
  Send,
  XCircle,
} from 'lucide-react';
import { DifficultyLevel, QuestionItem, QuizAttemptRecord, QuizConfig } from '../types';
import { generateNewQuestions } from '../utils/aiGenerator';
import { QUESTION_TYPE_LABELS } from '../utils/questionBank';
import { formatDuration } from '../utils/storage';

interface QuizRunnerProps {
  config: QuizConfig;
  questions: QuestionItem[];
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onQuestionsUpdated?: () => void;
  onComplete: (attempt: QuizAttemptRecord, finalQuestions?: QuestionItem[]) => void;
  onCancel: () => void;
}

function isQuestionAnswered(q: QuestionItem, val: string | number | undefined): boolean {
  const isObj = Array.isArray(q.options) && q.options.length >= 2 && typeof q.correctIndex === 'number';
  if (isObj) return typeof val === 'number';
  return typeof val === 'string' && val.trim().length > 0;
}

export const QuizRunner: React.FC<QuizRunnerProps> = ({
  config,
  questions: initialQuestions,
  bookmarks,
  onToggleBookmark,
  onQuestionsUpdated,
  onComplete,
  onCancel,
}) => {
  const [sessionQuestions, setSessionQuestions] = useState<QuestionItem[]>(initialQuestions);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [checkedPractice, setCheckedPractice] = useState<Set<string>>(new Set());
  const [remainingSeconds, setRemainingSeconds] = useState(config.durationSeconds);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [generatingNext, setGeneratingNext] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const isPractice = config.mode === 'practice';
  const current = sessionQuestions[idx];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      if (!isPractice) {
        setRemainingSeconds((r) => (r <= 1 ? 0 : r - 1));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPractice]);

  const finishQuiz = () => {
    let correctCount = 0;
    let incorrectCount = 0;
    let unattemptedCount = 0;
    let scoreObtained = 0;
    let maxScore = 0;
    const incorrectIds: string[] = [];
    const breakdown: QuizAttemptRecord['chapterBreakdown'] = {};
    const diffBreakdown: Record<DifficultyLevel, { correct: number; total: number }> = {
      easy: { correct: 0, total: 0 },
      medium: { correct: 0, total: 0 },
      hard: { correct: 0, total: 0 },
    };
    const topicBreakdown: Record<string, { correct: number; total: number; chapterId: string }> = {};

    for (const q of sessionQuestions) {
      const qMarks = q.marks || 1;
      maxScore += qMarks;
      if (!breakdown[q.chapterId]) {
        breakdown[q.chapterId] = { correct: 0, total: 0, subject: q.subject, chapterName: q.chapterName };
      }
      breakdown[q.chapterId].total += 1;
      diffBreakdown[q.difficulty].total += 1;

      if (!topicBreakdown[q.topic]) {
        topicBreakdown[q.topic] = { correct: 0, total: 0, chapterId: q.chapterId };
      }
      topicBreakdown[q.topic].total += 1;

      const isObj = Array.isArray(q.options) && q.options.length >= 2 && typeof q.correctIndex === 'number';
      const ans = answers[q.id];
      const answered = isQuestionAnswered(q, ans);

      if (!answered) {
        unattemptedCount += 1;
        incorrectIds.push(q.id);
      } else if (isObj) {
        const isRight = ans === q.correctIndex;
        if (isRight) {
          correctCount += 1;
          scoreObtained += qMarks;
          breakdown[q.chapterId].correct += 1;
          diffBreakdown[q.difficulty].correct += 1;
          topicBreakdown[q.topic].correct += 1;
        } else {
          incorrectCount += 1;
          incorrectIds.push(q.id);
        }
      } else {
        // Subjective question attempted; marking points are self-checked in QuizResults
        // (start unmarked until student self-evaluates on results screen)
      }
    }

    const record: QuizAttemptRecord = {
      attemptId: `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      title: config.title,
      source: config.source,
      subject: config.subject && config.subject !== 'all' ? config.subject : 'mixed',
      difficulty: config.difficulty && config.difficulty !== 'all' ? config.difficulty : 'mixed',
      totalQuestions: sessionQuestions.length,
      correctCount,
      incorrectCount,
      unattemptedCount,
      scoreObtained,
      maxScore,
      percentage: maxScore > 0 ? Math.round((scoreObtained / maxScore) * 100) : 0,
      durationTakenSeconds: Math.max(1, elapsedSeconds),
      difficultyBreakdown: diffBreakdown,
      topicBreakdown,
      checkedSubjectivePoints: {},
      chapterBreakdown: breakdown,
      incorrectQuestionIds: incorrectIds,
      answers,
      questionIds: sessionQuestions.map((q) => q.id),
    };
    onComplete(record, sessionQuestions);
  };

  const handleGenerateNextQuestion = async () => {
    setGenError(null);
    setGeneratingNext(true);
    try {
      const targetSubject = config.subject && config.subject !== 'all' ? config.subject : current?.subject ?? 'mixed';
      const targetDiff =
        config.difficulty && config.difficulty !== 'all' ? config.difficulty : current?.difficulty ?? 'medium';
      const targetType =
        config.questionType && config.questionType !== 'all' && config.questionType !== 'pyq-style'
          ? config.questionType
          : 'mcq';

      const res = await generateNewQuestions({
        subject: targetSubject,
        chapterId: config.chapterId || current?.chapterId || 'all',
        topic: config.topic || current?.topic || '',
        difficulty: targetDiff,
        questionType: targetType,
        count: 1,
        excludePrompts: sessionQuestions.map((q) => q.prompt),
      });
      if (res.questions.length > 0) {
        const nextList = [...sessionQuestions, ...res.questions];
        setSessionQuestions(nextList);
        setIdx(nextList.length - 1);
        onQuestionsUpdated?.();
      }
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate next question.');
    } finally {
      setGeneratingNext(false);
    }
  };

  useEffect(() => {
    if (!isPractice && remainingSeconds === 0) {
      finishQuiz();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSeconds, isPractice]);

  if (!current) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center space-y-4">
        <h2 className="font-display text-2xl font-bold">No matching questions found</h2>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          Try broadening your chapter, difficulty, or question-type filters, or generate new chapter questions with AI.
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Go Back
        </button>
      </div>
    );
  }

  const isCurrentObj =
    Array.isArray(current.options) && current.options.length >= 2 && typeof current.correctIndex === 'number';
  const currentAnswer = answers[current.id];
  const isRevealed = isPractice && checkedPractice.has(current.id);
  const isBookmarked = bookmarks.includes(current.id);
  const answeredCount = sessionQuestions.filter((q) => isQuestionAnswered(q, answers[q.id])).length;
  const totalMaxMarks = sessionQuestions.reduce((acc, q) => acc + (q.marks || 1), 0);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Bar */}
      <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono text-stone-500 dark:text-stone-400">
            {isPractice ? 'Practice Mode · Instant Check Available' : 'Timed Challenge Mode'} · {sessionQuestions.length} Questions · {totalMaxMarks} Max Marks
          </div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-50">{config.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 font-mono text-xs sm:text-sm font-semibold tabular-nums">
            <Clock className="h-4 w-4 text-emerald-600" />
            <span>{isPractice ? formatDuration(elapsedSeconds) : formatDuration(remainingSeconds)}</span>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="whitespace-nowrap rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            Exit
          </button>

          <button
            type="button"
            onClick={() => (isPractice ? finishQuiz() : setConfirmOpen(true))}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Send className="h-3.5 w-3.5" />
            Submit & View Results
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-stone-200 dark:border-stone-800">
            <div className="text-xs text-stone-500 dark:text-stone-400">
              <span className="font-mono font-bold text-stone-900 dark:text-stone-100">
                Q.{idx + 1} / {sessionQuestions.length}
              </span>
              <span className="mx-2">·</span>
              <span>{current.chapterName}</span>
              <span className="mx-2">·</span>
              <span>{QUESTION_TYPE_LABELS[current.type]}</span>
              <span className="mx-2">·</span>
              <span className="capitalize">{current.difficulty}</span>
              <span className="mx-2">·</span>
              <span className="font-mono">{current.marks || 1}M</span>
            </div>

            <button
              type="button"
              onClick={() => onToggleBookmark(current.id)}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                isBookmarked ? 'text-amber-600 dark:text-amber-400' : 'text-stone-500 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
              {isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
          </div>

          {current.passage && (
            <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-4 text-sm italic text-stone-700 dark:text-stone-300">
              “{current.passage}”
            </div>
          )}

          {current.matchPairs && current.matchPairs.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-4 text-xs">
              {current.matchPairs.map((pair, pIdx) => (
                <div key={pIdx} className="flex items-start justify-between gap-2 border-b border-stone-200/60 dark:border-stone-800 pb-1">
                  <span className="text-stone-700 dark:text-stone-300 font-medium">{pair.left}</span>
                  <span className="text-stone-500">{pair.right}</span>
                </div>
              ))}
            </div>
          )}

          <p className="text-base sm:text-lg font-medium leading-relaxed text-stone-900 dark:text-stone-50 whitespace-pre-line">
            {current.prompt}
          </p>

          {isCurrentObj ? (
            <div className="space-y-3">
              {(current.options ?? []).map((opt, optIdx) => {
                const isSelected = currentAnswer === optIdx;
                const isRight = current.correctIndex === optIdx;
                let cardCls =
                  'border-stone-200 dark:border-stone-700 hover:border-stone-400 dark:hover:border-stone-500 text-stone-800 dark:text-stone-200';

                if (isRevealed) {
                  if (isRight) {
                    cardCls = 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-stone-900 dark:text-stone-50';
                  } else if (isSelected && !isRight) {
                    cardCls = 'border-red-500 bg-red-50 dark:bg-red-950/30 text-stone-900 dark:text-stone-50';
                  }
                } else if (isSelected) {
                  cardCls = 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/25 text-stone-900 dark:text-stone-50';
                }

                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [current.id]: optIdx }))}
                    className={`w-full text-left rounded-xl border p-4 transition-colors flex items-start gap-3.5 ${cardCls}`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span className="text-sm sm:text-base leading-relaxed flex-1">{opt}</span>
                    {isRevealed && isRight && <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />}
                    {isRevealed && isSelected && !isRight && <XCircle className="h-5 w-5 text-red-500 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-stone-500 dark:text-stone-400">
                Write your CBSE-style answer ({current.marks || 2} Marks ·{' '}
                {current.marks === 2 ? '~40 words' : current.marks === 3 ? '~60 words' : current.marks === 4 ? 'Sub-parts' : '~120 words'}):
              </label>
              <textarea
                rows={current.marks >= 5 ? 7 : 5}
                value={typeof currentAnswer === 'string' ? currentAnswer : ''}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [current.id]: e.target.value }))}
                placeholder="Write structured NCERT bullet points here..."
                className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-4 text-sm text-stone-900 dark:text-stone-100 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          )}

          {isPractice && isQuestionAnswered(current, currentAnswer) && !isRevealed && (
            <button
              type="button"
              onClick={() => setCheckedPractice((prev) => new Set(prev).add(current.id))}
              className="rounded-lg border border-emerald-600/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
            >
              Check Answer & Explanation
            </button>
          )}

          {isRevealed && (
            <div className="rounded-xl border border-emerald-600/25 bg-emerald-500/5 p-4 space-y-2 text-sm">
              <div className="font-semibold text-emerald-800 dark:text-emerald-300 whitespace-pre-line">
                Correct Answer: {current.correctAnswer}
              </div>
              <p className="text-stone-700 dark:text-stone-300">{current.explanation}</p>
              {current.markingPoints && current.markingPoints.length > 0 && (
                <ul className="space-y-1 text-xs text-stone-600 dark:text-stone-400 pt-1">
                  {current.markingPoints.map((mp, i) => (
                    <li key={i}>• {mp}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setMarked((prev) => {
                    const next = new Set(prev);
                    if (next.has(current.id)) next.delete(current.id);
                    else next.add(current.id);
                    return next;
                  })
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  marked.has(current.id)
                    ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {marked.has(current.id) ? 'Marked' : 'Review'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setAnswers((prev) => {
                    const copy = { ...prev };
                    delete copy[current.id];
                    return copy;
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200"
              >
                <Eraser className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-semibold disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button
                type="button"
                disabled={idx === sessionQuestions.length - 1}
                onClick={() => setIdx((i) => Math.min(sessionQuestions.length - 1, i + 1))}
                className="inline-flex items-center gap-1 rounded-lg bg-stone-900 dark:bg-stone-100 px-4 py-2 text-xs font-semibold text-white dark:text-stone-900 disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
              {isPractice && (
                <button
                  type="button"
                  disabled={generatingNext}
                  onClick={handleGenerateNextQuestion}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {generatingNext ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                  Generate Another Question
                </button>
              )}
            </div>
          </div>
          {genError && (
            <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {genError}
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold">Question Palette</h2>
            <span className="font-mono text-xs text-stone-500">
              {answeredCount}/{sessionQuestions.length}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {sessionQuestions.map((q, qIdx) => {
              const isAns = isQuestionAnswered(q, answers[q.id]);
              const isRev = marked.has(q.id);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setIdx(qIdx)}
                  className={`h-9 rounded-lg font-mono text-xs font-semibold ${
                    isRev
                      ? 'bg-amber-500 text-white'
                      : isAns
                      ? 'bg-emerald-600 text-white'
                      : 'border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                  } ${qIdx === idx ? 'ring-2 ring-offset-2 ring-stone-900 dark:ring-stone-100 dark:ring-offset-[#25221e]' : ''}`}
                >
                  {qIdx + 1}
                </button>
              );
            })}
          </div>
          <div className="pt-3 border-t border-stone-200 dark:border-stone-800 text-[11px] text-stone-500 space-y-1">
            <div>Answers stay strictly locked until you submit the quiz.</div>
          </div>
        </aside>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-bold">Submit Quiz?</h3>
            <p className="text-sm text-stone-600 dark:text-stone-300">
              You have answered {answeredCount} of {sessionQuestions.length} questions ({sessionQuestions.length - answeredCount} unattempted). Submit to unlock answers, explanations, and chapter analytics.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-semibold"
              >
                Continue Quiz
              </button>
              <button
                type="button"
                onClick={finishQuiz}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Submit Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
