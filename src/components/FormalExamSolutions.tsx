import React, { useEffect, useState } from 'react';
import { ArrowLeft, Download, Play, Printer } from 'lucide-react';
import { TestQuestion } from '../types';

interface FormalExamSolutionsProps {
  paperCode: string;
  title: string;
  subtitle: string;
  durationMinutes: number;
  maxMarks: number;
  patternNote?: string;
  generalInstructions: string[];
  sections: { id: string; title: string; questionRange: string; totalMarks: number }[];
  questions: TestQuestion[];
  initialMode?: 'paper' | 'answer-key' | 'marking-scheme';
  autoPrintOnMount?: boolean;
  onStartExam: () => void;
  onBack: () => void;
}

export const FormalExamSolutions: React.FC<FormalExamSolutionsProps> = ({
  paperCode,
  title,
  subtitle,
  durationMinutes,
  maxMarks,
  patternNote,
  generalInstructions,
  sections,
  questions,
  initialMode = 'answer-key',
  autoPrintOnMount = false,
  onStartExam,
  onBack,
}) => {
  const [viewMode, setViewMode] = useState<'paper' | 'answer-key' | 'marking-scheme' | 'all'>(initialMode);

  useEffect(() => {
    setViewMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (autoPrintOnMount) {
      const t = window.setTimeout(() => window.print(), 300);
      return () => window.clearTimeout(t);
    }
  }, [autoPrintOnMount]);

  const handleDownloadHtml = () => {
    const el = document.getElementById('printable-exam-sheet');
    if (!el) return;
    const htmlDoc = `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:system-ui,-apple-system,sans-serif;max-width:900px;margin:2rem auto;padding:0 1.5rem;line-height:1.55;color:#111}h1,h2,h3{margin-top:1.25rem}table{width:100%;border-collapse:collapse;margin-top:1rem}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:13px}.section-bar{background:#f1f5f9;padding:8px 12px;border-top:2px solid #111;border-bottom:1px solid #111;margin-top:1.5rem;font-weight:700}</style></head><body>${el.innerHTML}</body></html>`;
    const blob = new Blob([htmlDoc], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${paperCode.replace(/[^a-zA-Z0-9_-]/g, '_')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const showPaper = viewMode === 'paper' || viewMode === 'all';
  const showKey = viewMode === 'answer-key' || viewMode === 'all';
  const showScheme = viewMode === 'marking-scheme' || viewMode === 'all';

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Toolbar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-stone-100 dark:bg-[#1c1a17]">
            {(['paper', 'answer-key', 'marking-scheme', 'all'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  viewMode === m
                    ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                {m === 'paper' ? 'Question Paper' : m === 'answer-key' ? 'Answer Key' : m === 'marking-scheme' ? 'Marking Scheme' : 'Complete Pack'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>

          <button
            type="button"
            onClick={handleDownloadHtml}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <Download className="h-3.5 w-3.5" />
            Download HTML
          </button>

          <button
            type="button"
            onClick={onStartExam}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Play className="h-3.5 w-3.5" />
            Attempt Live
          </button>
        </div>
      </div>

      {/* Printable Document */}
      <div
        id="printable-exam-sheet"
        className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 sm:p-10 space-y-8"
      >
        <header className="text-center border-b-2 border-stone-900 dark:border-stone-200 pb-4 space-y-1.5">
          <div className="text-xs font-mono uppercase tracking-widest text-stone-600 dark:text-stone-400">
            CBSE Class X Social Science (Code 087) · Paper Code: {paperCode}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50">{title}</h1>
          <div className="text-sm font-medium text-stone-700 dark:text-stone-300">{subtitle}</div>
          <div className="flex items-center justify-between pt-2 text-xs font-mono font-bold text-stone-900 dark:text-stone-100">
            <span>Time Allowed: {durationMinutes} Minutes</span>
            <span>Total Questions: {questions.length}</span>
            <span>Maximum Marks: {maxMarks}</span>
          </div>
        </header>

        {showPaper && (
          <section className="space-y-6">
            <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-4 space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-stone-900 dark:text-stone-100">
                General Instructions:
              </h2>
              {patternNote && <p className="text-xs text-stone-600 dark:text-stone-300">{patternNote}</p>}
              <ol className="list-decimal pl-5 space-y-1 text-xs sm:text-sm text-stone-700 dark:text-stone-300">
                {generalInstructions.map((inst, i) => (
                  <li key={i}>{inst}</li>
                ))}
              </ol>
            </div>

            {sections.map((sec) => {
              const secQs = questions.filter((q) => q.section === sec.id);
              return (
                <div key={sec.id} className="space-y-4">
                  <div className="section-bar border-y border-stone-900 dark:border-stone-300 py-2 px-3 bg-stone-100 dark:bg-[#1c1a17] flex items-center justify-between">
                    <h2 className="font-display text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                      {sec.title}
                    </h2>
                    <span className="font-mono text-xs font-bold text-stone-700 dark:text-stone-300">
                      {sec.questionRange} · {sec.totalMarks} Marks
                    </span>
                  </div>

                  <div className="space-y-5">
                    {secQs.map((q) => (
                      <div key={q.id} className="print-avoid-break space-y-2 text-sm text-stone-800 dark:text-stone-200">
                        {q.passage && (
                          <p className="text-xs italic bg-stone-50 dark:bg-[#1c1a17] p-3 rounded-lg border border-stone-200 dark:border-stone-700">
                            “{q.passage}”
                          </p>
                        )}
                        <div className="flex items-start justify-between gap-4">
                          <div className="font-medium whitespace-pre-line">
                            <span className="font-mono font-bold mr-2">Q.{q.questionNumber}</span>
                            {q.prompt}
                          </div>
                          <span className="font-mono text-xs font-bold shrink-0">[{q.marks}M]</span>
                        </div>
                        {q.options && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-8 text-xs sm:text-sm text-stone-700 dark:text-stone-300">
                            {q.options.map((opt, idx) => (
                              <div key={idx}>
                                ({String.fromCharCode(65 + idx)}) {opt}
                              </div>
                            ))}
                          </div>
                        )}
                        {q.internalChoice && (
                          <div className="pl-8 pt-1 space-y-1 text-stone-700 dark:text-stone-300">
                            <div className="text-xs font-bold uppercase tracking-wider text-stone-500">OR</div>
                            <p>{q.internalChoice.prompt}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {showKey && (
          <section className={`space-y-5 ${showPaper ? 'print-page-break pt-4' : ''}`}>
            <div className="border-b-2 border-stone-900 dark:border-stone-300 pb-2 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                Separate Answer Key & Detailed Solutions
              </h2>
              <span className="font-mono text-xs text-stone-500">{questions.length} Questions</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2 text-xs font-mono">
              {questions
                .filter((q) => typeof q.correctIndex === 'number')
                .map((q) => (
                  <div
                    key={q.id}
                    className="rounded border border-stone-200 dark:border-stone-700 px-2.5 py-1.5 text-center"
                  >
                    Q{q.questionNumber}: <strong>{String.fromCharCode(65 + (q.correctIndex ?? 0))}</strong>
                  </div>
                ))}
            </div>

            <div className="space-y-3">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="print-avoid-break rounded-xl border border-stone-200 dark:border-stone-700 p-4 space-y-1.5 text-xs sm:text-sm"
                >
                  <div className="flex items-center justify-between font-mono font-bold text-stone-900 dark:text-stone-100">
                    <span>
                      Q.{q.questionNumber} · {q.solution.ncertChapter}
                    </span>
                    <span>{q.marks} Marks</span>
                  </div>
                  <div className="font-medium text-emerald-700 dark:text-emerald-400">
                    Answer: {q.solution.correctAnswerText}
                  </div>
                  <p className="text-stone-600 dark:text-stone-300">{q.solution.explanation}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {showScheme && (
          <section className={`space-y-4 ${showPaper || showKey ? 'print-page-break pt-4' : ''}`}>
            <div className="border-b-2 border-stone-900 dark:border-stone-300 pb-2 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                Question-Wise Stepwise Marking Scheme
              </h2>
              <span className="font-mono text-xs text-stone-500">Max Marks: {maxMarks}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-stone-100 dark:bg-[#1c1a17] text-left">
                    <th className="border border-stone-300 dark:border-stone-700 px-3 py-2 font-mono w-20">Q. No.</th>
                    <th className="border border-stone-300 dark:border-stone-700 px-3 py-2">
                      Value Points / Expected Answer Structure & Alternatives
                    </th>
                    <th className="border border-stone-300 dark:border-stone-700 px-3 py-2 font-mono text-right w-20">
                      Marks
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((q) => (
                    <tr key={q.id} className="print-avoid-break">
                      <td className="border border-stone-300 dark:border-stone-700 px-3 py-2.5 font-mono font-bold align-top">
                        Q.{q.questionNumber}
                      </td>
                      <td className="border border-stone-300 dark:border-stone-700 px-3 py-2.5 align-top">
                        <ul className="space-y-1.5">
                          {q.solution.markingScheme.map((mp) => (
                            <li key={mp.id} className="flex items-start justify-between gap-3">
                              <span>• {mp.step}</span>
                              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                                ({mp.marks}M)
                              </span>
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="border border-stone-300 dark:border-stone-700 px-3 py-2.5 font-mono font-bold text-right align-top">
                        {q.marks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
