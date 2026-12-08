import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Globe2,
  HelpCircle,
  Landmark,
  Layers,
  MapPin,
  PenLine,
  RotateCcw,
} from 'lucide-react';
import {
  MapAttemptCommitPayload,
  MapCategoryWorkspace,
} from '../components/MapCategoryWorkspace';
import {
  MAP_CATEGORIES,
  MAP_SUBJECT_CARDS,
  MapCategoryConfig,
} from '../data/mapCategories';
import { MAP_LOCATIONS } from '../data/mapData';
import {
  MapCategoryKey,
  MapCategoryStats,
  MapExamMode,
  MapLocationItem,
  StudentProgress,
} from '../types';

interface MapPracticePageProps {
  progress: StudentProgress;
  onCommitMapAttempt: (payload: MapAttemptCommitPayload) => void;
}

type SectionFilter = 'all' | 'history' | 'geography';

function getCategoryMetrics(cfg: MapCategoryConfig, stats?: MapCategoryStats) {
  const totalLocations = cfg.getLocations().length;
  const attempted = stats?.questionsAttempted ?? 0;
  const correct = stats?.correctAnswers ?? 0;
  const incorrect = stats?.incorrectAnswers ?? 0;
  const accuracyPct = attempted > 0 ? Math.round((correct / attempted) * 100) : null;
  const masteredCount = stats?.masteredLocationIds.length ?? 0;
  const revisionCount = stats?.revisionLocationIds.length ?? 0;
  const bestScorePct = stats && stats.attempts.length > 0 ? stats.bestScorePct : null;
  const attemptsCount = stats?.attempts.length ?? 0;

  return {
    totalLocations,
    attempted,
    correct,
    incorrect,
    accuracyPct,
    masteredCount,
    revisionCount,
    bestScorePct,
    attemptsCount,
  };
}

function groupLocationsByCategory(locs: MapLocationItem[]): { category: string; items: MapLocationItem[] }[] {
  const groups = new Map<string, MapLocationItem[]>();
  for (const loc of locs) {
    const arr = groups.get(loc.category) ?? [];
    arr.push(loc);
    groups.set(loc.category, arr);
  }
  return Array.from(groups.entries()).map(([category, items]) => ({ category, items }));
}

export const MapPracticePage: React.FC<MapPracticePageProps> = ({
  progress,
  onCommitMapAttempt,
}) => {
  const [activeCategoryKey, setActiveCategoryKey] = useState<MapCategoryKey | null>(null);
  const [launchMode, setLaunchMode] = useState<MapExamMode>('learn');
  const [launchNonce, setLaunchNonce] = useState(0);
  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('all');

  const categoryStatsMap = progress.mapCategoryStats ?? {};

  const openCategory = (key: MapCategoryKey, initialMode: MapExamMode = 'learn') => {
    setLaunchMode(initialMode);
    setLaunchNonce((n) => n + 1);
    setActiveCategoryKey(key);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Overall Map Practice Centre metrics across all prescribed items (deduplicated by location ID)
  const overallMetrics = useMemo(() => {
    let attempted = 0;
    let correct = 0;
    let incorrect = 0;
    let totalAttempts = 0;
    const masteredSet = new Set<string>();
    const revisionSet = new Set<string>();

    for (const stat of Object.values(categoryStatsMap)) {
      attempted += stat.questionsAttempted;
      correct += stat.correctAnswers;
      incorrect += stat.incorrectAnswers;
      totalAttempts += stat.attempts.length;
      for (const id of stat.masteredLocationIds) masteredSet.add(id);
      for (const id of stat.revisionLocationIds) revisionSet.add(id);
    }

    const accuracyPct = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    return {
      attempted,
      correct,
      incorrect,
      accuracyPct,
      masteredUnique: masteredSet.size,
      revisionUnique: revisionSet.size,
      totalLocations: MAP_LOCATIONS.length,
      totalAttempts,
    };
  }, [categoryStatsMap]);

  // Subject-level metrics for History (8) and Geography (79)
  const subjectRollups = useMemo(() => {
    const computeFor = (subj: 'history' | 'geography') => {
      const subjectLocs = MAP_LOCATIONS.filter((l) => l.subject === subj);
      const cats = MAP_CATEGORIES.filter((c) => c.subject === subj);
      const masteredLocs = new Set<string>();
      const revisionLocs = new Set<string>();
      let attempted = 0;
      let correct = 0;

      for (const cat of cats) {
        const st = categoryStatsMap[cat.key];
        if (st) {
          attempted += st.questionsAttempted;
          correct += st.correctAnswers;
          for (const id of st.masteredLocationIds) masteredLocs.add(id);
          for (const id of st.revisionLocationIds) revisionLocs.add(id);
        }
      }

      return {
        totalLocations: subjectLocs.length,
        masteredCount: masteredLocs.size,
        revisionCount: revisionLocs.size,
        attempted,
        accuracyPct: attempted > 0 ? Math.round((correct / attempted) * 100) : null,
      };
    };

    return {
      history: computeFor('history'),
      geography: computeFor('geography'),
    };
  }, [categoryStatsMap]);

  const historyFocusedCards = useMemo(
    () => MAP_CATEGORIES.filter((c) => c.key === 'hist-congress' || c.key === 'hist-movements'),
    []
  );
  const historyCombinedCard = useMemo(
    () => MAP_CATEGORIES.find((c) => c.key === 'hist-all'),
    []
  );

  const geographyChapterCards = useMemo(
    () =>
      MAP_CATEGORIES.filter(
        (c) => c.subject === 'geography' && c.key !== 'geo-all'
      ),
    []
  );
  const geographyCombinedCard = useMemo(
    () => MAP_CATEGORIES.find((c) => c.key === 'geo-all'),
    []
  );

  const crossSubjectCombinedCard = useMemo(
    () => MAP_CATEGORIES.find((c) => c.key === 'combined'),
    []
  );

  const nonMapSubjects = useMemo(
    () => MAP_SUBJECT_CARDS.filter((s) => !s.hasPrescribedMaps),
    []
  );

  if (activeCategoryKey) {
    return (
      <MapCategoryWorkspace
        key={`${activeCategoryKey}-${launchNonce}`}
        categoryKey={activeCategoryKey}
        stats={categoryStatsMap[activeCategoryKey]}
        initialMode={launchMode}
        onBackToCentre={() => setActiveCategoryKey(null)}
        onCommitAttempt={onCommitMapAttempt}
      />
    );
  }

  const renderMapCard = (cfg: MapCategoryConfig, showFullChecklist: boolean) => {
    const locs = cfg.getLocations();
    const grouped = showFullChecklist ? groupLocationsByCategory(locs) : [];
    const m = getCategoryMetrics(cfg, categoryStatsMap[cfg.key]);
    const progressRatio = m.totalLocations > 0 ? Math.round((m.masteredCount / m.totalLocations) * 100) : 0;

    return (
      <article
        key={cfg.key}
        className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors hover:border-stone-300 dark:hover:border-stone-700"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
              {cfg.sectionCode} · {m.totalLocations} Locations
            </span>
            <span className="text-[11px] font-mono text-stone-500 dark:text-stone-400">
              {cfg.examRule}
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50 leading-snug">
              {cfg.title}
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              {cfg.description}
            </p>
          </div>

          {/* Complete Prescribed Category-Wise Marking List */}
          {showFullChecklist && grouped.length > 0 && (
            <div className="rounded-xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/70 dark:bg-[#1c1a17] p-3.5 space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Prescribed CBSE 2026–27 Markings
              </div>
              <div className="space-y-2">
                {grouped.map((g) => (
                  <div key={g.category} className="text-xs leading-relaxed">
                    <span className="font-semibold text-stone-800 dark:text-stone-200">
                      {g.category} ({g.items.length}):{' '}
                    </span>
                    <span className="text-stone-600 dark:text-stone-300">
                      {g.items
                        .map((item) =>
                          item.yearOrDetail && cfg.subject === 'history'
                            ? `${item.name} (${item.yearOrDetail})`
                            : item.name.split(' (')[0]
                        )
                        .join(' · ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Per-Chapter / Category Mastery & Attempt Metrics */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-500 dark:text-stone-400">
                Locations Mastered
              </span>
              <span className="font-mono font-semibold tabular-nums text-stone-800 dark:text-stone-200">
                {m.masteredCount}/{m.totalLocations} ({progressRatio}%)
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all"
                style={{ width: `${progressRatio}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 rounded-xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/70 dark:bg-[#1c1a17] p-3 text-center">
            <div>
              <div className="text-[11px] text-stone-500">Attempted</div>
              <div className="font-mono text-sm font-bold tabular-nums text-stone-900 dark:text-stone-100">
                {m.attempted}
              </div>
              <div className="text-[10px] font-mono text-stone-500 tabular-nums">
                {m.correct}✓ · {m.incorrect}✕
              </div>
            </div>
            <div>
              <div className="text-[11px] text-stone-500">Accuracy</div>
              <div className="font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {m.accuracyPct !== null ? `${m.accuracyPct}%` : '—'}
              </div>
              <div className="text-[10px] font-mono text-stone-500 tabular-nums">
                {m.attemptsCount} runs
              </div>
            </div>
            <div>
              <div className="text-[11px] text-stone-500">Best Score</div>
              <div className="font-mono text-sm font-bold tabular-nums text-stone-900 dark:text-stone-100">
                {m.bestScorePct !== null ? `${m.bestScorePct}%` : '—'}
              </div>
              <div className="text-[10px] text-stone-500">peak</div>
            </div>
            <div>
              <div className="text-[11px] text-stone-500">Revise</div>
              <div
                className={`font-mono text-sm font-bold tabular-nums ${
                  m.revisionCount > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-stone-500'
                }`}
              >
                {m.revisionCount}
              </div>
              <div className="text-[10px] text-stone-500">flagged</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openCategory(cfg.key, 'learn')}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              <MapPin className="h-3.5 w-3.5" />
              Open Map
            </button>
            <button
              type="button"
              onClick={() => openCategory(cfg.key, 'practice')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 px-3 py-2.5 text-xs font-semibold text-white dark:text-stone-900 hover:opacity-90 transition-opacity"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Quiz
            </button>
            <button
              type="button"
              onClick={() => openCategory(cfg.key, 'blank')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              <PenLine className="h-3.5 w-3.5" />
              Blank
            </button>
            {m.revisionCount > 0 && (
              <button
                type="button"
                onClick={() => openCategory(cfg.key, 'revision')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/60 bg-amber-50 dark:bg-amber-950/30 px-3 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Revise ({m.revisionCount})
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      {/* Header & Section Switcher */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-2 max-w-3xl">
          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
            Official Survey of India 1:16M Map · CBSE Class 10 Board Syllabus (2026–27) · Code 087 (5 Marks)
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
            HISTORY & GEOGRAPHY MAP PRACTICE CENTRE
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
            Two dedicated map sections containing every CBSE 2026–27 prescribed History (8) and Geography (79) marking organised chapter-wise and category-wise. Quizzes and revisions show only location markers until answered or revealed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17] shrink-0 self-start lg:self-end">
          {([
            { id: 'all', label: 'Both Sections' },
            { id: 'history', label: '1. History (8)' },
            { id: 'geography', label: '2. Geography (79)' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSectionFilter(t.id)}
              className={`whitespace-nowrap px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                sectionFilter === t.id
                  ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* Overall Map Progress Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs text-stone-500">Map Questions Attempted</div>
          <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-stone-900 dark:text-stone-50">
            {overallMetrics.attempted}
          </div>
          <div className="mt-1 text-xs font-mono text-stone-500 tabular-nums">
            {overallMetrics.correct} correct · {overallMetrics.incorrect} wrong · {overallMetrics.totalAttempts} drills
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs text-stone-500">Overall Map Accuracy</div>
          <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {overallMetrics.attempted > 0 ? `${overallMetrics.accuracyPct}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-stone-500">
            Separate scores per chapter
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs text-stone-500">Locations Mastered</div>
          <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-stone-900 dark:text-stone-50">
            {overallMetrics.masteredUnique}
            <span className="text-base text-stone-400"> / {overallMetrics.totalLocations}</span>
          </div>
          <div className="mt-1 text-xs text-stone-500">
            History {subjectRollups.history.masteredCount}/8 · Geography {subjectRollups.geography.masteredCount}/79
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs text-stone-500">Locations Needing Revision</div>
          <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {overallMetrics.revisionUnique}
          </div>
          <div className="mt-1 text-xs text-stone-500">
            Tracked independently per chapter
          </div>
        </div>
      </section>

      {/* ================= SECTION 1: HISTORY MAPS ================= */}
      {(sectionFilter === 'all' || sectionFilter === 'history') && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-amber-700 dark:text-amber-400">
                <Landmark className="h-4 w-4" />
                SECTION 1 · HISTORY (INDIA AND THE CONTEMPORARY WORLD II) · 2 BOARD MARKS
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50">
                History Prescribed Map Work (Chapter 2: Nationalism in India)
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 max-w-3xl">
                Only Chapter 2 (Nationalism in India) carries CBSE Board map work (8 prescribed historical locations across INC Sessions and Movement Centres). Chapters 1, 3, and 5 have no prescribed map items.
              </p>
            </div>

            <div className="flex items-center gap-5 shrink-0 font-mono text-xs tabular-nums">
              <div>
                <div className="text-stone-500">Mastered</div>
                <div className="text-lg font-bold text-stone-900 dark:text-stone-100">
                  {subjectRollups.history.masteredCount}/{subjectRollups.history.totalLocations}
                </div>
              </div>
              <div>
                <div className="text-stone-500">Accuracy</div>
                <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  {subjectRollups.history.accuracyPct !== null ? `${subjectRollups.history.accuracyPct}%` : '—'}
                </div>
              </div>
              <div>
                <div className="text-stone-500">Revise</div>
                <div className="text-lg font-bold text-amber-600 dark:text-amber-400">
                  {subjectRollups.history.revisionCount}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {historyFocusedCards.map((cfg) => renderMapCard(cfg, true))}
          </div>

          {historyCombinedCard && (
            <div className="space-y-2">
              <div className="text-xs font-mono text-stone-500 dark:text-stone-400">
                Optional Combined History Revision Map (All 8 History Locations Together)
              </div>
              {renderMapCard(historyCombinedCard, true)}
            </div>
          )}
        </section>
      )}

      {/* ================= SECTION 2: GEOGRAPHY MAPS ================= */}
      {(sectionFilter === 'all' || sectionFilter === 'geography') && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                <Globe2 className="h-4 w-4" />
                SECTION 2 · GEOGRAPHY (CONTEMPORARY INDIA II) · 3 BOARD MARKS
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50">
                Geography Prescribed Map Work (Chapters 1, 3, 4, 5, 6 & 7)
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 max-w-3xl">
                79 official CBSE 2026–27 geographical markings strictly isolated chapter-wise and category-wise. Chapter 2 (Forest and Wildlife Resources) has no prescribed board map work.
              </p>
            </div>

            <div className="flex items-center gap-5 shrink-0 font-mono text-xs tabular-nums">
              <div>
                <div className="text-stone-500">Mastered</div>
                <div className="text-lg font-bold text-stone-900 dark:text-stone-100">
                  {subjectRollups.geography.masteredCount}/{subjectRollups.geography.totalLocations}
                </div>
              </div>
              <div>
                <div className="text-stone-500">Accuracy</div>
                <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  {subjectRollups.geography.accuracyPct !== null ? `${subjectRollups.geography.accuracyPct}%` : '—'}
                </div>
              </div>
              <div>
                <div className="text-stone-500">Revise</div>
                <div className="text-lg font-bold text-amber-600 dark:text-amber-400">
                  {subjectRollups.geography.revisionCount}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {geographyChapterCards.map((cfg) => renderMapCard(cfg, true))}
          </div>

          {geographyCombinedCard && (
            <div className="space-y-2">
              <div className="text-xs font-mono text-stone-500 dark:text-stone-400">
                Optional Combined Geography Revision Map (All 6 Chapters · 79 Locations)
              </div>
              {renderMapCard(geographyCombinedCard, false)}
            </div>
          )}
        </section>
      )}

      {/* ================= OPTIONAL FULL BOARD MAP & NON-MAP SYLLABUS VERIFICATION ================= */}
      <section className="space-y-4 border-t border-stone-200 dark:border-stone-800 pt-8">
        {crossSubjectCombinedCard && (
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-700 dark:text-emerald-400">
                <Layers className="h-3.5 w-3.5" />
                OPTIONAL CROSS-SUBJECT FINAL REVISION
              </div>
              <h3 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                {crossSubjectCombinedCard.title}
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
                Optional full 5-mark board paper simulation combining History (8) and Geography (79) only when selected.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openCategory('combined', 'learn')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 px-4 py-2.5 text-xs font-semibold text-white dark:text-stone-900 hover:opacity-90"
              >
                Open Combined Board Map
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => openCategory('combined', 'timed')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                5-Mark Timed Drill
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {nonMapSubjects.map((s) => (
            <div
              key={s.id}
              className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-[#1c1a17] p-4 flex items-start gap-3"
            >
              <Ban className="h-4 w-4 text-stone-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <div className="font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-2">
                  <span>{s.title}</span>
                  <span className="font-mono text-[11px] text-stone-500">· {s.marksNote}</span>
                </div>
                <p className="text-stone-600 dark:text-stone-400">
                  {s.syllabusPolicyNote}
                </p>
                <div className="inline-flex items-center gap-1 text-[11px] text-stone-500">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Verified against CBSE 2026–27 Code 087</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
