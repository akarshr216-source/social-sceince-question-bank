import React, { useMemo, useState } from 'react';
import { Bookmark, ChevronDown, ChevronUp, Play, Search, Sparkles } from 'lucide-react';
import { CHAPTERS, SUBJECT_METAS, SUBJECT_ORDER } from '../data/syllabus';
import { DifficultyLevel, QuestionCategory, QuestionItem, SubjectId } from '../types';
import { filterQuestions, getAllQuestions, QUESTION_TYPE_LABELS } from '../utils/questionBank';

interface QuestionBankPageProps {
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onPracticeFiltered: (title: string, questions: QuestionItem[], mode: 'timed' | 'practice') => void;
  onOpenAiGenerator?: () => void;
}

const CATEGORIES: QuestionCategory[] = [
  'mcq',
  'assertion-reason',
  'true-false',
  'fill-blank',
  'match-following',
  'source-based',
  'case-based',
  'competency-based',
  'map-based',
  '2-mark',
  '3-mark',
  '5-mark',
  'hots',
  'pyq-style',
];

export const QuestionBankPage: React.FC<QuestionBankPageProps> = ({
  bookmarks,
  onToggleBookmark,
  onPracticeFiltered,
  onOpenAiGenerator,
}) => {
  const [subject, setSubject] = useState<SubjectId | 'all'>('all');
  const [chapterId, setChapterId] = useState<string>('all');
  const [category, setCategory] = useState<QuestionCategory | 'all'>('all');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [search, setSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [pageSize, setPageSize] = useState(30);

  const totalCount = useMemo(() => getAllQuestions().length, []);

  const availableChapters = useMemo(() => {
    if (subject === 'all') return CHAPTERS;
    return CHAPTERS.filter((c) => c.subject === subject);
  }, [subject]);

  const filtered = useMemo(() => {
    return filterQuestions({
      subject,
      chapterId,
      type: category,
      difficulty,
      search,
    });
  }, [subject, chapterId, category, difficulty, search]);

  const objectiveFiltered = useMemo(
    () => filtered.filter((q) => Array.isArray(q.options) && q.options.length >= 2 && typeof q.correctIndex === 'number'),
    [filtered]
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
            {totalCount.toLocaleString()} Verified Questions · {CHAPTERS.length} Board-Exam Chapters (2026–27) · 14 CBSE Formats
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
            Chapter-Wise Question Bank
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 max-w-2xl">
            Filter across MCQs, Assertion–Reason, Case-Based, Source-Based, Match the Following, Map Work, 2/3/5-Mark subjective rubrics, and HOTS questions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenAiGenerator && (
            <button
              type="button"
              onClick={onOpenAiGenerator}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
            >
              <Sparkles className="h-3.5 w-3.5" />
              GENERATE NEW QUESTIONS
            </button>
          )}
          <button
            type="button"
            disabled={objectiveFiltered.length === 0}
            onClick={() =>
              onPracticeFiltered(
                `Question Bank Drill (${Math.min(20, objectiveFiltered.length)} Qs)`,
                objectiveFiltered.slice(0, 20),
                'practice'
              )
            }
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
          >
            <Play className="h-3.5 w-3.5" />
            Practice Filtered ({Math.min(20, objectiveFiltered.length)})
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search keywords, dates, personalities, places..."
              className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] pl-10 pr-4 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <select
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value as SubjectId | 'all');
              setChapterId('all');
            }}
            className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          >
            <option value="all">All 4 Subjects</option>
            {SUBJECT_ORDER.map((s) => (
              <option key={s} value={s}>
                {SUBJECT_METAS[s].name}
              </option>
            ))}
          </select>

          <select
            value={chapterId}
            onChange={(e) => setChapterId(e.target.value)}
            className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          >
            <option value="all">All Chapters ({availableChapters.length})</option>
            {availableChapters.map((c) => (
              <option key={c.id} value={c.id}>
                Ch {c.number}: {c.title}
              </option>
            ))}
          </select>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as DifficultyLevel | 'all')}
            className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          >
            <option value="all">All Difficulties</option>
            <option value="easy">Easy (NCERT)</option>
            <option value="medium">Medium (Board Level)</option>
            <option value="hard">Hard (HOTS)</option>
          </select>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              category === 'all'
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                : 'bg-stone-100 dark:bg-[#1c1a17] text-stone-600 dark:text-stone-300'
            }`}
          >
            All Categories ({filtered.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-emerald-600 text-white'
                  : 'bg-stone-100 dark:bg-[#1c1a17] text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              {QUESTION_TYPE_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Results List */}
      <div className="space-y-3">
        {filtered.slice(0, pageSize).map((q) => {
          const expanded = expandedIds.has(q.id);
          const bookmarked = bookmarks.includes(q.id);
          return (
            <div
              key={q.id}
              className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                <div>
                  <span className="font-mono font-bold text-stone-900 dark:text-stone-100">{q.id.toUpperCase()}</span>
                  <span className="mx-2">·</span>
                  <span>{SUBJECT_METAS[q.subject].name}</span>
                  <span className="mx-2">·</span>
                  <span>{q.chapterName}</span>
                  <span className="mx-2">·</span>
                  <span>{QUESTION_TYPE_LABELS[q.type]}</span>
                  <span className="mx-2">·</span>
                  <span className="capitalize">{q.difficulty}</span>
                  <span className="mx-2">·</span>
                  <span className="font-mono">{q.marks}M</span>
                  <span className="mx-2">·</span>
                  <span>{q.source}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleBookmark(q.id)}
                  className={`inline-flex items-center gap-1 font-semibold ${
                    bookmarked ? 'text-amber-600 dark:text-amber-400' : 'text-stone-500'
                  }`}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
                  {bookmarked ? 'Bookmarked' : 'Bookmark'}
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

              {q.options && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-stone-700 dark:text-stone-300">
                  {q.options.map((opt, i) => (
                    <div
                      key={i}
                      className={`rounded-lg border px-3 py-2 ${
                        expanded && i === q.correctIndex
                          ? 'border-emerald-600 bg-emerald-500/10 font-semibold text-stone-900 dark:text-stone-100'
                          : 'border-stone-200 dark:border-stone-700'
                      }`}
                    >
                      ({String.fromCharCode(65 + i)}) {opt}
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-1 flex items-center justify-between">
                <span className="text-[11px] text-stone-500">Syllabus: {q.syllabusStatus} · Topic: {q.topic}</span>
                <button
                  type="button"
                  onClick={() => toggleExpand(q.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  {expanded ? (
                    <>
                      Hide Solution <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      View Answer & Marking Points <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>

              {expanded && (
                <div className="rounded-xl border border-emerald-600/25 bg-emerald-500/5 p-4 space-y-2 text-xs sm:text-sm">
                  <div className="font-semibold text-emerald-800 dark:text-emerald-300 whitespace-pre-line">
                    Answer: {q.correctAnswer}
                  </div>
                  <p className="text-stone-700 dark:text-stone-300">{q.explanation}</p>
                  {q.markingPoints && (
                    <ul className="space-y-1 pt-1 text-stone-700 dark:text-stone-300">
                      {q.markingPoints.map((mp, idx) => (
                        <li key={idx}>• {mp}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {filtered.length > pageSize && (
          <div className="pt-4 text-center">
            <button
              type="button"
              onClick={() => setPageSize((s) => s + 30)}
              className="rounded-lg border border-stone-300 dark:border-stone-700 px-5 py-2.5 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              Load More Questions ({filtered.length - pageSize} remaining)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
