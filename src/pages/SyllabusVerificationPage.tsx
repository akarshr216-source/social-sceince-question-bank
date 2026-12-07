import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileCheck2,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { CHAPTERS, SUBJECT_METAS, SUBJECT_ORDER } from '../data/syllabus';
import {
  EXCLUDED_CHAPTER_NOTICES,
  LAST_SYLLABUS_VERIFIED_DATE,
  OFFICIAL_SOURCE_LABEL,
  OFFICIAL_SYLLABUS_PDF_URL,
  OFFICIAL_SYLLABUS_URL,
  SYLLABUS_AUDIT_RECORDS,
} from '../data/syllabusAudit';
import { SubjectId } from '../types';

interface SyllabusVerificationPageProps {
  onOpenChapter: (subject: SubjectId, chapterId: string) => void;
  onOpenMapLab: () => void;
}

type EligibilityFilter = 'all' | 'board' | 'excluded' | 'map';

export const SyllabusVerificationPage: React.FC<SyllabusVerificationPageProps> = ({
  onOpenChapter,
  onOpenMapLab,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [eligibilityFilter, setEligibilityFilter] = useState<EligibilityFilter>('all');
  const [search, setSearch] = useState('');

  const metrics = useMemo(() => {
    const boardEligibleTopics = SYLLABUS_AUDIT_RECORDS.filter((r) => r.boardEligible).length;
    const excludedTopics = SYLLABUS_AUDIT_RECORDS.filter((r) => !r.boardEligible).length;
    const mapTopics = SYLLABUS_AUDIT_RECORDS.filter((r) => r.mapWorkEligible).length;
    return {
      boardChapters: CHAPTERS.length,
      excludedChapters: EXCLUDED_CHAPTER_NOTICES.length,
      boardEligibleTopics,
      excludedTopics,
      mapTopics,
      totalRecords: SYLLABUS_AUDIT_RECORDS.length,
    };
  }, []);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SYLLABUS_AUDIT_RECORDS.filter((rec) => {
      if (subjectFilter !== 'all' && rec.subject !== subjectFilter) return false;
      if (eligibilityFilter === 'board' && !rec.boardEligible) return false;
      if (eligibilityFilter === 'excluded' && rec.boardEligible) return false;
      if (eligibilityFilter === 'map' && !rec.mapWorkEligible) return false;
      if (!q) return true;
      return (
        rec.chapterTitle.toLowerCase().includes(q) ||
        rec.topic.toLowerCase().includes(q) ||
        rec.subtopic.toLowerCase().includes(q) ||
        rec.assessmentCategory.toLowerCase().includes(q) ||
        SUBJECT_METAS[rec.subject].name.toLowerCase().includes(q)
      );
    });
  }, [subjectFilter, eligibilityFilter, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            {OFFICIAL_SOURCE_LABEL} · Verified {LAST_SYLLABUS_VERIFIED_DATE}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
            CBSE Class 10 Board Syllabus Audit (2026–27)
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 max-w-3xl">
            Every chapter, topic, subtopic, and map item in this hub is strictly filtered against the official CBSE Class X Social Science (Code 087) 2026–27 curriculum. Units assigned solely to Periodic Assessment or Project Work are excluded from Board quizzes, question banks, and AI generation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href={OFFICIAL_SYLLABUS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#25221e] px-4 py-2.5 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:border-emerald-600 transition-colors"
          >
            CBSE 2026–27 Curriculum
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href={OFFICIAL_SYLLABUS_PDF_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 px-4 py-2.5 text-xs font-semibold text-white dark:text-stone-900 hover:opacity-90 transition-opacity"
          >
            Official Code 087 PDF
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Audit Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Board-Eligible Chapters</div>
          <div className="font-mono text-3xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            {metrics.boardChapters}
          </div>
          <div className="text-xs text-stone-500 mt-1">History 4 · Geo 7 · Pol Sci 5 · Eco 4</div>
        </div>

        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Board-Eligible Topic Groups</div>
          <div className="font-mono text-3xl font-bold text-stone-900 dark:text-stone-50 mt-1 tabular-nums">
            {metrics.boardEligibleTopics}
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">Active across quizzes & AI engine</div>
        </div>

        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Excluded Topics / Chapters</div>
          <div className="font-mono text-3xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            {metrics.excludedTopics}
          </div>
          <div className="text-xs text-stone-500 mt-1">2 whole units + partial sub-topics blocked</div>
        </div>

        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Prescribed Map-Work Groups</div>
          <div className="font-mono text-3xl font-bold text-sky-700 dark:text-sky-400 mt-1 tabular-nums">
            {metrics.mapTopics}
          </div>
          <div className="text-xs text-stone-500 mt-1">
            <button type="button" onClick={onOpenMapLab} className="hover:underline text-sky-700 dark:text-sky-400 font-medium">
              Open Map Lab (5 Marks) →
            </button>
          </div>
        </div>
      </div>

      {/* Excluded Chapters Callout */}
      <section className="rounded-2xl border border-amber-500/35 bg-amber-500/5 p-6 space-y-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
              Excluded Chapters & Restricted Partial Units — “Not for Board Examination”
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              Per CBSE Circular Code 087 (2026–27), the two chapters below are never tested in the Annual Board Examination and are strictly blocked across all quizzes, mock papers, and AI generation. In addition, partial restrictions apply to <strong>History Ch 3</strong> (Sub-topics 1–1.3 only), <strong>Geography Ch 7</strong> (Map Work only), and <strong>Economics Ch 4</strong> (What is Globalisation & Factors Enabling Globalisation only).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EXCLUDED_CHAPTER_NOTICES.map((item) => (
            <div
              key={item.chapterId}
              className="rounded-xl border border-amber-500/30 bg-white dark:bg-[#25221e] p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-stone-500">
                  {SUBJECT_METAS[item.subject].name} · Chapter {item.chapterNumber}
                </span>
                <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  {item.excludedLabel}
                </span>
              </div>
              <h3 className="font-display text-lg font-bold text-stone-900 dark:text-stone-50">
                {item.title}
              </h3>
              <div className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                Assessment Scope: {item.assessmentMode}
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">{item.reason}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chapter, topic, subtopic, exclusion..."
              className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] pl-10 pr-4 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value as SubjectId | 'all')}
            className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3.5 py-2 text-sm font-medium focus:border-emerald-600 focus:outline-none"
          >
            <option value="all">All 4 Subjects ({SYLLABUS_AUDIT_RECORDS.length} records)</option>
            {SUBJECT_ORDER.map((s) => (
              <option key={s} value={s}>
                {SUBJECT_METAS[s].name}
              </option>
            ))}
          </select>

          <select
            value={eligibilityFilter}
            onChange={(e) => setEligibilityFilter(e.target.value as EligibilityFilter)}
            className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3.5 py-2 text-sm font-medium focus:border-emerald-600 focus:outline-none"
          >
            <option value="all">All Audited Entries ({metrics.totalRecords})</option>
            <option value="board">Board Exam Eligible Only ({metrics.boardEligibleTopics})</option>
            <option value="excluded">Not for Board Examination ({metrics.excludedTopics})</option>
            <option value="map">Prescribed Map Work Only ({metrics.mapTopics})</option>
          </select>
        </div>

        <div className="text-xs text-stone-500 dark:text-stone-400">
          Showing <strong className="text-stone-900 dark:text-stone-100">{filteredRecords.length}</strong> of{' '}
          {metrics.totalRecords} audited CBSE 2026–27 syllabus entries
        </div>
      </div>

      {/* Audit Table */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1c1a17] text-[11px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400">
                <th className="py-3.5 px-4">Subject & Chapter</th>
                <th className="py-3.5 px-4">Topic & Subtopic</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Board Exam</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Map Work</th>
                <th className="py-3.5 px-4">Assessment Status / Exclusion</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Source & Verified</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
              {filteredRecords.map((rec) => (
                <tr
                  key={rec.id}
                  className={
                    rec.boardEligible
                      ? 'hover:bg-stone-50/80 dark:hover:bg-[#1c1a17]/60'
                      : 'bg-amber-500/[0.04] hover:bg-amber-500/[0.08]'
                  }
                >
                  <td className="py-4 px-4 align-top min-w-[180px]">
                    <div className="font-mono text-[11px] text-stone-500 dark:text-stone-400">
                      {SUBJECT_METAS[rec.subject].shortName} · Ch {rec.chapterNumber}
                    </div>
                    <div className="font-semibold text-stone-900 dark:text-stone-100 mt-0.5">
                      {rec.chapterTitle}
                    </div>
                  </td>

                  <td className="py-4 px-4 align-top min-w-[260px] max-w-md space-y-1">
                    <div className="font-semibold text-stone-900 dark:text-stone-100">{rec.topic}</div>
                    <div className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                      {rec.subtopic}
                    </div>
                  </td>

                  <td className="py-4 px-4 align-top whitespace-nowrap">
                    {rec.boardEligible ? (
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Eligible
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-800 dark:text-amber-300">
                        Not for Board Examination
                      </span>
                    )}
                  </td>

                  <td className="py-4 px-4 align-top whitespace-nowrap">
                    {rec.mapWorkEligible ? (
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-sky-700 dark:text-sky-400">
                        <MapPin className="h-3.5 w-3.5" />
                        Prescribed
                      </span>
                    ) : (
                      <span className="text-xs text-stone-400 font-mono">—</span>
                    )}
                  </td>

                  <td className="py-4 px-4 align-top min-w-[190px]">
                    <div className="text-xs font-medium text-stone-800 dark:text-stone-200">
                      {rec.assessmentCategory}
                    </div>
                    {rec.excludedLabel && (
                      <div className="text-[11px] font-mono text-amber-700 dark:text-amber-400 mt-0.5">
                        {rec.excludedLabel}
                      </div>
                    )}
                  </td>

                  <td className="py-4 px-4 align-top whitespace-nowrap text-xs text-stone-500 dark:text-stone-400">
                    <div className="flex items-center gap-1 font-medium text-stone-700 dark:text-stone-300">
                      <FileCheck2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      Code 087 (2026–27)
                    </div>
                    <div className="font-mono text-[11px] mt-0.5">{rec.lastVerifiedDate}</div>
                  </td>

                  <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                    {rec.boardEligible ? (
                      rec.mapWorkEligible && rec.chapterId === 'geo-7' ? (
                        <button
                          type="button"
                          onClick={onOpenMapLab}
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-600/15 px-3 py-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-600/25"
                        >
                          <Compass className="h-3.5 w-3.5" />
                          Map Drill
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenChapter(rec.subject, rec.chapterId)}
                          className="inline-flex items-center gap-1 rounded-lg bg-stone-900 dark:bg-stone-100 px-3 py-1.5 text-xs font-semibold text-white dark:text-stone-900 hover:opacity-90"
                        >
                          Practice
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )
                    ) : (
                      <span className="text-[11px] font-mono text-stone-400">Blocked in Exam Engine</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
