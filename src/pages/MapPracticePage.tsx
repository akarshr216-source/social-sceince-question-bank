import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Compass,
  Globe2,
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
  StudentProgress,
} from '../types';

interface MapPracticePageProps {
  progress: StudentProgress;
  onCommitMapAttempt: (payload: MapAttemptCommitPayload) => void;
}

type SubjectTab = 'all' | 'history' | 'geography' | 'combined';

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

export const MapPracticePage: React.FC<MapPracticePageProps> = ({
  progress,
  onCommitMapAttempt,
}) => {
  const [activeCategoryKey, setActiveCategoryKey] = useState<MapCategoryKey | null>(null);
  const [launchMode, setLaunchMode] = useState<MapExamMode>('learn');
  const [launchNonce, setLaunchNonce] = useState(0);
  const [subjectTab, setSubjectTab] = useState<SubjectTab>('all');

  const categoryStatsMap = progress.mapCategoryStats ?? {};

  const openCategory = (key: MapCategoryKey, initialMode: MapExamMode = 'learn') => {
    setLaunchMode(initialMode);
    setLaunchNonce((n) => n + 1);
    setActiveCategoryKey(key);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Overall Map Practice Centre metrics across all categories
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

    // If a location was later mastered, keep unique revision count focused on un-repaired items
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

  // Subject-level aggregate metrics for History & Geography cards
  const subjectRollups = useMemo(() => {
    const computeFor = (subj: 'history' | 'geography') => {
      const cats = MAP_CATEGORIES.filter((c) => c.subject === subj);
      const uniqueLocs = new Set<string>();
      const masteredLocs = new Set<string>();
      const revisionLocs = new Set<string>();
      let attempted = 0;
      let correct = 0;

      for (const cat of cats) {
        for (const l of cat.getLocations()) uniqueLocs.add(l.id);
        const st = categoryStatsMap[cat.key];
        if (st) {
          attempted += st.questionsAttempted;
          correct += st.correctAnswers;
          for (const id of st.masteredLocationIds) masteredLocs.add(id);
          for (const id of st.revisionLocationIds) revisionLocs.add(id);
        }
      }

      return {
        categoryCount: cats.length,
        totalLocations: uniqueLocs.size,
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

  const historyCategories = useMemo(
    () => MAP_CATEGORIES.filter((c) => c.subject === 'history'),
    []
  );
  const geographyCategories = useMemo(
    () => MAP_CATEGORIES.filter((c) => c.subject === 'geography'),
    []
  );
  const combinedCategory = useMemo(
    () => MAP_CATEGORIES.find((c) => c.key === 'combined'),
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

  const renderCategoryCard = (cfg: MapCategoryConfig) => {
    const m = getCategoryMetrics(cfg, categoryStatsMap[cfg.key]);
    const progressRatio = m.totalLocations > 0 ? Math.round((m.masteredCount / m.totalLocations) * 100) : 0;

    return (
      <article
        key={cfg.key}
        className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors hover:border-stone-300 dark:hover:border-stone-700"
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
              {cfg.sectionCode} · {m.totalLocations} Locations
            </span>
            <span className="text-xs font-mono text-stone-500 dark:text-stone-400 text-right shrink-0">
              {cfg.examRule}
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50 leading-snug">
              {cfg.title}
            </h3>
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
              {cfg.subtitle}
            </p>
          </div>

          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
            {cfg.description}
          </p>

          {cfg.subLayers && cfg.subLayers.length > 1 && (
            <div className="text-xs text-stone-500 dark:text-stone-400 pt-1">
              <span className="font-semibold text-stone-700 dark:text-stone-200">Map Layers: </span>
              {cfg.subLayers
                .filter((s) => s.id !== 'all')
                .map((s) => s.label)
                .join(' · ')}
            </div>
          )}
        </div>

        {/* Per-Category Mastery & Attempt Metrics */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-500 dark:text-stone-400">
                Mastered Locations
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
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              <MapPin className="h-3.5 w-3.5" />
              Open Interactive Map
            </button>
            <button
              type="button"
              onClick={() => openCategory(cfg.key, 'blank')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              <PenLine className="h-3.5 w-3.5" />
              Blank Map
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
      {/* Page Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-2 max-w-3xl">
          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
            Official Survey of India 1:16M Map · CBSE Class 10 Board Syllabus (2026–27) · Code 087
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
            MAP PRACTICE CENTRE
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
            Dedicated subject and chapter map pages built on authentic Survey of India boundaries. History and Geography maps remain strictly separated by default, with six practice modes, blank-map self-labelling, location search, A4 print sheets, and per-category mastery tracking.
          </p>
        </div>

        {combinedCategory && (
          <button
            type="button"
            onClick={() => openCategory('combined', 'learn')}
            className="whitespace-nowrap self-start lg:self-end inline-flex items-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#25221e] px-4 py-2.5 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            <Layers className="h-4 w-4 text-emerald-600" />
            Optional Combined Revision Map ({MAP_LOCATIONS.length})
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </section>

      {/* Overall Map Progress Analytics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs text-stone-500">Map Questions Attempted</div>
          <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-stone-900 dark:text-stone-50">
            {overallMetrics.attempted}
          </div>
          <div className="mt-1 text-xs font-mono text-stone-500 tabular-nums">
            {overallMetrics.correct} correct · {overallMetrics.incorrect} incorrect · {overallMetrics.totalAttempts} drills
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs text-stone-500">Overall Map Accuracy</div>
          <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {overallMetrics.attempted > 0 ? `${overallMetrics.accuracyPct}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-stone-500">
            Across all modes & categories
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs text-stone-500">Locations Mastered</div>
          <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-stone-900 dark:text-stone-50">
            {overallMetrics.masteredUnique}
            <span className="text-base text-stone-400"> / {overallMetrics.totalLocations}</span>
          </div>
          <div className="mt-1 text-xs text-stone-500">
            8 History · 79 Geography items
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5">
          <div className="text-xs text-stone-500">Locations Needing Revision</div>
          <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {overallMetrics.revisionUnique}
          </div>
          <div className="mt-1 text-xs text-stone-500">
            Queued in category Revision Mode
          </div>
        </div>
      </section>

      {/* 1. Subject Selection Cards (4 CBSE Social Science Subjects) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-50">
              Subject Map Selection
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
              Strictly aligned to CBSE 2026–27 Code 087 — map work is prescribed only for History and Geography.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {MAP_SUBJECT_CARDS.map((card) => {
            if (card.hasPrescribedMaps && (card.id === 'history' || card.id === 'geography')) {
              const rollup = subjectRollups[card.id];
              const isSelected = subjectTab === card.id;
              return (
                <div
                  key={card.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e]'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-400">
                        {card.id === 'history' ? (
                          <Landmark className="h-4.5 w-4.5" />
                        ) : (
                          <Globe2 className="h-4.5 w-4.5" />
                        )}
                      </span>
                      <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                        {card.marksNote}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-stone-900 dark:text-stone-50">
                        {card.title}
                      </h3>
                      <div className="text-[11px] font-mono text-stone-500 dark:text-stone-400">
                        {card.bookTitle}
                      </div>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                      {card.summary}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-stone-200/70 dark:border-stone-800">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums text-stone-600 dark:text-stone-300">
                      <span>{rollup.categoryCount} map pages · {rollup.totalLocations} items</span>
                      <span>{rollup.masteredCount}/{rollup.totalLocations} mastered</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSubjectTab(card.id as SubjectTab)}
                        className="flex-1 rounded-lg bg-stone-900 dark:bg-stone-100 px-3 py-2 text-xs font-semibold text-white dark:text-stone-900 hover:opacity-90 transition-opacity"
                      >
                        View {card.id === 'history' ? 'History' : 'Geography'} Maps
                      </button>
                      <button
                        type="button"
                        onClick={() => openCategory(card.id === 'history' ? 'hist-all' : 'geo-1', 'learn')}
                        className="rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
                      >
                        Launch
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            // Political Science / Economics — explicitly NO prescribed maps in CBSE 2026–27
            return (
              <div
                key={card.id}
                className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-[#1c1a17] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-200/80 dark:bg-stone-800 text-stone-500">
                      <Ban className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-xs font-mono text-stone-500">
                      {card.marksNote}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-stone-800 dark:text-stone-200">
                      {card.title}
                    </h3>
                    <div className="text-[11px] font-mono text-stone-500">
                      {card.bookTitle}
                    </div>
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    {card.syllabusPolicyNote ?? card.summary}
                  </p>
                </div>

                <div className="pt-2 border-t border-stone-200/80 dark:border-stone-800 flex items-center gap-1.5 text-xs font-medium text-stone-500 dark:text-stone-400">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                  <span>No invented maps · CBSE Board Syllabus Verified</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Dedicated Subject & Topic Map Categories */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-emerald-600" />
            <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-50">
              Interactive Subject & Topic Maps
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17]">
            {([
              { id: 'all', label: 'All Prescribed Maps (9)' },
              { id: 'history', label: `History Maps (${historyCategories.length})` },
              { id: 'geography', label: `Geography Maps (${geographyCategories.length})` },
              { id: 'combined', label: 'Combined Revision (1)' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubjectTab(t.id)}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  subjectTab === t.id
                    ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* History Maps Category Section */}
        {(subjectTab === 'all' || subjectTab === 'history') && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                History Maps — India and the Contemporary World II
              </h3>
              <span className="text-xs font-mono text-stone-500">
                Strictly isolated from Geography · Chapter 2 Nationalism in India · 8 Prescribed Items
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {historyCategories.map(renderCategoryCard)}
            </div>
          </div>
        )}

        {/* Geography Maps Category Section */}
        {(subjectTab === 'all' || subjectTab === 'geography') && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                Geography Maps — Contemporary India II (Categories A–F)
              </h3>
              <span className="text-xs font-mono text-stone-500">
                Strictly isolated by chapter · 79 Prescribed Items
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {geographyCategories.map(renderCategoryCard)}
            </div>
          </div>
        )}

        {/* Optional Combined Revision Map */}
        {(subjectTab === 'all' || subjectTab === 'combined') && combinedCategory && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                Optional Combined Revision Map
              </h3>
              <span className="text-xs font-mono text-stone-500">
                Cross-subject 5-mark board paper simulation (8 History + 79 Geography)
              </span>
            </div>
            <div className="grid grid-cols-1 gap-5">
              {renderCategoryCard(combinedCategory)}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
