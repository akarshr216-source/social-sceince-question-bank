import React from 'react';
import { ArrowLeft, CheckCircle2, FileText, Printer, RotateCcw, XCircle } from 'lucide-react';
import { FormalTestAttempt, TestQuestion } from '../types';
import { formatDuration } from '../utils/storage';

interface FormalExamResultsProps {
  title: string;
  attempt: FormalTestAttempt;
  questions: TestQuestion[];
  onToggleMarkingPoint: (pointId: string, marksValue: number) => void;
  onRetake: () => void;
  onOpenSolutions: (mode: 'answer-key' | 'marking-scheme' | 'paper') => void;
  onBack: () => void;
}

export const FormalExamResults: React.FC<FormalExamResultsProps> = ({
  title,
  attempt,
  questions,
  onToggleMarkingPoint,
  onRetake,
  onOpenSolutions,
  onBack,
}) => {
  const subjectiveQuestions = questions.filter((q) => typeof q.correctIndex !== 'number');
  const objectiveQuestions = questions.filter((q) => typeof q.correctIndex === 'number');
  const objectiveMax = objectiveQuestions.reduce((acc, q) => acc + q.marks, 0);
  const subjectiveMax = subjectiveQuestions.reduce((acc, q) => acc + q.marks, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Exams
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenSolutions('marking-scheme')}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <FileText className="h-3.5 w-3.5" />
            Full Marking Scheme
          </button>
          <button
            type="button"
            onClick={() => onOpenSolutions('paper')}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Download Paper
          </button>
          <button
            type="button"
            onClick={onRetake}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retake Test
          </button>
        </div>
      </div>

      {/* Score Summary */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
            Test Submitted · Official Answer Key & Stepwise Rubric Unlocked
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50">{title}</h1>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1c1a17] p-4">
            <div className="text-xs text-stone-500 dark:text-stone-400">Total Score</div>
            <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50 tabular-nums">
              {attempt.totalMarks} / {attempt.maxMarks}
            </div>
            <div className="mt-0.5 text-xs font-mono text-emerald-700 dark:text-emerald-400">{attempt.percentage}%</div>
          </div>

          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1c1a17] p-4">
            <div className="text-xs text-stone-500 dark:text-stone-400">Objective Auto-Score</div>
            <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50 tabular-nums">
              {attempt.objectiveMarks} / {objectiveMax}
            </div>
            <div className="mt-0.5 text-xs text-stone-500">MCQs & Assertion–Reason</div>
          </div>

          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1c1a17] p-4">
            <div className="text-xs text-stone-500 dark:text-stone-400">Subjective Self-Score</div>
            <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50 tabular-nums">
              {attempt.subjectiveSelfMarks} / {subjectiveMax}
            </div>
            <div className="mt-0.5 text-xs text-stone-500">Tick value points below</div>
          </div>

          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1c1a17] p-4">
            <div className="text-xs text-stone-500 dark:text-stone-400">Time Taken</div>
            <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50 tabular-nums">
              {formatDuration(attempt.durationTakenSeconds)}
            </div>
            <div className="mt-0.5 text-xs text-stone-500">Completed</div>
          </div>
        </div>
      </div>

      {/* Question-by-Question Answer Key & Self-Evaluation Rubric */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
          Detailed Answer Key, Model Solutions & Stepwise Marking Points
        </h2>

        {questions.map((q) => {
          const ans = attempt.answers[q.id];
          const isObj = typeof q.correctIndex === 'number';
          const isCorrect = isObj && ans?.selectedIndex === q.correctIndex;
          const activeSolution = ans?.choiceUsed === 'B' && q.internalChoice ? q.internalChoice.solution : q.solution;
          const activePrompt = ans?.choiceUsed === 'B' && q.internalChoice ? q.internalChoice.prompt : q.prompt;

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="font-bold text-stone-900 dark:text-stone-100">Q.{q.questionNumber}</span>
                  <span className="text-stone-400">·</span>
                  <span className="text-stone-500 dark:text-stone-400">{q.categoryLabel}</span>
                  <span className="text-stone-400">·</span>
                  <span className="text-emerald-700 dark:text-emerald-400">{q.marks}M</span>
                </div>

                {isObj ? (
                  isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" /> Correct (+{q.marks}M)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400">
                      <XCircle className="h-4 w-4" /> {typeof ans?.selectedIndex === 'number' ? 'Incorrect' : 'Unattempted'} (0M)
                    </span>
                  )
                ) : (
                  <span className="text-xs font-mono text-stone-500 dark:text-stone-400">
                    Self-evaluate using CBSE Value Points below
                  </span>
                )}
              </div>

              {q.passage && (
                <p className="text-xs italic text-stone-500 dark:text-stone-400 bg-stone-50 dark:bg-[#1c1a17] rounded-lg p-3">
                  “{q.passage}”
                </p>
              )}

              <p className="text-sm sm:text-base font-medium text-stone-900 dark:text-stone-100 whitespace-pre-line">
                {activePrompt}
              </p>

              {/* Objective Answer Comparison */}
              {isObj && q.options && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
                  <div className="rounded-lg border border-stone-200 dark:border-stone-700 p-3">
                    <div className="text-stone-500 dark:text-stone-400 text-xs">Your Answer</div>
                    <div className="font-medium text-stone-900 dark:text-stone-100 mt-0.5">
                      {typeof ans?.selectedIndex === 'number'
                        ? `${String.fromCharCode(65 + ans.selectedIndex)}. ${q.options[ans.selectedIndex]}`
                        : 'Not Attempted'}
                    </div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
                    <div className="text-emerald-700 dark:text-emerald-400 text-xs">Correct Answer</div>
                    <div className="font-medium text-stone-900 dark:text-stone-100 mt-0.5">
                      {String.fromCharCode(65 + (q.correctIndex ?? 0))}. {q.options[q.correctIndex ?? 0]}
                    </div>
                  </div>
                </div>
              )}

              {/* Subjective Student Response vs Model Points */}
              {!isObj && (
                <div className="space-y-3">
                  <div className="rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-3.5">
                    <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">Your Written Response</div>
                    <p className="mt-1 text-sm text-stone-800 dark:text-stone-200 whitespace-pre-line">
                      {ans?.textResponse?.trim() ? ans.textResponse : 'No written response submitted.'}
                    </p>
                  </div>

                  <div className="rounded-lg border border-emerald-600/25 bg-emerald-500/5 p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        Official Value Points — Check points you covered accurately to update your score:
                      </span>
                      <span className="text-xs font-mono text-stone-500">{activeSolution.ncertChapter}</span>
                    </div>

                    <div className="space-y-2">
                      {activeSolution.markingScheme.map((mp) => {
                        const checked = Boolean(attempt.checkedMarkingPoints[mp.id]);
                        return (
                          <label
                            key={mp.id}
                            className="flex items-start justify-between gap-3 rounded-lg border border-stone-200/80 dark:border-stone-700/80 bg-white dark:bg-[#25221e] p-2.5 cursor-pointer hover:border-emerald-500/50"
                          >
                            <div className="flex items-start gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => onToggleMarkingPoint(mp.id, mp.marks)}
                                className="mt-1 h-4 w-4 accent-emerald-600 rounded"
                              />
                              <span className="text-xs sm:text-sm text-stone-800 dark:text-stone-200">{mp.step}</span>
                            </div>
                            <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                              +{mp.marks}M
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Explanation & NCERT Chapter Reference */}
              <div className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 pt-1">
                <strong className="text-stone-900 dark:text-stone-100">Explanation ({activeSolution.ncertChapter}):</strong>{' '}
                {activeSolution.explanation}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
