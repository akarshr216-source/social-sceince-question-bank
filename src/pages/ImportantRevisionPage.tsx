import React, { useMemo, useState } from 'react';
import { BookMarked, Calendar, ChevronDown, ChevronUp, Map, Play } from 'lucide-react';
import { MAP_LOCATIONS } from '../data/mapData';
import { ALL_DEFINITIONS, ALL_TIMELINE_EVENTS, CHAPTERS, SUBJECT_METAS, SUBJECT_ORDER } from '../data/syllabus';
import { QuestionItem, SubjectId } from '../types';
import { filterQuestions } from '../utils/questionBank';

interface ImportantRevisionPageProps {
  onStartPresetQuiz: (title: string, questions: QuestionItem[], mode: 'timed' | 'practice') => void;
  onOpenMaps: () => void;
}

type RevisionSection =
  | 'most-important'
  | 'chapter-important'
  | 'two-mark'
  | 'three-mark'
  | 'five-mark'
  | 'dates-events'
  | 'definitions'
  | 'important-maps'
  | 'frequently-tested'
  | 'last-minute';

const SECTIONS: { id: RevisionSection; label: string }[] = [
  { id: 'most-important', label: '1. Most Important Qs' },
  { id: 'chapter-important', label: '2. Chapter-wise Important' },
  { id: 'two-mark', label: '3. Important 2-Mark' },
  { id: 'three-mark', label: '4. Important 3-Mark' },
  { id: 'five-mark', label: '5. Important 5-Mark' },
  { id: 'dates-events', label: '6. Dates & Events' },
  { id: 'definitions', label: '7. Important Definitions' },
  { id: 'important-maps', label: '8. Important Maps' },
  { id: 'frequently-tested', label: '9. Frequently Tested' },
  { id: 'last-minute', label: '10. Last-Minute Revision' },
];

export const ImportantRevisionPage: React.FC<ImportantRevisionPageProps> = ({
  onStartPresetQuiz,
  onOpenMaps,
}) => {
  const [activeSec, setActiveSec] = useState<RevisionSection>('most-important');
  const [subjFilter, setSubjFilter] = useState<SubjectId | 'all'>('all');
  const [chFilter, setChFilter] = useState<string>('all');
  const [openAnswers, setOpenAnswers] = useState<Set<string>>(new Set());

  const toggleAns = (id: string) => {
    setOpenAnswers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const questionsList = useMemo(() => {
    if (activeSec === 'most-important') {
      return filterQuestions({ subject: subjFilter, onlyImportant: true }).slice(0, 40);
    }
    if (activeSec === 'chapter-important') {
      return filterQuestions({ subject: subjFilter, chapterId: chFilter, onlyImportant: true }).slice(0, 40);
    }
    if (activeSec === 'two-mark') {
      return filterQuestions({ subject: subjFilter, type: '2-mark' }).slice(0, 35);
    }
    if (activeSec === 'three-mark') {
      return filterQuestions({ subject: subjFilter, type: '3-mark' }).slice(0, 35);
    }
    if (activeSec === 'five-mark') {
      return filterQuestions({ subject: subjFilter, type: '5-mark' }).slice(0, 30);
    }
    if (activeSec === 'frequently-tested') {
      return filterQuestions({ subject: subjFilter, onlyFrequentlyTested: true }).slice(0, 40);
    }
    return [];
  }, [activeSec, subjFilter, chFilter]);

  const filteredChapters = useMemo(() => {
    return CHAPTERS.filter((c) => (subjFilter === 'all' ? true : c.subject === subjFilter));
  }, [subjFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
            10 Curated Revision Vaults · Board Exam High-Yield Coverage
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
            Important Questions & Revision Vault
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 max-w-2xl">
            Every high-weightage 2-mark, 3-mark, and 5-mark question, chronological History timeline, NCERT glossary, map checklist, and last-minute chapter notes in one organised place.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const rapid = filterQuestions({ subject: subjFilter, onlyImportant: true }).filter(
              (q) => Array.isArray(q.options) && typeof q.correctIndex === 'number'
            );
            onStartPresetQuiz('High-Yield Important Questions Drill', rapid.slice(0, 15), 'practice');
          }}
          className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 shrink-0"
        >
          <Play className="h-3.5 w-3.5" />
          Rapid Important Quiz (15 Qs)
        </button>
      </div>

      {/* 10 Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveSec(s.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
              activeSec === s.id
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] text-stone-700 dark:text-stone-200 hover:border-stone-400'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Subject Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17]">
          <button
            type="button"
            onClick={() => {
              setSubjFilter('all');
              setChFilter('all');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
              subjFilter === 'all' ? 'bg-white dark:bg-[#25221e] shadow-xs' : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            All Subjects
          </button>
          {SUBJECT_ORDER.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setSubjFilter(s);
                setChFilter('all');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                subjFilter === s ? 'bg-white dark:bg-[#25221e] shadow-xs' : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {SUBJECT_METAS[s].name}
            </button>
          ))}
        </div>

        {activeSec === 'chapter-important' && (
          <select
            value={chFilter}
            onChange={(e) => setChFilter(e.target.value)}
            className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] px-3.5 py-2 text-xs font-semibold"
          >
            <option value="all">All Chapters</option>
            {filteredChapters.map((c) => (
              <option key={c.id} value={c.id}>
                Ch {c.number}: {c.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Section Content */}
      {activeSec === 'dates-events' && (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-amber-600" />
            <h2 className="font-display text-xl font-bold">Important Historical Dates & Events Timeline</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ALL_TIMELINE_EVENTS.map((ev, i) => (
              <div
                key={i}
                className="rounded-xl border border-stone-200 dark:border-stone-700 p-4 flex items-start gap-4"
              >
                <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400 w-24 shrink-0 pt-0.5">
                  {ev.year}
                </span>
                <div className="space-y-0.5">
                  <div className="text-sm font-bold text-stone-900 dark:text-stone-100">{ev.title}</div>
                  <p className="text-xs text-stone-600 dark:text-stone-300">{ev.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSec === 'definitions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ALL_DEFINITIONS.filter((d) => (subjFilter === 'all' ? true : d.subject === subjFilter)).map((d, i) => (
            <div
              key={i}
              className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 space-y-1.5"
            >
              <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                {SUBJECT_METAS[d.subject].name} · {d.chapterName}
              </div>
              <h3 className="font-display text-lg font-bold text-stone-900 dark:text-stone-100">{d.term}</h3>
              <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">{d.definition}</p>
            </div>
          ))}
        </div>
      )}

      {activeSec === 'important-maps' && (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Map className="h-5 w-5 text-emerald-600" />
              <h2 className="font-display text-xl font-bold">Prescribed CBSE 2026–27 Map Checklist (5 Marks)</h2>
            </div>
            <button
              type="button"
              onClick={onOpenMaps}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Open Interactive Map Lab
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {MAP_LOCATIONS.filter((m) =>
              subjFilter === 'history' ? m.subject === 'history' : subjFilter === 'geography' ? m.subject === 'geography' : true
            ).map((m) => (
              <div key={m.id} className="rounded-xl border border-stone-200 dark:border-stone-700 p-4 space-y-1">
                <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                  {m.category} · {m.state}
                </div>
                <div className="font-display text-base font-bold">{m.name}</div>
                <p className="text-xs text-stone-600 dark:text-stone-300">{m.significance}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSec === 'last-minute' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredChapters.map((ch) => (
            <div
              key={ch.id}
              className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-3"
            >
              <div className="flex items-center justify-between text-xs font-mono text-stone-500">
                <span>
                  {SUBJECT_METAS[ch.subject].name} · Ch {ch.number}
                </span>
                <span>{ch.syllabusStatus}</span>
              </div>
              <h3 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">{ch.title}</h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-stone-700 dark:text-stone-300">
                {ch.revisionSummary.slice(0, 4).map((pt, idx) => (
                  <li key={idx}>• {pt}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {questionsList.length > 0 && (
        <div className="space-y-3">
          {questionsList.map((q) => {
            const open = openAnswers.has(q.id);
            return (
              <div
                key={q.id}
                className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs text-stone-500">
                  <span>
                    <BookMarked className="h-3.5 w-3.5 inline mr-1.5 text-emerald-600" />
                    {SUBJECT_METAS[q.subject].name} · {q.chapterName} · {q.topic}
                  </span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{q.marks}M</span>
                </div>
                <p className="text-sm sm:text-base font-medium text-stone-900 dark:text-stone-100 whitespace-pre-line">
                  {q.prompt}
                </p>
                <button
                  type="button"
                  onClick={() => toggleAns(q.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  {open ? (
                    <>
                      Hide Model Answer <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      View Model Answer & Points <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
                {open && (
                  <div className="rounded-xl border border-emerald-600/25 bg-emerald-500/5 p-4 text-xs sm:text-sm space-y-1.5">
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
      )}
    </div>
  );
};
