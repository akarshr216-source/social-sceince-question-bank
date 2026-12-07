import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BookmarkCheck, CheckCircle2, ChevronLeft, ChevronRight, Clock, Eraser, Flag, RotateCcw, Send } from 'lucide-react';
import { FormalTestAttempt, TestQuestion } from '../types';
import { clearTestDraft, formatDuration, loadTestDraft, saveTestDraft } from '../utils/storage';

interface FormalExamRunnerProps {
  paperId: string;
  paperType: 'subject-mini' | 'full-board';
  subject?: 'history' | 'geography' | 'political-science' | 'economics';
  level: 'easy' | 'medium' | 'hard';
  title: string;
  subtitle: string;
  durationMinutes: number;
  maxMarks: number;
  questions: TestQuestion[];
  sections: { id: string; title: string; questionRange: string; totalMarks: number }[];
  forceFresh?: boolean;
  onComplete: (attempt: FormalTestAttempt) => void;
  onExit: () => void;
}

export const FormalExamRunner: React.FC<FormalExamRunnerProps> = ({
  paperId,
  paperType,
  subject,
  level,
  title,
  subtitle,
  durationMinutes,
  maxMarks,
  questions,
  sections,
  forceFresh = false,
  onComplete,
  onExit,
}) => {
  const initialDraft = useMemo(() => (forceFresh ? null : loadTestDraft(paperId)), [paperId, forceFresh]);

  const [currentIdx, setCurrentIdx] = useState<number>(() => initialDraft?.currentIndex ?? 0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    () => initialDraft?.remainingSeconds ?? durationMinutes * 60
  );
  const [answers, setAnswers] = useState<
    Record<string, { selectedIndex?: number; textResponse?: string; choiceUsed?: 'A' | 'B' }>
  >(() => initialDraft?.answers ?? {});
  const [markedIds, setMarkedIds] = useState<Set<string>>(() => new Set(initialDraft?.markedForReview ?? []));
  const [visitedIds, setVisitedIds] = useState<Set<string>>(
    () => new Set(initialDraft?.visitedIds ?? [questions[0]?.id].filter(Boolean))
  );
  const [confirmOpen, setConfirmOpen] = useState(false);

  const currentQ = questions[currentIdx];

  // Mark visited & auto-save draft
  useEffect(() => {
    if (!currentQ) return;
    setVisitedIds((prev) => {
      if (prev.has(currentQ.id)) return prev;
      const next = new Set(prev);
      next.add(currentQ.id);
      return next;
    });
  }, [currentQ]);

  useEffect(() => {
    saveTestDraft({
      paperId,
      remainingSeconds,
      answers,
      markedForReview: Array.from(markedIds),
      visitedIds: Array.from(visitedIds),
      currentIndex: currentIdx,
      savedAt: Date.now(),
    });
  }, [paperId, remainingSeconds, answers, markedIds, visitedIds, currentIdx]);

  // Countdown timer
  useEffect(() => {
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const submitExam = () => {
    clearTestDraft(paperId);
    let objectiveMarks = 0;
    for (const q of questions) {
      if (typeof q.correctIndex === 'number') {
        const ans = answers[q.id];
        if (ans && ans.selectedIndex === q.correctIndex) {
          objectiveMarks += q.marks;
        }
      }
    }
    const elapsed = Math.max(1, durationMinutes * 60 - remainingSeconds);
    const attempt: FormalTestAttempt = {
      attemptId: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      paperId,
      paperType,
      subject,
      level,
      title,
      timestamp: Date.now(),
      durationTakenSeconds: elapsed,
      objectiveMarks,
      subjectiveSelfMarks: 0,
      totalMarks: objectiveMarks,
      maxMarks,
      percentage: Math.round((objectiveMarks / maxMarks) * 100),
      answers,
      checkedMarkingPoints: {},
    };
    onComplete(attempt);
  };

  // Auto-submit on timeout
  useEffect(() => {
    if (remainingSeconds === 0) {
      submitExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSeconds]);

  const isAnswered = (q: TestQuestion) => {
    const a = answers[q.id];
    if (!a) return false;
    if (typeof q.correctIndex === 'number') return typeof a.selectedIndex === 'number';
    return Boolean(a.textResponse && a.textResponse.trim().length > 0);
  };

  const answeredCount = questions.filter(isAnswered).length;
  const markedCount = markedIds.size;
  const unansweredCount = questions.length - answeredCount;

  const toggleMark = (qId: string) => {
    setMarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  const clearResponse = (qId: string) => {
    setAnswers((prev) => {
      const copy = { ...prev };
      delete copy[qId];
      return copy;
    });
  };

  if (!currentQ) return null;

  const currentAns = answers[currentQ.id] ?? {};
  const isMarked = markedIds.has(currentQ.id);
  const currentSection = sections.find((s) => s.id === currentQ.section);
  const lowTime = remainingSeconds <= 300;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Exam Status Bar */}
      <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-mono text-stone-500 dark:text-stone-400">
            {paperType === 'full-board' ? 'Full CBSE Board Mock Examination' : '30-Minute Timed Practice Test'} · {maxMarks} Marks · {questions.length} Questions
          </div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-50">{title}</h1>
          <p className="text-xs text-stone-500 dark:text-stone-400">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 font-mono text-sm font-semibold tabular-nums ${
              lowTime
                ? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] text-stone-900 dark:text-stone-100'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{formatDuration(remainingSeconds)}</span>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="whitespace-nowrap rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            Save & Exit
          </button>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            <Send className="h-3.5 w-3.5" />
            Submit Test
          </button>
        </div>
      </div>

      {/* Main Split: Question Stage (8 cols) + Question Palette (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Question Canvas */}
        <div className="lg:col-span-8 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 sm:p-8 space-y-6">
          {/* Question Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-stone-200 dark:border-stone-800">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
              <span className="font-mono font-bold text-stone-900 dark:text-stone-100">
                Question {currentQ.questionNumber} of {questions.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentSection?.title ?? `Section ${currentQ.section}`}</span>
              <span aria-hidden="true">·</span>
              <span>{currentQ.categoryLabel}</span>
            </div>
            <div className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {currentQ.marks} {currentQ.marks === 1 ? 'Mark' : 'Marks'} · {currentQ.chapterName}
            </div>
          </div>

          {/* Internal Choice Selector (if applicable) */}
          {currentQ.internalChoice && (
            <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-lg bg-stone-100 dark:bg-[#1c1a17] w-fit">
              <button
                type="button"
                onClick={() =>
                  setAnswers((prev) => ({
                    ...prev,
                    [currentQ.id]: { ...prev[currentQ.id], choiceUsed: 'A' },
                  }))
                }
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  (currentAns.choiceUsed ?? 'A') === 'A'
                    ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Option A (Primary Question)
              </button>
              <button
                type="button"
                onClick={() =>
                  setAnswers((prev) => ({
                    ...prev,
                    [currentQ.id]: { ...prev[currentQ.id], choiceUsed: 'B' },
                  }))
                }
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  currentAns.choiceUsed === 'B'
                    ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Option B (Internal Choice OR)
              </button>
            </div>
          )}

          {/* Source / Case Passage */}
          {currentQ.passage && (
            <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-4 sm:p-5 space-y-1.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Source / Case Extract
              </div>
              <p className="text-sm sm:text-base leading-relaxed text-stone-800 dark:text-stone-200 italic">
                “{currentQ.passage}”
              </p>
            </div>
          )}

          {/* Question Prompt */}
          <div className="space-y-3">
            <p className="text-base sm:text-lg font-medium leading-relaxed text-stone-900 dark:text-stone-50 whitespace-pre-line">
              {currentAns.choiceUsed === 'B' && currentQ.internalChoice
                ? currentQ.internalChoice.prompt
                : currentQ.prompt}
            </p>
          </div>

          {/* Objective Options OR Descriptive Answer Box */}
          {Array.isArray(currentQ.options) && currentQ.options.length > 0 ? (
            <div className="space-y-3">
              {currentQ.options.map((opt, idx) => {
                const selected = currentAns.selectedIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [currentQ.id]: { ...prev[currentQ.id], selectedIndex: idx },
                      }))
                    }
                    className={`w-full text-left rounded-xl border p-4 transition-colors flex items-start gap-3.5 ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/30 dark:border-emerald-500 text-stone-900 dark:text-stone-50'
                        : 'border-stone-200 dark:border-stone-700 hover:border-stone-400 dark:hover:border-stone-500 text-stone-800 dark:text-stone-200'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                        selected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="text-sm sm:text-base leading-relaxed">{opt}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                <span>
                  {currentQ.kind === 'map'
                    ? 'Write the exact location names for each marker / prompt (e.g., (A) Nagpur, (B) Ahmedabad):'
                    : `Write your structured response (${
                        currentQ.marks === 2
                          ? '~40 words'
                          : currentQ.marks === 3
                          ? '~60 words'
                          : currentQ.marks === 4
                          ? 'sub-parts (i), (ii), (iii)'
                          : '~120 words / 5 bullet points'
                      }):`}
                </span>
                <span className="font-mono tabular-nums">
                  {(currentAns.textResponse ?? '').trim().split(/\s+/).filter(Boolean).length} words
                </span>
              </div>
              <textarea
                rows={currentQ.marks >= 4 ? 7 : 5}
                value={currentAns.textResponse ?? ''}
                onChange={(e) =>
                  setAnswers((prev) => ({
                    ...prev,
                    [currentQ.id]: { ...prev[currentQ.id], textResponse: e.target.value },
                  }))
                }
                placeholder="Draft your board-exam response here. After submitting, compare your answer against the official stepwise marking scheme..."
                className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-4 text-sm sm:text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          )}

          {/* Action Footer */}
          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleMark(currentQ.id)}
                className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  isMarked
                    ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {isMarked ? 'Marked for Review' : 'Mark for Review'}
              </button>

              <button
                type="button"
                onClick={() => clearResponse(currentQ.id)}
                className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                <Eraser className="h-3.5 w-3.5" />
                Clear Response
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="whitespace-nowrap inline-flex items-center gap-1 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 disabled:pointer-events-none"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <button
                type="button"
                disabled={currentIdx === questions.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="whitespace-nowrap inline-flex items-center gap-1 rounded-lg bg-stone-900 dark:bg-stone-100 px-4 py-2 text-xs font-semibold text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 disabled:opacity-40 disabled:pointer-events-none"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Question Palette Sidebar */}
        <aside className="lg:col-span-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-stone-900 dark:text-stone-100">Question Palette</h2>
            <span className="font-mono text-xs text-stone-500 dark:text-stone-400">
              {answeredCount}/{questions.length} Saved
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs text-stone-600 dark:text-stone-300">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-xs bg-emerald-600 inline-block" /> Answered ({answeredCount})
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-xs bg-amber-500 inline-block" /> Review ({markedCount})
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-xs border border-stone-400 dark:border-stone-600 inline-block" /> Unanswered ({unansweredCount})
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-xs ring-2 ring-stone-900 dark:ring-stone-100 inline-block" /> Current
            </div>
          </div>

          <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
            {sections.map((sec) => {
              const secQs = questions.filter((q) => q.section === sec.id);
              return (
                <div key={sec.id} className="space-y-2">
                  <div className="text-xs font-semibold text-stone-600 dark:text-stone-400 flex items-center justify-between">
                    <span>Section {sec.id}</span>
                    <span className="font-mono">{sec.questionRange}</span>
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2">
                    {secQs.map((q) => {
                      const idx = questions.findIndex((item) => item.id === q.id);
                      const ans = isAnswered(q);
                      const rev = markedIds.has(q.id);
                      const active = idx === currentIdx;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setCurrentIdx(idx)}
                          className={`h-9 rounded-lg font-mono text-xs font-semibold transition-colors ${
                            rev
                              ? 'bg-amber-500 text-white'
                              : ans
                              ? 'bg-emerald-600 text-white'
                              : visitedIds.has(q.id)
                              ? 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-stone-700'
                              : 'bg-white dark:bg-[#1c1a17] text-stone-500 dark:text-stone-400 border border-stone-200 dark:border-stone-800'
                          } ${active ? 'ring-2 ring-offset-2 ring-stone-900 dark:ring-stone-100 dark:ring-offset-[#25221e]' : ''}`}
                        >
                          {q.questionNumber}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-stone-200 dark:border-stone-800 text-xs text-stone-500 dark:text-stone-400 flex items-center gap-2">
            <BookmarkCheck className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Responses auto-save locally. Answers stay locked until submission.</span>
          </div>
        </aside>
      </div>

      {/* Submit Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-5 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-stone-900 dark:text-stone-50">
                  Confirm Test Submission
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
                  Once submitted, objective questions are auto-scored and the official marking scheme unlocks for all descriptive questions.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl bg-stone-50 dark:bg-[#1c1a17] p-3 text-center text-xs">
              <div>
                <div className="font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400">{answeredCount}</div>
                <div className="text-stone-500">Answered</div>
              </div>
              <div>
                <div className="font-mono text-lg font-bold text-amber-600 dark:text-amber-400">{markedCount}</div>
                <div className="text-stone-500">For Review</div>
              </div>
              <div>
                <div className="font-mono text-lg font-bold text-stone-700 dark:text-stone-300">{unansweredCount}</div>
                <div className="text-stone-500">Unanswered</div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Resume Test
              </button>
              <button
                type="button"
                onClick={submitExam}
                className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Submit & View Key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
