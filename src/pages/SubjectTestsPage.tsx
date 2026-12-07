import React from 'react';
import { BookOpen, Clock, FileCheck2, Play, Printer, Sparkles } from 'lucide-react';
import { SUBJECT_METAS, SUBJECT_ORDER } from '../data/syllabus';
import { getSubjectMiniPaper } from '../mock-tests/subjectMiniPapers';
import { DifficultyLevel, FormalTestAttempt, SubjectId } from '../types';

interface SubjectTestsPageProps {
  selectedSubject: SubjectId;
  formalAttempts: FormalTestAttempt[];
  onSelectSubject: (s: SubjectId) => void;
  onStartTest: (subject: SubjectId, level: DifficultyLevel, forceFresh?: boolean) => void;
  onViewAttempt: (attempt: FormalTestAttempt) => void;
  onOpenSolutions: (subject: SubjectId, level: DifficultyLevel, mode: 'answer-key' | 'marking-scheme' | 'paper') => void;
  onOpenAiGenerator?: () => void;
}

const LEVELS: { id: DifficultyLevel; title: string; subtitle: string; focus: string }[] = [
  {
    id: 'easy',
    title: 'Easy · Foundation Level',
    subtitle: 'Direct NCERT facts, key terms, simple map items & straightforward short answers',
    focus: 'Ideal for rapid chapter recall and building 100% syllabus accuracy',
  },
  {
    id: 'medium',
    title: 'Medium · CBSE Board Level',
    subtitle: 'Standard board questions, Assertion–Reason, case/source interpretation & reasoning',
    focus: 'Mirrors standard CBSE board difficulty and conceptual explanation depth',
  },
  {
    id: 'hard',
    title: 'Hard · HOTS & Analytical Level',
    subtitle: 'Higher-Order Thinking, multi-concept synthesis, data & analytical competency questions',
    focus: 'Designed for 95%+ distinction mastery strictly within Class 10 syllabus',
  },
];

export const SubjectTestsPage: React.FC<SubjectTestsPageProps> = ({
  selectedSubject,
  formalAttempts,
  onSelectSubject,
  onStartTest,
  onViewAttempt,
  onOpenSolutions,
  onOpenAiGenerator,
}) => {
  const meta = SUBJECT_METAS[selectedSubject];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
            12 Independent Timed Tests · 4 Subjects × 3 Difficulty Levels
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
            Subject-Wise 30-Minute Practice Tests
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 max-w-2xl">
            Every test contains 15 fresh questions carrying 30 marks (8 MCQs · 3 Short Answer · 2 Application · 2 Competency) with a 30-minute countdown timer, question palette, auto-save, and separate answer key. This is a custom practice-test format (see Full Mock Test for the official 80-mark CBSE pattern).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17]">
            {SUBJECT_ORDER.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSelectSubject(s)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  selectedSubject === s
                    ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                {SUBJECT_METAS[s].name}
              </button>
            ))}
          </div>
          {onOpenAiGenerator && (
            <button
              type="button"
              onClick={onOpenAiGenerator}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Generate New Paper
            </button>
          )}
        </div>
      </div>

      {/* Selected Subject Cards (Easy / Medium / Hard) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {LEVELS.map((lvl) => {
          const paper = getSubjectMiniPaper(selectedSubject, lvl.id);
          const attempts = formalAttempts.filter(
            (a) => a.paperType === 'subject-mini' && a.subject === selectedSubject && a.level === lvl.id
          );
          const latest = attempts[attempts.length - 1];

          return (
            <div
              key={lvl.id}
              className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col justify-between space-y-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className={meta.accentText}>{meta.name}</span>
                  <span className="text-stone-500">{paper.paperCode}</span>
                </div>
                <h2 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">{lvl.title}</h2>
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">{lvl.subtitle}</p>
                <div className="text-xs text-stone-500 dark:text-stone-400">{lvl.focus}</div>

                <div className="grid grid-cols-3 gap-2 pt-2 text-center rounded-xl bg-stone-50 dark:bg-[#1c1a17] p-3">
                  <div>
                    <div className="font-mono text-base font-bold">15</div>
                    <div className="text-[11px] text-stone-500">Questions</div>
                  </div>
                  <div>
                    <div className="font-mono text-base font-bold">30</div>
                    <div className="text-[11px] text-stone-500">Max Marks</div>
                  </div>
                  <div>
                    <div className="font-mono text-base font-bold">30m</div>
                    <div className="text-[11px] text-stone-500">Duration</div>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-stone-200 dark:border-stone-800">
                {latest && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-500">
                      Last score: <strong className="font-mono text-emerald-700 dark:text-emerald-400">{latest.totalMarks}/30 ({latest.percentage}%)</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onViewAttempt(latest)}
                      className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      Inspect Attempt
                    </button>
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onStartTest(selectedSubject, lvl.id, true)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Start 30-Min Test
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenSolutions(selectedSubject, lvl.id, 'answer-key')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Answer Key
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSolutions(selectedSubject, lvl.id, 'paper')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print Paper
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick 12-Category Matrix Overview */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-emerald-600" />
          <h2 className="font-display text-lg font-bold">All 12 Subject Test Categories Matrix</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <th className="py-2.5 pr-4">Subject</th>
                <th className="py-2.5 px-4">Easy (30M)</th>
                <th className="py-2.5 px-4">Medium (30M)</th>
                <th className="py-2.5 px-4">Hard (30M)</th>
              </tr>
            </thead>
            <tbody>
              {SUBJECT_ORDER.map((subj) => (
                <tr key={subj} className="border-b border-stone-100 dark:border-stone-800/60">
                  <td className="py-3 pr-4 font-semibold">{SUBJECT_METAS[subj].name}</td>
                  {(['easy', 'medium', 'hard'] as const).map((lvl) => {
                    const past = formalAttempts.filter(
                      (a) => a.paperType === 'subject-mini' && a.subject === subj && a.level === lvl
                    );
                    const best = past.length > 0 ? Math.max(...past.map((p) => p.totalMarks)) : null;
                    return (
                      <td key={lvl} className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onStartTest(subj, lvl, true)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 px-3 py-1.5 text-xs font-medium hover:border-emerald-600 hover:text-emerald-700 dark:hover:text-emerald-400"
                        >
                          <Clock className="h-3 w-3" />
                          {best !== null ? `Best: ${best}/30` : 'Attempt'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
