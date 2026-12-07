import React, { useMemo, useState } from 'react';
import { Bookmark, ChevronDown, ChevronUp, FileUp, Play, Trash2, Upload } from 'lucide-react';
import { CHAPTERS, SUBJECT_METAS, SUBJECT_ORDER } from '../data/syllabus';
import { QuestionCategory, QuestionItem, SubjectId } from '../types';
import { getOswaalQuestions, QUESTION_TYPE_LABELS } from '../utils/questionBank';
import { clearImportedQuestions, loadImportedQuestions, saveImportedQuestions } from '../utils/storage';

interface OswaalBankPageProps {
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onLaunchQuiz: (title: string, questions: QuestionItem[], mode: 'timed' | 'practice') => void;
  onQuestionsChanged: () => void;
}

const OSWAAL_TYPES: QuestionCategory[] = [
  'competency-based',
  'case-based',
  'assertion-reason',
  'source-based',
  'map-based',
  '2-mark',
  '3-mark',
  '5-mark',
  'hots',
  'pyq-style',
];

export const OswaalBankPage: React.FC<OswaalBankPageProps> = ({
  bookmarks,
  onToggleBookmark,
  onLaunchQuiz,
  onQuestionsChanged,
}) => {
  const [subject, setSubject] = useState<SubjectId | 'all'>('all');
  const [qType, setQType] = useState<QuestionCategory | 'all'>('all');
  const [originFilter, setOriginFilter] = useState<'all' | 'Oswaal-Style Original' | 'User Imported'>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importSubject, setImportSubject] = useState<SubjectId>('history');
  const [importError, setImportError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const importedCount = useMemo(() => loadImportedQuestions().length, [refreshKey]);

  const list = useMemo(() => {
    void refreshKey;
    return getOswaalQuestions().filter((q) => {
      if (subject !== 'all' && q.subject !== subject) return false;
      if (qType !== 'all' && q.type !== qType) return false;
      if (originFilter !== 'all' && q.source !== originFilter) return false;
      return true;
    });
  }, [subject, qType, originFilter, refreshKey]);

  const objectiveList = useMemo(
    () => list.filter((q) => Array.isArray(q.options) && q.options.length >= 2 && typeof q.correctIndex === 'number'),
    [list]
  );

  const handleImportSubmit = () => {
    setImportError('');
    const raw = importText.trim();
    if (!raw) {
      setImportError('Paste JSON array or line-separated "Question | Answer | Explanation" entries.');
      return;
    }

    const defaultChapter = CHAPTERS.find((c) => c.subject === importSubject)!;
    const parsedItems: QuestionItem[] = [];

    try {
      if (raw.startsWith('[')) {
        const arr = JSON.parse(raw) as Partial<QuestionItem>[];
        arr.forEach((item, i) => {
          if (!item.prompt || !item.correctAnswer) return;
          parsedItems.push({
            id: `imp-${Date.now()}-${i}`,
            subject: (item.subject as SubjectId) ?? importSubject,
            chapterId: item.chapterId ?? defaultChapter.id,
            chapterName: item.chapterName ?? defaultChapter.title,
            topic: item.topic ?? 'User Supplied Material',
            type: (item.type as QuestionCategory) ?? 'competency-based',
            difficulty: item.difficulty ?? 'medium',
            marks: item.marks ?? 1,
            prompt: item.prompt,
            options: item.options,
            correctIndex: item.correctIndex,
            correctAnswer: item.correctAnswer,
            explanation: item.explanation ?? 'User imported reference solution.',
            source: 'User Imported',
            syllabusStatus: defaultChapter.syllabusStatus,
          });
        });
      } else {
        const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
        lines.forEach((line, i) => {
          const parts = line.split('|').map((p) => p.trim());
          if (parts.length < 2) return;
          parsedItems.push({
            id: `imp-${Date.now()}-${i}`,
            subject: importSubject,
            chapterId: defaultChapter.id,
            chapterName: defaultChapter.title,
            topic: 'User Supplied Material',
            type: '2-mark',
            difficulty: 'medium',
            marks: 2,
            prompt: parts[0],
            correctAnswer: parts[1],
            explanation: parts[2] ?? 'Imported by student for personal practice.',
            source: 'User Imported',
            syllabusStatus: defaultChapter.syllabusStatus,
          });
        });
      }

      if (parsedItems.length === 0) {
        setImportError('No valid questions detected. Check formatting and try again.');
        return;
      }

      const existing = loadImportedQuestions();
      saveImportedQuestions([...parsedItems, ...existing]);
      setImportText('');
      setImportOpen(false);
      setRefreshKey((k) => k + 1);
      onQuestionsChanged();
    } catch {
      setImportError('Invalid JSON format. Please check syntax or use "Question | Answer | Explanation" lines.');
    }
  };

  const handleClearImported = () => {
    clearImportedQuestions();
    setRefreshKey((k) => k + 1);
    onQuestionsChanged();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-amber-700 dark:text-amber-400">
            Competency, Case-Based, Assertion–Reason & HOTS · Original & Legally Imported Material
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
            Oswaal-Style Question Bank
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 max-w-2xl">
            Independently authored CBSE competency, case-based, source-based, and HOTS questions inspired by board exam question-bank rigor, clearly separated from any legally obtained study material you import yourself.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2.5 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <Upload className="h-3.5 w-3.5" />
            Import Your Material
          </button>

          {importedCount > 0 && (
            <button
              type="button"
              onClick={handleClearImported}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Imported ({importedCount})
            </button>
          )}

          <button
            type="button"
            disabled={objectiveList.length === 0}
            onClick={() =>
              onLaunchQuiz(
                `Oswaal-Style Competency Drill (${Math.min(15, objectiveList.length)} Qs)`,
                objectiveList.slice(0, 15),
                'timed'
              )
            }
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
          >
            <Play className="h-3.5 w-3.5" />
            Launch Timed Drill
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17]">
            <button
              type="button"
              onClick={() => setSubject('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                subject === 'all' ? 'bg-white dark:bg-[#25221e] shadow-xs' : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              All Subjects
            </button>
            {SUBJECT_ORDER.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSubject(s)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                  subject === s ? 'bg-white dark:bg-[#25221e] shadow-xs' : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                {SUBJECT_METAS[s].shortName}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17]">
            {(['all', 'Oswaal-Style Original', 'User Imported'] as const).map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setOriginFilter(src)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
                  originFilter === src ? 'bg-white dark:bg-[#25221e] shadow-xs' : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                {src === 'all' ? 'All Sources' : src}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setQType('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              qType === 'all'
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                : 'bg-stone-100 dark:bg-[#1c1a17] text-stone-600 dark:text-stone-300'
            }`}
          >
            All Formats ({list.length})
          </button>
          {OSWAAL_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setQType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                qType === t
                  ? 'bg-amber-600 text-white'
                  : 'bg-stone-100 dark:bg-[#1c1a17] text-stone-600 dark:text-stone-300'
              }`}
            >
              {QUESTION_TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      </div>

      {/* Question List */}
      <div className="space-y-3">
        {list.slice(0, 35).map((q) => {
          const expanded = expandedIds.has(q.id);
          const bookmarked = bookmarks.includes(q.id);
          return (
            <div
              key={q.id}
              className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                <div>
                  <span className="font-mono font-bold text-amber-700 dark:text-amber-400">{q.source}</span>
                  <span className="mx-2">·</span>
                  <span>{SUBJECT_METAS[q.subject].name}</span>
                  <span className="mx-2">·</span>
                  <span>{q.chapterName}</span>
                  <span className="mx-2">·</span>
                  <span>{QUESTION_TYPE_LABELS[q.type]}</span>
                  <span className="mx-2">·</span>
                  <span className="font-mono">{q.marks}M</span>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleBookmark(q.id)}
                  className={`inline-flex items-center gap-1 font-semibold ${
                    bookmarked ? 'text-amber-600 dark:text-amber-400' : 'text-stone-500'
                  }`}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
                  {bookmarked ? 'Saved' : 'Save'}
                </button>
              </div>

              {q.passage && (
                <p className="text-xs italic text-stone-600 dark:text-stone-300 bg-stone-50 dark:bg-[#1c1a17] p-3 rounded-lg">
                  “{q.passage}”
                </p>
              )}

              <p className="text-sm sm:text-base font-medium text-stone-900 dark:text-stone-50 whitespace-pre-line">
                {q.prompt}
              </p>

              <button
                type="button"
                onClick={() =>
                  setExpandedIds((prev) => {
                    const n = new Set(prev);
                    if (n.has(q.id)) n.delete(q.id);
                    else n.add(q.id);
                    return n;
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                {expanded ? (
                  <>
                    Hide Solution <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    Show Answer & Marking Points <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>

              {expanded && (
                <div className="rounded-xl border border-emerald-600/25 bg-emerald-500/5 p-4 space-y-2 text-xs sm:text-sm">
                  <div className="font-semibold text-emerald-800 dark:text-emerald-300 whitespace-pre-line">
                    {q.correctAnswer}
                  </div>
                  <p className="text-stone-700 dark:text-stone-300">{q.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legal User Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2">
              <FileUp className="h-5 w-5 text-emerald-600" />
              <h3 className="font-display text-xl font-bold">Import Your Personal Study Material</h3>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              Only import questions from materials you legally own or authored yourself for personal study. Imported questions are stored locally in your browser and clearly labelled as <strong>User Imported</strong>.
            </p>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">Default Subject</label>
              <select
                value={importSubject}
                onChange={(e) => setImportSubject(e.target.value as SubjectId)}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 text-xs"
              >
                {SUBJECT_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {SUBJECT_METAS[s].name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Paste lines as <span className="font-mono">Question | Answer | Explanation</span> or JSON array
              </label>
              <textarea
                rows={6}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={`Example:\nExplain two provisions of the Treaty of Vienna (1815). | Restoration of Bourbon dynasty and creation of buffer states around France. | Hosted by Duke Metternich to undo Napoleonic changes.`}
                className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-3 text-xs font-mono focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {importError && <div className="text-xs text-red-600 dark:text-red-400">{importError}</div>}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImportSubmit}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Import to Bank
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
