import React from 'react';
import { Award, Clock, FileText, Play, Printer, Sparkles } from 'lucide-react';
import { getAllBoardPapers } from '../mock-tests/fullBoardPapers';
import { FormalTestAttempt, FullBoardPaper } from '../types';

interface FullMockPageProps {
  formalAttempts: FormalTestAttempt[];
  onStartBoardPaper: (paper: FullBoardPaper, forceFresh?: boolean) => void;
  onViewAttempt: (attempt: FormalTestAttempt) => void;
  onOpenSolutions: (paper: FullBoardPaper, mode: 'answer-key' | 'marking-scheme' | 'paper') => void;
  onOpenAiGenerator?: () => void;
}

export const FullMockPage: React.FC<FullMockPageProps> = ({
  formalAttempts,
  onStartBoardPaper,
  onViewAttempt,
  onOpenSolutions,
  onOpenAiGenerator,
}) => {
  const papers = getAllBoardPapers();

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-2">
          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
            Official CBSE 2026–27 Sample Paper Blueprint · Code 087 · 80 Marks · 3 Hours
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
            Full Syllabus CBSE Mock Examination
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 max-w-3xl">
            Built strictly to the official 38-question, 4-section CBSE Class 10 Social Science board paper structure: Section A History (20M), Section B Geography (20M), Section C Political Science (20M), and Section D Economics (20M), including internal choices and 5 marks of compulsory map work.
          </p>
        </div>
        {onOpenAiGenerator && (
          <button
            type="button"
            onClick={onOpenAiGenerator}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            Generate Full Syllabus Mock Paper
          </button>
        )}
      </div>

      {/* Official Blueprint Breakdown */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { sec: 'Section A · History', range: 'Q1–Q9 · 20 Marks', detail: '4 MCQs + VSA (2M) + SA (3M) + LA (5M) + Case (4M) + Map (2M)' },
          { sec: 'Section B · Geography', range: 'Q10–Q19 · 20 Marks', detail: '6 MCQs + VSA (2M) + LA (5M) + Case (4M) + Map (3M)' },
          { sec: 'Section C · Pol. Science', range: 'Q20–Q28 · 20 Marks', detail: '4 MCQs + 2 VSA (4M) + SA (3M) + LA (5M) + Case (4M)' },
          { sec: 'Section D · Economics', range: 'Q29–Q38 · 20 Marks', detail: '6 MCQs + 3 SA (9M) + LA (5M)' },
        ].map((item) => (
          <div key={item.sec} className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-4 space-y-1">
            <div className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">{item.range}</div>
            <div className="font-display text-base font-bold text-stone-900 dark:text-stone-100">{item.sec}</div>
            <p className="text-xs text-stone-500 dark:text-stone-400">{item.detail}</p>
          </div>
        ))}
      </div>

      {/* Paper Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {papers.map((paper) => {
          const attempts = formalAttempts.filter((a) => a.paperId === paper.id);
          const latest = attempts[attempts.length - 1];
          return (
            <div
              key={paper.id}
              className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 sm:p-7 flex flex-col justify-between space-y-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-stone-500">
                  <span>{paper.paperCode}</span>
                  <span className="capitalize">{paper.level} difficulty</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-50">{paper.setName}</h2>
                <p className="text-sm text-stone-600 dark:text-stone-300">{paper.subtitle}</p>

                <div className="grid grid-cols-3 gap-3 rounded-xl bg-stone-50 dark:bg-[#1c1a17] p-3.5 text-center">
                  <div>
                    <div className="font-mono text-lg font-bold">38</div>
                    <div className="text-xs text-stone-500">Compulsory Qs</div>
                  </div>
                  <div>
                    <div className="font-mono text-lg font-bold">80</div>
                    <div className="text-xs text-stone-500">Max Marks</div>
                  </div>
                  <div>
                    <div className="font-mono text-lg font-bold">3h 00m</div>
                    <div className="text-xs text-stone-500">Board Timer</div>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-stone-200 dark:border-stone-800">
                {latest && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-stone-600 dark:text-stone-300">
                      <Award className="h-4 w-4 text-emerald-600" />
                      Last Score: <strong className="font-mono">{latest.totalMarks}/80 ({latest.percentage}%)</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onViewAttempt(latest)}
                      className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      Review Solutions
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onStartBoardPaper(paper, true)}
                    className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
                  >
                    <Play className="h-4 w-4" />
                    Start 3-Hour Mock Exam
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSolutions(paper, 'marking-scheme')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Marking Scheme
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSolutions(paper, 'paper')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print Paper
                  </button>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-stone-500">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Answers stay hidden during the exam and auto-save on every response.</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
