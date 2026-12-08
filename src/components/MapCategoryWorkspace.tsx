import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  Expand,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  MapPin,
  Minimize2,
  PenLine,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import {
  getLocationsForCategory,
  getMapCategoryConfig,
  matchesBlankLabelInput,
} from '../data/mapCategories';
import { SOI_ATTRIBUTION } from '../data/officialIndiaMap';
import { IndiaMapSvg } from '../maps/IndiaMapSvg';
import {
  DifficultyLevel,
  MapCategoryKey,
  MapCategoryStats,
  MapExamMode,
  MapLocationItem,
  QuestionItem,
  SubjectId,
} from '../types';
import { generateNewQuestions } from '../utils/aiGenerator';
import { buildSurveyOfIndiaSvgSheet, triggerSvgDownload } from '../utils/mapSheetExport';
import { shuffleQuestions } from '../utils/questionBank';

export interface MapAttemptCommitPayload {
  categoryKey: MapCategoryKey;
  subject: 'history' | 'geography' | 'mixed';
  mode: MapExamMode;
  score: number;
  total: number;
  correctLocationIds: string[];
  incorrectLocationIds: string[];
  durationSeconds?: number;
  chapterId?: string;
  difficulty?: DifficultyLevel | 'all';
}

interface MapCategoryWorkspaceProps {
  categoryKey: MapCategoryKey;
  stats?: MapCategoryStats;
  initialMode?: MapExamMode;
  onBackToCentre: () => void;
  onCommitAttempt: (payload: MapAttemptCommitPayload) => void;
}

const MODE_OPTIONS: { id: MapExamMode; label: string }[] = [
  { id: 'learn', label: 'Learn Mode' },
  { id: 'practice', label: 'Practice Mode' },
  { id: 'blank', label: 'Blank Map' },
  { id: 'timed', label: 'Timed Test' },
  { id: 'random', label: 'Random Quiz' },
  { id: 'revision', label: 'Revision Mode' },
];

const LEGEND_BY_SUBJECT: Record<'history' | 'geography' | 'mixed', { label: string; swatch: string }[]> = {
  history: [{ label: 'INC Session / Movement Centre', swatch: 'bg-amber-600' }],
  geography: [
    { label: 'Major Dam', swatch: 'bg-sky-600' },
    { label: 'Soil / Crop Region', swatch: 'bg-emerald-700' },
    { label: 'Mine / Oil Field', swatch: 'bg-red-600' },
    { label: 'Thermal / Nuclear', swatch: 'bg-purple-600' },
    { label: 'Industry / STPI', swatch: 'bg-blue-600' },
    { label: 'Port / Airport', swatch: 'bg-teal-700' },
  ],
  mixed: [
    { label: 'History Centre', swatch: 'bg-amber-600' },
    { label: 'Dam', swatch: 'bg-sky-600' },
    { label: 'Soil / Crop', swatch: 'bg-emerald-700' },
    { label: 'Mine / Oil', swatch: 'bg-red-600' },
    { label: 'Power Plant', swatch: 'bg-purple-600' },
    { label: 'Industry / STPI', swatch: 'bg-blue-600' },
    { label: 'Port / Airport', swatch: 'bg-teal-700' },
  ],
};

function formatTimer(seconds: number): string {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const MapCategoryWorkspace: React.FC<MapCategoryWorkspaceProps> = ({
  categoryKey,
  stats,
  initialMode = 'learn',
  onBackToCentre,
  onCommitAttempt,
}) => {
  const config = useMemo(() => getMapCategoryConfig(categoryKey), [categoryKey]);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [subLayerId, setSubLayerId] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');
  const [mode, setMode] = useState<MapExamMode>(initialMode);

  // Map Layers & Controls
  const [showMarkers, setShowMarkers] = useState(true);
  const [showLabels, setShowLabels] = useState(initialMode === 'learn');
  const [showAnswersOverlay, setShowAnswersOverlay] = useState(false);
  const [showStateBoundaries, setShowStateBoundaries] = useState(true);
  const [showRivers, setShowRivers] = useState(categoryKey === 'geo-3');
  const [showGraticule, setShowGraticule] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [printVariant, setPrintVariant] = useState<'current' | 'blank'>('current');

  // Search & Map Focus
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLoc, setSelectedLoc] = useState<MapLocationItem | null>(null);
  const [focusTarget, setFocusTarget] = useState<{ id: string; nonce: number } | null>(null);
  const [resetViewNonce, setResetViewNonce] = useState(0);

  // Practice / Timed / Random / Revision Session State
  const [quizPool, setQuizPool] = useState<MapLocationItem[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [pickedLocId, setPickedLocId] = useState<string | null>(null);
  const [quizFinished, setQuizFinished] = useState(false);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [sessionCorrectIds, setSessionCorrectIds] = useState<string[]>([]);
  const [sessionIncorrectIds, setSessionIncorrectIds] = useState<string[]>([]);
  const [timeLeftSec, setTimeLeftSec] = useState(0);
  const [initialTimerSec, setInitialTimerSec] = useState(0);
  const [practiceStyle, setPracticeStyle] = useState<'click-map' | 'mcq-pin'>('click-map');

  // Blank Map Self-Labelling State
  const [blankPinPool, setBlankPinPool] = useState<MapLocationItem[]>([]);
  const [blankInputs, setBlankInputs] = useState<Record<string, string>>({});
  const [blankChecked, setBlankChecked] = useState(false);
  const [blankResults, setBlankResults] = useState<Record<string, boolean>>({});
  const [activeBlankPinId, setActiveBlankPinId] = useState<string | null>(null);

  // Optional AI Map Questions Drawer inside Workspace
  const [showAiDrawer, setShowAiDrawer] = useState(false);
  const [aiQuestions, setAiQuestions] = useState<QuestionItem[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiAnswers, setAiAnswers] = useState<Record<string, number>>({});
  const [aiRevealed, setAiRevealed] = useState<Record<string, boolean>>({});

  // All locations in this category (before sub-layer & difficulty)
  const categoryAllLocations = useMemo(() => config.getLocations(), [config]);

  const activeLocations = useMemo(() => {
    const subScoped = getLocationsForCategory(categoryKey, subLayerId);
    if (difficultyFilter === 'all') return subScoped;
    const filtered = subScoped.filter((l) => l.difficulty === difficultyFilter);
    return filtered.length > 0 ? filtered : subScoped;
  }, [categoryKey, subLayerId, difficultyFilter]);

  const revisionCandidates = useMemo(() => {
    const revSet = new Set(stats?.revisionLocationIds ?? []);
    return categoryAllLocations.filter((l) => revSet.has(l.id));
  }, [categoryAllLocations, stats?.revisionLocationIds]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return activeLocations
      .filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.state.toLowerCase().includes(q) ||
          l.category.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [searchQuery, activeLocations]);

  // Reset workspace defaults when switching categoryKey or initialMode on mount
  useEffect(() => {
    setSubLayerId('all');
    setDifficultyFilter('all');
    setShowMarkers(true);
    setShowAnswersOverlay(false);
    setShowRivers(categoryKey === 'geo-3');
    setRevealedIds([]);
    setSearchQuery('');
    const allLocs = config.getLocations();
    const initial = allLocs[0] ?? null;
    setSelectedLoc(initial);
    setResetViewNonce((n) => n + 1);

    if (initialMode === 'blank') {
      const pool = shuffleQuestions(allLocs).slice(0, Math.min(10, allLocs.length));
      setBlankPinPool(pool);
      setBlankInputs({});
      setBlankChecked(false);
      setBlankResults({});
      setActiveBlankPinId(pool[0]?.id ?? null);
      setShowLabels(false);
      setMode('blank');
    } else if (initialMode === 'practice' || initialMode === 'timed' || initialMode === 'random' || initialMode === 'revision') {
      const revSet = new Set(stats?.revisionLocationIds ?? []);
      const sourcePool = initialMode === 'revision' ? allLocs.filter((l) => revSet.has(l.id)) : allLocs;
      const limit =
        initialMode === 'timed'
          ? Math.min(8, sourcePool.length)
          : initialMode === 'random'
            ? Math.min(6, sourcePool.length)
            : Math.min(10, sourcePool.length);
      const pool = shuffleQuestions(sourcePool).slice(0, limit);
      setQuizPool(pool);
      setQuizIdx(0);
      setQuizScore(0);
      setPickedLocId(null);
      setQuizFinished(false);
      setSessionCorrectIds([]);
      setSessionIncorrectIds([]);
      setShowLabels(false);
      if (initialMode === 'timed') {
        const totalSecs = Math.max(120, pool.length * 45);
        setInitialTimerSec(totalSecs);
        setTimeLeftSec(totalSecs);
      }
      setMode(initialMode);
    } else {
      setShowLabels(true);
      setMode('learn');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryKey, initialMode, config]);

  // Ensure selectedLoc remains valid
  useEffect(() => {
    if (mode === 'learn' && activeLocations.length > 0) {
      if (!selectedLoc || !activeLocations.some((l) => l.id === selectedLoc.id)) {
        setSelectedLoc(activeLocations[0]);
      }
    }
  }, [activeLocations, mode, selectedLoc]);

  // Sync browser fullscreen events
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        // Only exit if native fullscreen ended via Esc
        setIsFullscreen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  const toggleFullscreen = async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (workspaceRef.current && workspaceRef.current.requestFullscreen) {
          await workspaceRef.current.requestFullscreen();
        }
      } catch {
        // Fallback CSS fixed overlay stays active cleanly in iframes
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore
      }
    }
  };

  // Timed Test countdown
  useEffect(() => {
    if (mode !== 'timed' || quizFinished || quizPool.length === 0) return;
    const id = window.setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          // Mark remaining unanswered locations as incorrect on timeout
          const answeredSet = new Set([...sessionCorrectIds, ...sessionIncorrectIds]);
          const remainingWrong = quizPool.filter((l) => !answeredSet.has(l.id)).map((l) => l.id);
          const finalWrong = Array.from(new Set([...sessionIncorrectIds, ...remainingWrong]));
          setQuizFinished(true);
          setRevealedIds(quizPool.map((l) => l.id));
          onCommitAttempt({
            categoryKey,
            subject: config.subject,
            mode: 'timed',
            score: sessionCorrectIds.length,
            total: quizPool.length,
            correctLocationIds: sessionCorrectIds,
            incorrectLocationIds: finalWrong,
            durationSeconds: initialTimerSec,
            chapterId: config.chapterId,
            difficulty: difficultyFilter,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    mode,
    quizFinished,
    quizPool,
    sessionCorrectIds,
    sessionIncorrectIds,
    onCommitAttempt,
    categoryKey,
    config.subject,
    config.chapterId,
    initialTimerSec,
    difficultyFilter,
  ]);

  const startQuizDrill = (targetMode: 'practice' | 'timed' | 'random' | 'revision') => {
    let sourcePool = activeLocations;
    if (targetMode === 'revision') {
      sourcePool = revisionCandidates;
    }

    const limit =
      targetMode === 'timed'
        ? Math.min(8, sourcePool.length)
        : targetMode === 'random'
          ? Math.min(6, sourcePool.length)
          : Math.min(10, sourcePool.length);

    const pool = shuffleQuestions(sourcePool).slice(0, limit);
    setQuizPool(pool);
    setQuizIdx(0);
    setQuizScore(0);
    setPickedLocId(null);
    setQuizFinished(false);
    setRevealedIds([]);
    setSessionCorrectIds([]);
    setSessionIncorrectIds([]);
    setShowMarkers(true);
    setShowLabels(false);
    setShowAnswersOverlay(false);

    if (targetMode === 'timed') {
      const totalSecs = Math.max(120, pool.length * 45);
      setInitialTimerSec(totalSecs);
      setTimeLeftSec(totalSecs);
    }
    setMode(targetMode);
  };

  const startBlankMapMode = () => {
    const pool = shuffleQuestions(activeLocations).slice(0, Math.min(10, activeLocations.length));
    setBlankPinPool(pool);
    setBlankInputs({});
    setBlankChecked(false);
    setBlankResults({});
    setActiveBlankPinId(pool[0]?.id ?? null);
    setRevealedIds([]);
    setShowMarkers(true);
    setShowLabels(false);
    setShowAnswersOverlay(false);
    setMode('blank');
  };

  const handleModeSwitch = (nextMode: MapExamMode) => {
    if (nextMode === 'learn') {
      setMode('learn');
      setShowMarkers(true);
      setShowLabels(true);
      setShowAnswersOverlay(false);
      setRevealedIds([]);
    } else if (nextMode === 'blank') {
      startBlankMapMode();
    } else {
      startQuizDrill(nextMode);
    }
  };

  const handleResetMap = () => {
    setSearchQuery('');
    setRevealedIds([]);
    setShowAnswersOverlay(false);
    setShowMarkers(true);
    setShowStateBoundaries(true);
    setShowGraticule(true);
    setResetViewNonce((n) => n + 1);
    if (mode === 'learn') {
      setShowLabels(true);
      setSelectedLoc(activeLocations[0] ?? null);
    } else if (mode === 'blank') {
      startBlankMapMode();
    } else {
      startQuizDrill(mode);
    }
  };

  const handleSelectSearchResult = (loc: MapLocationItem) => {
    setSelectedLoc(loc);
    setFocusTarget({ id: loc.id, nonce: Date.now() });
    setSearchQuery('');
    if (mode === 'learn') {
      setShowMarkers(true);
    }
  };

  const currentQuizTarget = quizPool[quizIdx];

  const identifyOptions = useMemo(() => {
    if (!currentQuizTarget) return [];
    const pool =
      categoryAllLocations.filter((l) => l.id !== currentQuizTarget.id).length >= 3
        ? categoryAllLocations
        : activeLocations;
    const others = shuffleQuestions(pool.filter((m) => m.id !== currentQuizTarget.id)).slice(0, 3);
    return shuffleQuestions([currentQuizTarget, ...others], currentQuizTarget.name.length * 13 + quizIdx);
  }, [currentQuizTarget, categoryAllLocations, activeLocations, quizIdx]);

  const handleSubmitQuizAnswer = (chosenId: string) => {
    if (pickedLocId || !currentQuizTarget || quizFinished) return;
    const chosenLoc = mapLocationsForSvg.find((l) => l.id === chosenId) ?? categoryAllLocations.find((l) => l.id === chosenId);
    const isCoLocatedSameDot =
      practiceStyle === 'click-map' &&
      chosenLoc !== undefined &&
      Math.hypot(chosenLoc.x - currentQuizTarget.x, chosenLoc.y - currentQuizTarget.y) <= 2.5;

    const resolvedChosenId = isCoLocatedSameDot ? currentQuizTarget.id : chosenId;
    setPickedLocId(resolvedChosenId);
    setRevealedIds([currentQuizTarget.id]);
    if (resolvedChosenId === currentQuizTarget.id) {
      setQuizScore((s) => s + 1);
      setSessionCorrectIds((prev) => Array.from(new Set([...prev, currentQuizTarget.id])));
    } else {
      setSessionIncorrectIds((prev) => Array.from(new Set([...prev, currentQuizTarget.id])));
    }
  };

  const handleRevealQuizAnswer = () => {
    if (!currentQuizTarget || pickedLocId) return;
    setPickedLocId('__REVEALED__');
    setRevealedIds([currentQuizTarget.id]);
    setSessionIncorrectIds((prev) => Array.from(new Set([...prev, currentQuizTarget.id])));
  };

  const handleNextQuizPrompt = () => {
    if (quizIdx + 1 >= quizPool.length) {
      setQuizFinished(true);
      setRevealedIds(quizPool.map((l) => l.id));
      if (mode !== 'learn' && mode !== 'blank') {
        onCommitAttempt({
          categoryKey,
          subject: config.subject,
          mode,
          score: quizScore,
          total: quizPool.length,
          correctLocationIds: sessionCorrectIds,
          incorrectLocationIds: sessionIncorrectIds,
          durationSeconds: mode === 'timed' ? Math.max(1, initialTimerSec - timeLeftSec) : undefined,
          chapterId: config.chapterId,
          difficulty: difficultyFilter,
        });
      }
    } else {
      setQuizIdx((i) => i + 1);
      setPickedLocId(null);
      setRevealedIds([]);
    }
  };

  const handleCheckBlankLabels = () => {
    if (blankChecked || blankPinPool.length === 0) return;
    const resMap: Record<string, boolean> = {};
    const correctIds: string[] = [];
    const incorrectIds: string[] = [];

    for (const loc of blankPinPool) {
      const ok = matchesBlankLabelInput(blankInputs[loc.id] ?? '', loc);
      resMap[loc.id] = ok;
      if (ok) correctIds.push(loc.id);
      else incorrectIds.push(loc.id);
    }

    setBlankResults(resMap);
    setBlankChecked(true);
    setRevealedIds(blankPinPool.map((l) => l.id));

    onCommitAttempt({
      categoryKey,
      subject: config.subject,
      mode: 'blank',
      score: correctIds.length,
      total: blankPinPool.length,
      correctLocationIds: correctIds,
      incorrectLocationIds: incorrectIds,
      chapterId: config.chapterId,
      difficulty: difficultyFilter,
    });
  };

  const blankMarkerTags = useMemo(() => {
    if (mode === 'blank') {
      const tags: Record<string, string> = {};
      blankPinPool.forEach((loc, idx) => {
        tags[loc.id] = idx < 26 ? String.fromCharCode(65 + idx) : String(idx + 1);
      });
      return tags;
    }
    return undefined;
  }, [mode, blankPinPool]);

  const mapLocationsForSvg = useMemo(() => {
    if (mode === 'blank') return blankPinPool;
    if ((mode === 'practice' || mode === 'random') && practiceStyle === 'mcq-pin') {
      return currentQuizTarget ? [currentQuizTarget] : [];
    }
    if ((mode === 'practice' || mode === 'timed' || mode === 'random' || mode === 'revision') && quizPool.length > 0) {
      return activeLocations;
    }
    return activeLocations;
  }, [mode, blankPinPool, practiceStyle, currentQuizTarget, quizPool.length, activeLocations]);

  const toggleShowAnswers = () => {
    if (mode === 'learn') {
      const next = !showAnswersOverlay;
      setShowAnswersOverlay(next);
      setShowLabels(next);
      return;
    }
    if (mode === 'blank') {
      const next = !showAnswersOverlay;
      setShowAnswersOverlay(next);
      setRevealedIds(next ? blankPinPool.map((l) => l.id) : []);
      return;
    }
    if (!quizFinished && currentQuizTarget && !pickedLocId) {
      handleRevealQuizAnswer();
    }
  };

  const handleDownloadSheet = (variant: 'blank' | 'pinned-blank' | 'labelled') => {
    const locs = mode === 'blank' && blankPinPool.length > 0 ? blankPinPool : activeLocations.slice(0, 18);
    const svgStr = buildSurveyOfIndiaSvgSheet({
      variant,
      title: `${config.sectionCode ?? ''} — ${config.title}`.trim(),
      locations: locs,
      includeStates: showStateBoundaries,
      includeRivers: showRivers,
    });
    const suffix = variant === 'blank' ? 'blank-worksheet' : variant === 'pinned-blank' ? 'pinned-test' : 'answer-key';
    triggerSvgDownload(svgStr, `${categoryKey}-${suffix}.svg`);
  };

  const handlePrintA4 = (variant: 'current' | 'blank') => {
    setPrintVariant(variant);
    window.setTimeout(() => window.print(), 60);
  };

  const handleGenerateAiQuestions = async () => {
    setShowAiDrawer(true);
    setAiLoading(true);
    setAiError(null);
    setAiAnswers({});
    setAiRevealed({});
    try {
      const targetSubject: SubjectId = config.subject === 'history' ? 'history' : 'geography';
      const resp = await generateNewQuestions({
        subject: targetSubject,
        chapterId: config.chapterId,
        topic: config.title,
        difficulty: difficultyFilter === 'all' ? 'medium' : difficultyFilter,
        questionType: 'map-based',
        count: 4,
      });
      setAiQuestions(resp.questions);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to generate map questions.');
    } finally {
      setAiLoading(false);
    }
  };

  const accuracyPct =
    stats && stats.questionsAttempted > 0
      ? Math.round((stats.correctAnswers / stats.questionsAttempted) * 100)
      : 0;
  const masteredCount = stats?.masteredLocationIds.length ?? 0;
  const revisionCount = revisionCandidates.length;

  return (
    <div
      ref={workspaceRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 overflow-y-auto bg-[#FAF8F4] dark:bg-[#141210] p-4 sm:p-6 space-y-5'
          : 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6'
      }
    >
      {/* ================= PRINT-ONLY A4 SURVEY OF INDIA WORKSHEET ================= */}
      <div className="print-only space-y-4">
        <IndiaMapSvg
          locations={
            printVariant === 'blank'
              ? []
              : mode === 'blank' && blankPinPool.length > 0
                ? blankPinPool
                : activeLocations.slice(0, 18)
          }
          showMarkers={printVariant !== 'blank'}
          showLabels={printVariant !== 'blank' && (showLabels || showAnswersOverlay)}
          showStateBoundaries={showStateBoundaries}
          showRivers={showRivers}
          showGraticule={showGraticule}
          showRegions={printVariant !== 'blank'}
          blankMarkerTags={printVariant === 'blank' ? undefined : blankMarkerTags}
          a4Frame={true}
          interactiveControls={false}
          sheetTitle={`${config.sectionCode ?? ''} — ${config.title}`}
        />

        <div className="border-t border-stone-300 pt-3 text-xs space-y-2">
          <div className="font-bold text-stone-900">
            {printVariant === 'blank'
              ? `CBSE 2026–27 Map Practice Worksheet · ${config.title}`
              : `Answer Key · ${config.title}`}
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1">
            {(mode === 'blank' && blankPinPool.length > 0 ? blankPinPool : activeLocations.slice(0, 18)).map(
              (loc, idx) => (
                <div key={`pr-${loc.id}`} className="border-b border-stone-200 py-0.5">
                  {idx + 1}. {printVariant === 'blank' ? loc.examPrompt : `${loc.name} (${loc.state})`}
                </div>
              )
            )}
          </div>
          <div className="text-[10px] font-mono text-stone-600 pt-1">{SOI_ATTRIBUTION}</div>
        </div>
      </div>

      {/* ================= INTERACTIVE WORKSPACE ================= */}
      <div className="no-print space-y-5">
        {/* Top Breadcrumb + Category Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (isFullscreen) toggleFullscreen();
                  onBackToCentre();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Map Practice Centre
              </button>
              <span className="text-stone-300 dark:text-stone-700">·</span>
              <span className="text-xs font-mono text-stone-500 dark:text-stone-400">
                {config.sectionCode} · {config.examRule}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50">
              {config.title}
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 max-w-3xl">
              {config.description}
            </p>
          </div>

          {/* Per-Category Mastery Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] px-3.5 py-2.5">
              <div className="text-[11px] text-stone-500">Accuracy</div>
              <div className="font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {stats && stats.questionsAttempted > 0 ? `${accuracyPct}%` : '—'}
              </div>
            </div>
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] px-3.5 py-2.5">
              <div className="text-[11px] text-stone-500">Mastered</div>
              <div className="font-mono text-lg font-bold tabular-nums text-stone-900 dark:text-stone-100">
                {masteredCount}/{categoryAllLocations.length}
              </div>
            </div>
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] px-3.5 py-2.5">
              <div className="text-[11px] text-stone-500">Needs Revision</div>
              <div className="font-mono text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
                {revisionCount}
              </div>
            </div>
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] px-3.5 py-2.5">
              <div className="text-[11px] text-stone-500">Best Score</div>
              <div className="font-mono text-lg font-bold tabular-nums text-stone-900 dark:text-stone-100">
                {stats && stats.attempts.length > 0 ? `${stats.bestScorePct}%` : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Mode Switcher + Print & Fullscreen Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17]">
            {MODE_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModeSwitch(m.id)}
                className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  mode === m.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-white/70 dark:hover:bg-[#25221e]'
                }`}
              >
                {m.label}
                {m.id === 'revision' && revisionCount > 0 ? ` (${revisionCount})` : ''}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleGenerateAiQuestions}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 px-3 py-1.5 text-xs font-semibold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/40"
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Map Qs
            </button>
            <button
              type="button"
              onClick={() => handlePrintA4('blank')}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Printer className="h-3.5 w-3.5" />
              Print A4
            </button>
            <button
              type="button"
              onClick={() => handleDownloadSheet('blank')}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Download className="h-3.5 w-3.5" />
              Blank Sheet
            </button>
            <button
              type="button"
              onClick={() => handleDownloadSheet('labelled')}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Download className="h-3.5 w-3.5" />
              Answer Key
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Expand className="h-3.5 w-3.5" />}
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </button>
          </div>
        </div>

        {/* Sub-layers, Location Search & Map Controls */}
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Search for Prescribed Location (Learn Mode only to prevent quiz spoilers) */}
            <div className="relative w-full sm:w-80">
              <Search className="h-3.5 w-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                disabled={mode !== 'learn'}
                value={mode === 'learn' ? searchQuery : ''}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  mode === 'learn'
                    ? 'Search prescribed location or state...'
                    : 'Search paused during quiz & revision'
                }
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] pl-8 pr-8 py-1.5 text-xs text-stone-900 dark:text-stone-100 focus:border-emerald-600 focus:outline-none disabled:opacity-60"
              />
              {mode === 'learn' && searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              {mode === 'learn' && searchMatches.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1c1a17] shadow-lg max-h-56 overflow-y-auto">
                  {searchMatches.map((loc) => (
                    <button
                      key={`sr-${loc.id}`}
                      type="button"
                      onClick={() => handleSelectSearchResult(loc)}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-between border-b last:border-b-0 border-stone-100 dark:border-stone-800"
                    >
                      <span className="font-medium text-stone-900 dark:text-stone-100">{loc.name}</span>
                      <span className="font-mono text-[11px] text-stone-500">{loc.state}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Layer & Visibility Toggles */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 mr-1">
                <Layers className="h-3.5 w-3.5" />
                Map Controls:
              </span>
              {mode === 'learn' ? (
                <button
                  type="button"
                  onClick={() => setShowLabels((v) => !v)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                    showLabels
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {showLabels ? 'Hide Labels' : 'Show Labels'}
                </button>
              ) : (
                <span className="px-2 py-1 text-[11px] font-mono text-stone-500 dark:text-stone-400">
                  Markers only (labels hidden)
                </span>
              )}
              {(mode === 'learn' || mode === 'blank' || (!quizFinished && !pickedLocId && currentQuizTarget)) && (
                <button
                  type="button"
                  onClick={toggleShowAnswers}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border ${
                    showAnswersOverlay
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {showAnswersOverlay ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  {mode === 'blank' || mode === 'learn'
                    ? showAnswersOverlay
                      ? 'Hide Answers'
                      : 'Show Answers'
                    : 'Show Answer'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowStateBoundaries((v) => !v)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                  showStateBoundaries
                    ? 'border-stone-800 dark:border-stone-200 bg-stone-800 dark:bg-stone-200 text-white dark:text-stone-900'
                    : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                }`}
              >
                States
              </button>
              <button
                type="button"
                onClick={() => setShowRivers((v) => !v)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                  showRivers
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                }`}
              >
                Rivers
              </button>
              <button
                type="button"
                onClick={() => setShowGraticule((v) => !v)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                  showGraticule
                    ? 'border-stone-800 dark:border-stone-200 bg-stone-800 dark:bg-stone-200 text-white dark:text-stone-900'
                    : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                }`}
              >
                Grid
              </button>
              <button
                type="button"
                onClick={handleResetMap}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Map
              </button>
            </div>
          </div>

          {/* Sub-Layers & Difficulty Filter */}
          {(config.subLayers || activeLocations.length > 3) && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100 dark:border-stone-800">
              {config.subLayers ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {config.subLayers.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        setSubLayerId(sub.id);
                        if (mode !== 'learn') {
                          setMode('learn');
                          setShowLabels(true);
                        }
                      }}
                      className={`whitespace-nowrap px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                        subLayerId === sub.id
                          ? 'border-stone-900 dark:border-stone-100 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                          : 'border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1c1a17] text-stone-600 dark:text-stone-300 hover:border-stone-400'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="text-xs font-mono text-stone-500">
                  {activeLocations.length} prescribed locations in this map layer
                </span>
              )}

              <div className="flex items-center gap-1 rounded-lg bg-stone-100 dark:bg-[#1c1a17] p-0.5">
                {(['all', 'easy', 'medium', 'hard'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficultyFilter(lvl)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold capitalize ${
                      difficultyFilter === lvl
                        ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                        : 'text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    {lvl === 'all' ? 'All Difficulty' : lvl}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Two-Zone Interactive Map Stage + Control Deck */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Map Stage (7 cols) */}
          <div className="lg:col-span-7 space-y-3">
            <IndiaMapSvg
              svgRef={svgRef}
              locations={mapLocationsForSvg}
              selectedId={mode === 'learn' ? selectedLoc?.id : null}
              highlightedId={
                mode === 'blank'
                  ? activeBlankPinId
                  : (mode === 'practice' || mode === 'random') && practiceStyle === 'mcq-pin'
                    ? currentQuizTarget?.id
                    : null
              }
              correctId={pickedLocId && currentQuizTarget ? currentQuizTarget.id : null}
              wrongId={
                pickedLocId &&
                pickedLocId !== '__REVEALED__' &&
                currentQuizTarget &&
                pickedLocId !== currentQuizTarget.id
                  ? pickedLocId
                  : null
              }
              revealedIds={revealedIds}
              showMarkers={showMarkers}
              showLabels={mode === 'learn' && (showLabels || showAnswersOverlay)}
              showSelectedLabel={mode === 'learn'}
              priorityId={
                mode !== 'learn' && mode !== 'blank' && !quizFinished && practiceStyle === 'click-map'
                  ? currentQuizTarget?.id ?? null
                  : null
              }
              showStateBoundaries={showStateBoundaries}
              showRivers={showRivers}
              showGraticule={showGraticule}
              showRegions={true}
              blankMarkerTags={blankMarkerTags}
              isFullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
              focusTarget={focusTarget}
              resetViewNonce={resetViewNonce}
              onSelectLocation={(loc) => {
                if (mode === 'learn') {
                  setSelectedLoc(loc);
                } else if (mode === 'blank') {
                  setActiveBlankPinId(loc.id);
                } else if (!quizFinished) {
                  handleSubmitQuizAnswer(loc.id);
                }
              }}
            />

            {/* Layer Legend */}
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {LEGEND_BY_SUBJECT[config.subject].map((item) => (
                  <span key={item.label} className="inline-flex items-center gap-1.5 text-stone-700 dark:text-stone-300">
                    <span className={`h-2.5 w-2.5 rounded-xs ${item.swatch}`} />
                    {item.label}
                  </span>
                ))}
              </div>
              <span className="font-mono text-[11px] text-stone-500">Survey of India · 1:16M</span>
            </div>
          </div>

          {/* Right Control & Concept / Assessment Deck (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            {showAiDrawer ? (
              <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-mono text-sky-700 dark:text-sky-400">
                      AI Board-Only Map Generator
                    </div>
                    <h2 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                      Original Map Questions
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAiDrawer(false)}
                    className="rounded-lg border border-stone-300 dark:border-stone-700 px-2.5 py-1 text-xs font-semibold"
                  >
                    Close
                  </button>
                </div>

                {aiLoading && (
                  <p className="text-xs text-stone-500 py-4">
                    Generating original CBSE 2026–27 map questions for {config.title}...
                  </p>
                )}
                {aiError && (
                  <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300">
                    {aiError}
                  </div>
                )}
                {!aiLoading && aiQuestions.length > 0 && (
                  <div className="max-h-[500px] overflow-y-auto space-y-3 pr-1">
                    {aiQuestions.map((q, idx) => {
                      const picked = aiAnswers[q.id];
                      const rev = Boolean(aiRevealed[q.id]);
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-3.5 space-y-2"
                        >
                          <div className="text-[11px] font-mono text-stone-500">
                            Q{idx + 1} · {q.difficulty} · {q.marks}M
                          </div>
                          <p className="text-xs font-medium text-stone-900 dark:text-stone-100">{q.prompt}</p>
                          {q.options && q.options.length > 0 ? (
                            <div className="space-y-1">
                              {q.options.map((opt, oi) => {
                                const right = q.correctIndex === oi || opt === q.correctAnswer;
                                let cls = 'border-stone-200 dark:border-stone-700';
                                if (picked !== undefined) {
                                  if (right) cls = 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30';
                                  else if (picked === oi) cls = 'border-red-500 bg-red-50 dark:bg-red-950/30';
                                }
                                return (
                                  <button
                                    key={oi}
                                    type="button"
                                    disabled={picked !== undefined}
                                    onClick={() => setAiAnswers((p) => ({ ...p, [q.id]: oi }))}
                                    className={`w-full text-left rounded-lg border px-2.5 py-1.5 text-xs ${cls}`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAiRevealed((p) => ({ ...p, [q.id]: !p[q.id] }))}
                              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                            >
                              {rev ? 'Hide Answer' : 'Show Answer'}
                            </button>
                          )}
                          {(picked !== undefined || rev) && (
                            <div className="text-xs text-stone-700 dark:text-stone-300 border-t border-stone-200 dark:border-stone-700 pt-2">
                              <strong>Answer:</strong> {q.correctAnswer} — {q.explanation}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : mode === 'learn' ? (
              <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-5">
                {selectedLoc ? (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between text-xs font-mono text-emerald-700 dark:text-emerald-400">
                      <span>
                        {selectedLoc.category} · {selectedLoc.state}
                      </span>
                      <span>{selectedLoc.mapAction}</span>
                    </div>

                    <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-50">
                      {selectedLoc.name}
                    </h2>

                    <div className="text-xs font-mono text-stone-500 dark:text-stone-400">
                      {selectedLoc.lat.toFixed(2)}°N, {selectedLoc.lon.toFixed(2)}°E · Difficulty: {selectedLoc.difficulty}
                      {selectedLoc.yearOrDetail ? ` · ${selectedLoc.yearOrDetail}` : ''}
                    </div>

                    <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                      {selectedLoc.significance}
                    </p>

                    <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-3.5 space-y-1">
                      <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                        CBSE Exam Identification / Locate Prompt
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-stone-800 dark:text-stone-200">
                        {selectedLoc.examPrompt}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-stone-500">Select a pin on the map to inspect its CBSE details.</p>
                )}

                {/* Location Roster with Mastery Status */}
                <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-stone-500 dark:text-stone-400">
                    <span>Locations in This Map ({activeLocations.length})</span>
                    <button
                      type="button"
                      onClick={() => handleModeSwitch('practice')}
                      className="text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      Start Practice →
                    </button>
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                    {activeLocations.map((loc) => {
                      const isMastered = stats?.masteredLocationIds.includes(loc.id);
                      const needsRev = stats?.revisionLocationIds.includes(loc.id);
                      return (
                        <button
                          key={loc.id}
                          type="button"
                          onClick={() => {
                            setSelectedLoc(loc);
                            setFocusTarget({ id: loc.id, nonce: Date.now() });
                          }}
                          className={`w-full text-left rounded-lg px-3 py-2 text-xs transition-colors flex items-center justify-between gap-2 ${
                            selectedLoc?.id === loc.id
                              ? 'bg-emerald-600/10 text-emerald-800 dark:text-emerald-300 font-semibold'
                              : 'hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300'
                          }`}
                        >
                          <span className="truncate">{loc.name}</span>
                          <span className="font-mono text-[11px] shrink-0 text-stone-500">
                            {isMastered ? 'Mastered' : needsRev ? 'Revise' : loc.state}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : mode === 'blank' ? (
              <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                      Blank Map Self-Labelling · {blankPinPool.length} Pins
                    </div>
                    <h2 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                      Label Locations Yourself
                    </h2>
                  </div>
                  <PenLine className="h-5 w-5 text-emerald-600 shrink-0" />
                </div>

                <p className="text-xs text-stone-600 dark:text-stone-300">
                  Match each lettered pin (A, B, C…) on the outline map by typing its city, dam, mine, crop, or port name, then check your labels.
                </p>

                <div className="max-h-[340px] overflow-y-auto space-y-2.5 pr-1">
                  {blankPinPool.map((loc, idx) => {
                    const tag = blankMarkerTags?.[loc.id] ?? String(idx + 1);
                    const ok = blankResults[loc.id];
                    return (
                      <div
                        key={`bl-${loc.id}`}
                        onClick={() => {
                          setActiveBlankPinId(loc.id);
                          setFocusTarget({ id: loc.id, nonce: Date.now() });
                        }}
                        className={`rounded-xl border p-3 space-y-1.5 transition-colors cursor-pointer ${
                          activeBlankPinId === loc.id
                            ? 'border-sky-600 bg-sky-50/40 dark:bg-sky-950/20'
                            : 'border-stone-200 dark:border-stone-700'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="font-bold text-stone-900 dark:text-stone-100">
                            Pin ({tag}) · {loc.category}
                          </span>
                          {(blankChecked || showAnswersOverlay) && (
                            <span className="text-stone-500">{loc.state}</span>
                          )}
                        </div>
                        <input
                          type="text"
                          disabled={blankChecked}
                          value={blankInputs[loc.id] ?? ''}
                          onChange={(e) =>
                            setBlankInputs((prev) => ({ ...prev, [loc.id]: e.target.value }))
                          }
                          placeholder="Type location name..."
                          className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1c1a17] px-3 py-1.5 text-xs text-stone-900 dark:text-stone-100 focus:border-emerald-600 focus:outline-none"
                        />
                        {blankChecked && (
                          <div
                            className={`flex items-center gap-1.5 text-xs font-medium ${
                              ok
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {ok ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                <span>Correct — {loc.name}</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3.5 w-3.5 shrink-0" />
                                <span>Answer: {loc.name}</span>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  {!blankChecked ? (
                    <button
                      type="button"
                      onClick={handleCheckBlankLabels}
                      className="flex-1 rounded-lg bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Check My Labels
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={startBlankMapMode}
                      className="flex-1 rounded-lg bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      New Blank Map Set
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={toggleShowAnswers}
                    className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2.5 text-xs font-semibold text-stone-700 dark:text-stone-200"
                  >
                    {showAnswersOverlay ? 'Hide Key' : 'Answer Key'}
                  </button>
                </div>
              </div>
            ) : mode === 'revision' && revisionCandidates.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-4 text-center">
                <CheckCircle2 className="h-9 w-9 mx-auto text-emerald-600" />
                <h2 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                  Zero Locations Flagged for Revision
                </h2>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
                  Any locations answered incorrectly in Practice, Blank Map, Random Quiz, or Timed Test automatically queue here for targeted revision.
                </p>
                <div className="flex justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('practice')}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Start Practice Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('blank')}
                    className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-semibold"
                  >
                    Blank Map Practice
                  </button>
                </div>
              </div>
            ) : quizFinished ? (
              <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-4 text-center">
                <Trophy className="h-9 w-9 mx-auto text-amber-500" />
                <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                  {mode === 'timed'
                    ? 'Timed Map Test Completed'
                    : mode === 'revision'
                      ? 'Revision Drill Completed'
                      : mode === 'random'
                        ? 'Random Quiz Completed'
                        : 'Practice Session Completed'}
                </div>
                <h2 className="font-display text-3xl font-bold tabular-nums text-stone-900 dark:text-stone-50">
                  {quizScore} / {quizPool.length}
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-300">
                  Accuracy: {Math.round((quizScore / Math.max(1, quizPool.length)) * 100)}%. Mastered and revision lists have been updated.
                </p>
                <div className="flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => startQuizDrill(mode as 'practice' | 'timed' | 'random' | 'revision')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retry {mode}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('learn')}
                    className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-semibold"
                  >
                    Back to Learn Mode
                  </button>
                </div>
              </div>
            ) : currentQuizTarget ? (
              <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-4">
                <div className="flex items-center justify-between text-xs font-mono text-stone-500 dark:text-stone-400">
                  <span>
                    Question {quizIdx + 1} of {quizPool.length}
                  </span>
                  <div className="flex items-center gap-3">
                    {mode === 'timed' && (
                      <span
                        className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                          timeLeftSec <= 45 ? 'text-red-600 dark:text-red-400' : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {formatTimer(timeLeftSec)}
                      </span>
                    )}
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      Score: {quizScore}
                    </span>
                  </div>
                </div>

                {/* Toggle Click-on-Map vs Identify Highlighted Pin in Practice / Random */}
                {(mode === 'practice' || mode === 'random') && (
                  <div className="flex items-center gap-1 rounded-lg bg-stone-100 dark:bg-[#1c1a17] p-1">
                    <button
                      type="button"
                      onClick={() => setPracticeStyle('click-map')}
                      className={`flex-1 py-1.5 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1 ${
                        practiceStyle === 'click-map'
                          ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                          : 'text-stone-500'
                      }`}
                    >
                      <MapPin className="h-3 w-3" />
                      Click on Map
                    </button>
                    <button
                      type="button"
                      onClick={() => setPracticeStyle('mcq-pin')}
                      className={`flex-1 py-1.5 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1 ${
                        practiceStyle === 'mcq-pin'
                          ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                          : 'text-stone-500'
                      }`}
                    >
                      <HelpCircle className="h-3 w-3" />
                      Identify Pin
                    </button>
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                    {(mode === 'practice' || mode === 'random') && practiceStyle === 'mcq-pin'
                      ? 'Identify the highlighted blue marker on the map:'
                      : 'Click the exact matching location marker on the Survey of India map:'}
                  </div>
                  <h2 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                    {(mode === 'practice' || mode === 'random') && practiceStyle === 'mcq-pin'
                      ? `Which ${currentQuizTarget.category.replace(/s$/, '')} is marked on the map?`
                      : currentQuizTarget.examPrompt}
                  </h2>
                  <p className="text-xs font-mono text-stone-500 dark:text-stone-400">
                    {currentQuizTarget.chapterName} · {currentQuizTarget.difficulty}
                    {pickedLocId ? ` · ${currentQuizTarget.state}` : ''}
                  </p>
                </div>

                {(mode === 'practice' || mode === 'random') && practiceStyle === 'mcq-pin' && (
                  <div className="space-y-2">
                    {identifyOptions.map((opt) => {
                      const isPicked = pickedLocId === opt.id;
                      const isRight = opt.id === currentQuizTarget.id;
                      let cls =
                        'border-stone-200 dark:border-stone-700 hover:border-stone-400 text-stone-800 dark:text-stone-200';
                      if (pickedLocId) {
                        if (isRight) cls = 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30';
                        else if (isPicked) cls = 'border-red-500 bg-red-50 dark:bg-red-950/30';
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(pickedLocId)}
                          onClick={() => handleSubmitQuizAnswer(opt.id)}
                          className={`w-full text-left rounded-xl border p-3 text-xs sm:text-sm font-medium flex items-center justify-between ${cls}`}
                        >
                          <span>
                            {opt.name} <span className="text-xs text-stone-500">({opt.state})</span>
                          </span>
                          {pickedLocId && isRight && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                          {pickedLocId && isPicked && !isRight && <XCircle className="h-4 w-4 text-red-500 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {!pickedLocId && (
                  <button
                    type="button"
                    onClick={handleRevealQuizAnswer}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 px-3 py-1.5 text-xs font-semibold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/40"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Show Answer
                  </button>
                )}

                {pickedLocId && (
                  <div className="space-y-3">
                    <div
                      className={`rounded-xl border p-3.5 text-xs sm:text-sm space-y-1 ${
                        pickedLocId === currentQuizTarget.id
                          ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                          : 'border-amber-600/40 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      <div className="font-bold">
                        {pickedLocId === currentQuizTarget.id
                          ? `Correct — ${currentQuizTarget.name} (${currentQuizTarget.state})`
                          : pickedLocId === '__REVEALED__'
                            ? `Answer — ${currentQuizTarget.name} (${currentQuizTarget.state})`
                            : `Incorrect — Correct location is ${currentQuizTarget.name} (${currentQuizTarget.state})`}
                      </div>
                      <p>{currentQuizTarget.significance}</p>
                    </div>

                    <button
                      type="button"
                      onClick={handleNextQuizPrompt}
                      className="w-full rounded-lg bg-stone-900 dark:bg-stone-100 py-2.5 text-xs font-semibold text-white dark:text-stone-900"
                    >
                      {quizIdx + 1 >= quizPool.length ? 'Finish & Save Score' : 'Next Location'}
                    </button>
                  </div>
                )}
              </div>
            ) : null}

            {/* Previous Attempts History Card */}
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-stone-900 dark:text-stone-50">
                  Recent Attempts in {config.title}
                </h3>
                <span className="font-mono text-xs text-stone-500 tabular-nums">
                  {stats?.attempts.length ?? 0} total
                </span>
              </div>

              {!stats || stats.attempts.length === 0 ? (
                <p className="text-xs text-stone-500">
                  Complete Practice Mode, Blank Map, Timed Test, Random Quiz, or Revision Mode to record attempts here.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {stats.attempts.slice(0, 8).map((att, idx) => (
                    <div
                      key={`${att.timestamp}-${idx}`}
                      className="flex items-center justify-between text-xs border-b last:border-b-0 border-stone-100 dark:border-stone-800 py-1.5"
                    >
                      <span className="capitalize font-medium text-stone-700 dark:text-stone-300">
                        {att.mode} Mode · {new Date(att.timestamp).toLocaleDateString()}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {att.score}/{att.total} ({att.percentage}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
