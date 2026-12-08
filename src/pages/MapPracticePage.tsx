import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Compass,
  Download,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  MapPin,
  Printer,
  RotateCcw,
  Shuffle,
  Sparkles,
  Tag,
  Trophy,
  XCircle,
} from 'lucide-react';
import { MAP_LOCATIONS } from '../data/mapData';
import { SOI_ATTRIBUTION } from '../data/officialIndiaMap';
import { IndiaMapSvg } from '../maps/IndiaMapSvg';
import { DifficultyLevel, MapLocationItem, QuestionItem, SubjectId } from '../types';
import { generateNewQuestions } from '../utils/aiGenerator';
import { buildSurveyOfIndiaSvgSheet, triggerSvgDownload } from '../utils/mapSheetExport';
import { shuffleQuestions } from '../utils/questionBank';

interface MapPracticePageProps {
  onRecordMapAttempt: (
    mode: 'history' | 'geography' | 'mixed',
    score: number,
    total: number,
    chapterId?: string,
    difficulty?: DifficultyLevel | 'all'
  ) => void;
}

type MapMode = 'explore' | 'blank' | 'identify' | 'locate' | 'timed' | 'ai-map';

const CHAPTER_FILTERS: { id: string; subject: 'history' | 'geography'; label: string }[] = [
  { id: 'hist-2', subject: 'history', label: 'His Ch 2 · Nationalism in India' },
  { id: 'geo-1', subject: 'geography', label: 'Geo Ch 1 · Major Soil Types' },
  { id: 'geo-3', subject: 'geography', label: 'Geo Ch 3 · Major Dams' },
  { id: 'geo-4', subject: 'geography', label: 'Geo Ch 4 · Rice, Wheat & Crops' },
  { id: 'geo-5', subject: 'geography', label: 'Geo Ch 5 · Mines, Oil & Power' },
  { id: 'geo-6', subject: 'geography', label: 'Geo Ch 6 · Cotton, Steel & STPI' },
  { id: 'geo-7', subject: 'geography', label: 'Geo Ch 7 · Sea Ports & Airports' },
];

const LEGEND_ITEMS = [
  { label: 'History Centre', swatch: 'bg-amber-600' },
  { label: 'Major Dam', swatch: 'bg-sky-600' },
  { label: 'Soil / Crop Area', swatch: 'bg-emerald-700' },
  { label: 'Mine / Oil Field', swatch: 'bg-red-600' },
  { label: 'Thermal / Nuclear', swatch: 'bg-purple-600' },
  { label: 'Industry / STPI', swatch: 'bg-blue-600' },
  { label: 'Sea Port', swatch: 'bg-teal-700' },
  { label: 'Intl Airport', swatch: 'bg-pink-700' },
];

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MapPracticePage: React.FC<MapPracticePageProps> = ({ onRecordMapAttempt }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Filters & Layer State
  const [subjectFilter, setSubjectFilter] = useState<'history' | 'geography' | 'mixed'>('history');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');

  const [mode, setMode] = useState<MapMode>('explore');
  const [selectedLoc, setSelectedLoc] = useState<MapLocationItem | null>(MAP_LOCATIONS[0]);
  const [showMarkers, setShowMarkers] = useState(true);
  const [showAllLabels, setShowAllLabels] = useState(true);
  const [showStateBoundaries, setShowStateBoundaries] = useState(true);
  const [showRivers, setShowRivers] = useState(false);
  const [showGraticule, setShowGraticule] = useState(true);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [printVariant, setPrintVariant] = useState<'current' | 'blank'>('current');

  // Quiz / Exam State
  const [quizPool, setQuizPool] = useState<MapLocationItem[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [pickedLocId, setPickedLocId] = useState<string | null>(null);
  const [quizFinished, setQuizFinished] = useState(false);
  const [timeLeftSec, setTimeLeftSec] = useState<number>(0);

  // AI Map Questions State
  const [aiQuestions, setAiQuestions] = useState<QuestionItem[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiAnswers, setAiAnswers] = useState<Record<string, string | number>>({});
  const [aiRevealed, setAiRevealed] = useState<Record<string, boolean>>({});
  const [aiMapHighlightId, setAiMapHighlightId] = useState<string | null>(null);

  const subjectLocations = useMemo(() => {
    return MAP_LOCATIONS.filter((m) => (subjectFilter === 'mixed' ? true : m.subject === subjectFilter));
  }, [subjectFilter]);

  const chapterLocations = useMemo(() => {
    if (chapterFilter === 'all') return subjectLocations;
    return subjectLocations.filter((m) => m.chapterId === chapterFilter);
  }, [subjectLocations, chapterFilter]);

  const categories = useMemo(() => {
    const set = new Set(chapterLocations.map((m) => m.category));
    return ['all', ...Array.from(set)];
  }, [chapterLocations]);

  const filteredLocations = useMemo(() => {
    return chapterLocations.filter((m) => {
      if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
      if (difficultyFilter !== 'all' && m.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [chapterLocations, categoryFilter, difficultyFilter]);

  // Ensure selectedLoc remains valid when filters tighten
  useEffect(() => {
    if (mode === 'explore' && filteredLocations.length > 0) {
      if (!selectedLoc || !filteredLocations.some((l) => l.id === selectedLoc.id)) {
        setSelectedLoc(filteredLocations[0]);
      }
    }
  }, [filteredLocations, mode, selectedLoc]);

  // Countdown timer for Timed Map Examination
  useEffect(() => {
    if (mode !== 'timed' || quizFinished || quizPool.length === 0) return;
    const id = window.setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setQuizFinished(true);
          onRecordMapAttempt(
            subjectFilter,
            quizScore,
            quizPool.length,
            chapterFilter === 'all' ? undefined : chapterFilter,
            difficultyFilter
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, quizFinished, quizPool.length, onRecordMapAttempt, subjectFilter, quizScore, chapterFilter, difficultyFilter]);

  const availableChapterTabs = useMemo(() => {
    return CHAPTER_FILTERS.filter((c) => (subjectFilter === 'mixed' ? true : c.subject === subjectFilter));
  }, [subjectFilter]);

  // Assign A, B, C... letter pins when in Blank Map Challenge or Pinned Sheet mode
  const blankMarkerTags = useMemo(() => {
    if (mode !== 'blank' && mode !== 'identify') return undefined;
    const source = mode === 'blank' ? quizPool : filteredLocations;
    const tags: Record<string, string> = {};
    source.forEach((loc, idx) => {
      tags[loc.id] = idx < 26 ? String.fromCharCode(65 + idx) : String(idx + 1);
    });
    return tags;
  }, [mode, quizPool, filteredLocations]);

  const startQuizMode = (targetMode: 'blank' | 'identify' | 'locate' | 'timed', customPool?: MapLocationItem[]) => {
    const basePool =
      customPool && customPool.length > 0
        ? customPool
        : filteredLocations.length > 0
          ? filteredLocations
          : chapterLocations.length > 0
            ? chapterLocations
            : subjectLocations;

    const desiredCount =
      targetMode === 'timed'
        ? Math.min(8, basePool.length)
        : targetMode === 'blank'
          ? Math.min(8, basePool.length)
          : Math.min(10, basePool.length);

    const pool = shuffleQuestions(basePool).slice(0, desiredCount);
    setQuizPool(pool);
    setQuizIdx(0);
    setQuizScore(0);
    setPickedLocId(null);
    setQuizFinished(false);
    setRevealedIds([]);
    setShowMarkers(true);
    setShowAllLabels(false);
    if (targetMode === 'timed') {
      setTimeLeftSec(Math.max(240, pool.length * 60));
    }
    setMode(targetMode);
  };

  const handleResetMap = () => {
    setCategoryFilter('all');
    setDifficultyFilter('all');
    setRevealedIds([]);
    setPickedLocId(null);
    setShowMarkers(true);
    setShowStateBoundaries(true);
    setShowGraticule(true);
    if (mode === 'explore') {
      setShowAllLabels(true);
      setSelectedLoc(chapterLocations[0] ?? subjectLocations[0] ?? null);
    } else if (mode === 'blank' || mode === 'identify' || mode === 'locate' || mode === 'timed') {
      startQuizMode(mode);
    }
  };

  const currentQuizTarget = quizPool[quizIdx];

  const identifyOptions = useMemo(() => {
    if (!currentQuizTarget) return [];
    const candidatePool =
      chapterLocations.filter((m) => m.id !== currentQuizTarget.id).length >= 3
        ? chapterLocations
        : subjectLocations.length >= 4
          ? subjectLocations
          : MAP_LOCATIONS;
    const others = shuffleQuestions(
      candidatePool.filter((m) => m.id !== currentQuizTarget.id)
    ).slice(0, 3);
    return shuffleQuestions([currentQuizTarget, ...others], currentQuizTarget.name.length * 19 + quizIdx);
  }, [currentQuizTarget, chapterLocations, subjectLocations, quizIdx]);

  const handleAnswerChoice = (chosenId: string) => {
    if (pickedLocId || !currentQuizTarget || quizFinished) return;
    setPickedLocId(chosenId);
    setRevealedIds((prev) => Array.from(new Set([...prev, currentQuizTarget.id])));
    if (chosenId === currentQuizTarget.id) {
      setQuizScore((s) => s + 1);
    }
  };

  const handleRevealCurrentAnswer = () => {
    if (!currentQuizTarget || pickedLocId) return;
    // Mark as revealed (incorrect / skipped for scoring integrity)
    setPickedLocId('__REVEALED__');
    setRevealedIds((prev) => Array.from(new Set([...prev, currentQuizTarget.id])));
  };

  const handleNextQuiz = () => {
    if (quizIdx + 1 >= quizPool.length) {
      setQuizFinished(true);
      onRecordMapAttempt(
        subjectFilter,
        quizScore,
        quizPool.length,
        chapterFilter === 'all' ? undefined : chapterFilter,
        difficultyFilter
      );
    } else {
      setQuizIdx((i) => i + 1);
      setPickedLocId(null);
    }
  };

  const handleRandomLocationExplore = () => {
    const pool = filteredLocations.length > 0 ? filteredLocations : subjectLocations;
    if (pool.length === 0) return;
    const others = pool.filter((l) => l.id !== selectedLoc?.id);
    const pick = others.length > 0 ? others[Math.floor(Math.random() * others.length)] : pool[0];
    setSelectedLoc(pick);
  };

  const handleDownloadSheet = (variant: 'blank' | 'pinned-blank' | 'labelled') => {
    const scopeLocations =
      mode === 'blank' && quizPool.length > 0 ? quizPool : filteredLocations.slice(0, 18);
    const titleLabel =
      chapterFilter !== 'all'
        ? CHAPTER_FILTERS.find((c) => c.id === chapterFilter)?.label || 'CBSE Class 10 Map Sheet'
        : subjectFilter === 'history'
          ? 'HISTORY — NATIONALISM IN INDIA (MAP WORK)'
          : subjectFilter === 'geography'
            ? 'GEOGRAPHY — CONTEMPORARY INDIA II (MAP WORK)'
            : 'CBSE CLASS 10 SOCIAL SCIENCE — COMBINED MAP WORK';

    const svgStr = buildSurveyOfIndiaSvgSheet({
      variant,
      title: titleLabel,
      locations: scopeLocations,
      includeStates: showStateBoundaries,
      includeRivers: showRivers,
    });
    const suffix = variant === 'blank' ? 'blank-outline' : variant === 'pinned-blank' ? 'pinned-test' : 'answer-key';
    triggerSvgDownload(svgStr, `survey-of-india-cbse10-${suffix}.svg`);
  };

  const handlePrintA4 = (variant: 'current' | 'blank') => {
    setPrintVariant(variant);
    window.setTimeout(() => window.print(), 60);
  };

  const handleGenerateAiMapQuestions = async () => {
    setMode('ai-map');
    setAiLoading(true);
    setAiError(null);
    setAiAnswers({});
    setAiRevealed({});
    setAiMapHighlightId(null);
    try {
      const targetChapter =
        chapterFilter !== 'all'
          ? chapterFilter
          : subjectFilter === 'history'
            ? 'hist-2'
            : 'all';
      const aiSubject: SubjectId | 'mixed' =
        targetChapter.startsWith('hist')
          ? 'history'
          : targetChapter.startsWith('geo')
            ? 'geography'
            : subjectFilter === 'mixed'
              ? 'geography'
              : subjectFilter;

      const resp = await generateNewQuestions({
        subject: aiSubject,
        chapterId: targetChapter,
        difficulty: difficultyFilter === 'all' ? 'medium' : difficultyFilter,
        questionType: 'map-based',
        count: 4,
      });
      setAiQuestions(resp.questions);
      // Try matching first mentioned prescribed location on the India map
      if (resp.questions[0]) {
        const text = `${resp.questions[0].prompt} ${resp.questions[0].correctAnswer}`.toLowerCase();
        const match = MAP_LOCATIONS.find((l) => text.includes(l.name.split(' (')[0].toLowerCase()));
        if (match) setAiMapHighlightId(match.id);
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate AI map questions.');
    } finally {
      setAiLoading(false);
    }
  };

  const mapDisplayLocations = useMemo(() => {
    if (mode === 'blank' && quizPool.length > 0) return quizPool;
    if ((mode === 'identify' || mode === 'locate' || mode === 'timed') && quizPool.length > 0) {
      // Keep chapter/category context pins visible in locate/timed so student actually chooses on map
      return mode === 'identify'
        ? [currentQuizTarget].filter((x): x is MapLocationItem => Boolean(x))
        : filteredLocations.length >= quizPool.length
          ? filteredLocations
          : quizPool;
    }
    return filteredLocations;
  }, [mode, quizPool, currentQuizTarget, filteredLocations]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* ================= PRINT-ONLY OFFICIAL SURVEY OF INDIA A4 SHEET ================= */}
      <div className="print-only space-y-4">
        <IndiaMapSvg
          locations={
            printVariant === 'blank'
              ? []
              : mode === 'blank' && quizPool.length > 0
                ? quizPool
                : filteredLocations.slice(0, 18)
          }
          showMarkers={printVariant !== 'blank'}
          showLabels={printVariant !== 'blank' && showAllLabels}
          showStateBoundaries={showStateBoundaries}
          showRivers={showRivers}
          showGraticule={showGraticule}
          showRegions={printVariant !== 'blank'}
          blankMarkerTags={printVariant === 'blank' ? undefined : blankMarkerTags}
          a4Frame={true}
          interactiveControls={false}
          sheetTitle={
            printVariant === 'blank'
              ? 'INDIA OUTLINE MAP — STUDENT PRACTICE SHEET (CBSE CLASS X)'
              : 'INDIA MAP WORK — CBSE CLASS X (2026–27)'
          }
        />

        <div className="border-t border-stone-300 pt-3 text-xs space-y-2">
          <div className="font-bold text-stone-900">
            {printVariant === 'blank'
              ? 'Prescribed CBSE 2026–27 Map Practice Checklist'
              : 'Map Worksheet Answer Reference'}
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1">
            {(mode === 'blank' && quizPool.length > 0 ? quizPool : filteredLocations.slice(0, 16)).map(
              (loc, idx) => (
                <div key={`pr-${loc.id}`} className="flex justify-between border-b border-stone-200 py-0.5">
                  <span>
                    {idx + 1}. {printVariant === 'blank' ? loc.examPrompt : `${loc.name} (${loc.state})`}
                  </span>
                </div>
              )
            )}
          </div>
          <div className="text-[10px] font-mono text-stone-600 pt-1">{SOI_ATTRIBUTION}</div>
        </div>
      </div>

      {/* ================= INTERACTIVE WEB LAB (HIDDEN DURING A4 PRINT) ================= */}
      <div className="no-print space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
          <div className="space-y-1.5">
            <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
              Official Survey of India 1:16M Map · CBSE Class 10 2026–27 Board Syllabus Only (5 Marks)
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
              Interactive India Map Practice Lab
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-300 max-w-2xl">
              Authentic Survey of India state, UT, coastline, and river boundaries calibrated to CBSE’s verified 76 prescribed History and Geography map items.
            </p>
          </div>

          {/* Subject Switcher */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17] shrink-0">
            {([
              { id: 'history', label: `History (${MAP_LOCATIONS.filter((m) => m.subject === 'history').length})` },
              { id: 'geography', label: `Geography (${MAP_LOCATIONS.filter((m) => m.subject === 'geography').length})` },
              { id: 'mixed', label: `All Board Maps (${MAP_LOCATIONS.length})` },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSubjectFilter(tab.id);
                  setChapterFilter('all');
                  setCategoryFilter('all');
                  setRevealedIds([]);
                  setMode('explore');
                  const first = MAP_LOCATIONS.find((m) => (tab.id === 'mixed' ? true : m.subject === tab.id)) ?? null;
                  setSelectedLoc(first);
                }}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  subjectFilter === tab.id
                    ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode Selector & Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('explore');
                setShowMarkers(true);
              }}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold border transition-colors ${
                mode === 'explore'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              Labelled Revision
            </button>

            <button
              type="button"
              onClick={() => startQuizMode('blank')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold border transition-colors ${
                mode === 'blank'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
              Blank Map Challenge
            </button>

            <button
              type="button"
              onClick={() => startQuizMode('identify')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold border transition-colors ${
                mode === 'identify'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Random ID Quiz
            </button>

            <button
              type="button"
              onClick={() => startQuizMode('locate')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold border transition-colors ${
                mode === 'locate'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              Click-to-Locate
            </button>

            <button
              type="button"
              onClick={() => startQuizMode('timed')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold border transition-colors ${
                mode === 'timed'
                  ? 'border-amber-600 bg-amber-600 text-white'
                  : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Timed Map Exam
            </button>

            <button
              type="button"
              onClick={handleGenerateAiMapQuestions}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold border transition-colors ${
                mode === 'ai-map'
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-sky-300 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/40'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Map Questions
            </button>
          </div>

          {/* Print & Download Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handlePrintA4('blank')}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Printer className="h-3.5 w-3.5" />
              Print A4 Blank
            </button>
            <button
              type="button"
              onClick={() => handlePrintA4('current')}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Printer className="h-3.5 w-3.5" />
              Print A4 Key
            </button>
            <button
              type="button"
              onClick={() => handleDownloadSheet('blank')}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Download className="h-3.5 w-3.5" />
              Blank Sheet
            </button>
            <button
              type="button"
              onClick={() => handleDownloadSheet('pinned-blank')}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Download className="h-3.5 w-3.5" />
              Test Sheet
            </button>
            <button
              type="button"
              onClick={() => handleDownloadSheet('labelled')}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Download className="h-3.5 w-3.5" />
              Answer Key
            </button>
          </div>
        </div>

        {/* Chapter, Difficulty & Layer Controls Bar */}
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                Chapter:
                <select
                  value={chapterFilter}
                  onChange={(e) => {
                    setChapterFilter(e.target.value);
                    setCategoryFilter('all');
                  }}
                  className="ml-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-2.5 py-1.5 text-xs font-medium text-stone-800 dark:text-stone-100"
                >
                  <option value="all">All Prescribed Chapters</option>
                  {availableChapterTabs.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center gap-1 rounded-lg bg-stone-100 dark:bg-[#1c1a17] p-0.5">
                {(['all', 'easy', 'medium', 'hard'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficultyFilter(lvl)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize transition-colors ${
                      difficultyFilter === lvl
                        ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
                    }`}
                  >
                    {lvl === 'all' ? 'All Levels' : lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Map Layer Toggles */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 dark:text-stone-400">
                <Layers className="h-3.5 w-3.5" />
                Layers:
              </span>
              <button
                type="button"
                onClick={() => setShowStateBoundaries((v) => !v)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                  showStateBoundaries
                    ? 'border-stone-800 dark:border-stone-200 bg-stone-800 dark:bg-stone-200 text-white dark:text-stone-900'
                    : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                }`}
              >
                States & UTs
              </button>
              <button
                type="button"
                onClick={() => setShowRivers((v) => !v)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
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
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                  showGraticule
                    ? 'border-stone-800 dark:border-stone-200 bg-stone-800 dark:bg-stone-200 text-white dark:text-stone-900'
                    : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                }`}
              >
                Grid
              </button>
              <button
                type="button"
                onClick={() => setShowMarkers((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                  showMarkers
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                }`}
              >
                {showMarkers ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                Markers
              </button>
              {mode === 'explore' && (
                <button
                  type="button"
                  onClick={() => setShowAllLabels((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    showAllLabels
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  Labels
                </button>
              )}
              <button
                type="button"
                onClick={handleResetMap}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
          </div>

          {/* Category Filter Strip */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-stone-100 dark:border-stone-800">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  const first = chapterLocations.find((m) => (cat === 'all' ? true : m.category === cat)) ?? null;
                  setSelectedLoc(first);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'border-stone-900 dark:border-stone-100 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                    : 'border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1c1a17] text-stone-600 dark:text-stone-300 hover:border-stone-400'
                }`}
              >
                {cat === 'all' ? `All Categories (${chapterLocations.length})` : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Two-Zone Map Sandbox */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Survey of India Map Stage (7 cols) */}
          <div className="lg:col-span-7 space-y-3">
            <IndiaMapSvg
              svgRef={svgRef}
              locations={mapDisplayLocations}
              selectedId={
                mode === 'explore'
                  ? selectedLoc?.id
                  : mode === 'ai-map'
                    ? aiMapHighlightId
                    : null
              }
              highlightedId={
                mode === 'identify' || mode === 'blank' ? currentQuizTarget?.id : null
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
              showLabels={mode === 'explore' && showAllLabels}
              showStateBoundaries={showStateBoundaries}
              showRivers={showRivers}
              showGraticule={showGraticule}
              showRegions={true}
              blankMarkerTags={blankMarkerTags}
              onSelectLocation={(loc) => {
                if (mode === 'explore' || mode === 'ai-map') {
                  setSelectedLoc(loc);
                  setAiMapHighlightId(loc.id);
                } else if ((mode === 'locate' || mode === 'timed') && !quizFinished) {
                  handleAnswerChoice(loc.id);
                }
              }}
            />

            {/* Cartographic Symbol Legend & Survey of India Attribution */}
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                {LEGEND_ITEMS.map((item) => (
                  <span key={item.label} className="inline-flex items-center gap-1.5 text-stone-700 dark:text-stone-300">
                    <span className={`h-2.5 w-2.5 rounded-xs ${item.swatch}`} />
                    {item.label}
                  </span>
                ))}
              </div>
              <div className="font-mono text-[11px] text-stone-500 dark:text-stone-400">
                Survey of India · 1:16M
              </div>
            </div>
          </div>

          {/* Right Control & Study / Quiz / AI Deck (5 cols) */}
          <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-5">
            {mode === 'explore' ? (
              <>
                {selectedLoc ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                        {selectedLoc.category} · {selectedLoc.state}
                      </div>
                      <button
                        type="button"
                        onClick={handleRandomLocationExplore}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline"
                      >
                        <Shuffle className="h-3 w-3" />
                        Random Item
                      </button>
                    </div>

                    <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-50">
                      {selectedLoc.name}
                    </h2>

                    <div className="text-xs font-mono text-stone-500 dark:text-stone-400">
                      {selectedLoc.chapterName} · {selectedLoc.mapAction} · {selectedLoc.lat.toFixed(2)}°N, {selectedLoc.lon.toFixed(2)}°E
                      {selectedLoc.yearOrDetail ? ` · ${selectedLoc.yearOrDetail}` : ''}
                    </div>

                    <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                      {selectedLoc.significance}
                    </p>

                    <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-4 space-y-1">
                      <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                        Board Examination Map Prompt
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-stone-800 dark:text-stone-200">
                        {selectedLoc.examPrompt}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-stone-500">
                    No locations match the selected filter. Reset filters or choose All Levels.
                  </p>
                )}

                <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-stone-500 dark:text-stone-400">
                    <span>Prescribed CBSE Locations ({filteredLocations.length})</span>
                    <button
                      type="button"
                      onClick={() => startQuizMode('locate', filteredLocations)}
                      className="text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      Quiz This List
                    </button>
                  </div>
                  <div className="max-h-68 overflow-y-auto space-y-1 pr-1">
                    {filteredLocations.map((loc) => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => setSelectedLoc(loc)}
                        className={`w-full text-left rounded-lg px-3 py-2 text-xs transition-colors flex items-center justify-between gap-2 ${
                          selectedLoc?.id === loc.id
                            ? 'bg-emerald-600/10 text-emerald-800 dark:text-emerald-300 font-semibold'
                            : 'hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300'
                        }`}
                      >
                        <span className="truncate">{loc.name}</span>
                        <span className="font-mono text-[11px] text-stone-500 shrink-0">
                          {loc.state} · {loc.difficulty}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : mode === 'ai-map' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono text-sky-700 dark:text-sky-400">
                      AI Original Map Questions · Syllabus Verified
                    </div>
                    <h2 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                      Fresh CBSE Map Questions
                    </h2>
                  </div>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={handleGenerateAiMapQuestions}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {aiLoading ? 'Generating...' : 'Regenerate'}
                  </button>
                </div>

                {aiLoading && (
                  <div className="rounded-xl border border-stone-200 dark:border-stone-700 p-6 text-center text-xs text-stone-500">
                    Generating original board-compliant map questions using CBSE 2026–27 Code 087 rules...
                  </div>
                )}

                {aiError && (
                  <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 text-xs text-red-700 dark:text-red-300">
                    {aiError}
                  </div>
                )}

                {!aiLoading && aiQuestions.length > 0 && (
                  <div className="max-h-[540px] overflow-y-auto space-y-3 pr-1">
                    {aiQuestions.map((q, idx) => {
                      const picked = aiAnswers[q.id];
                      const revealed = Boolean(aiRevealed[q.id]);
                      const matchedLoc = MAP_LOCATIONS.find((l) =>
                        `${q.prompt} ${q.correctAnswer}`.toLowerCase().includes(l.name.split(' (')[0].toLowerCase())
                      );
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between text-[11px] font-mono text-stone-500">
                            <span>
                              Q{idx + 1} · {q.chapterName} · {q.difficulty} · {q.marks}M
                            </span>
                            {matchedLoc && (
                              <button
                                type="button"
                                onClick={() => setAiMapHighlightId(matchedLoc.id)}
                                className="text-sky-700 dark:text-sky-400 font-semibold hover:underline"
                              >
                                Show on Map
                              </button>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm font-medium text-stone-900 dark:text-stone-100">
                            {q.prompt}
                          </p>

                          {q.options && q.options.length > 0 ? (
                            <div className="space-y-1.5">
                              {q.options.map((opt, optIdx) => {
                                const isChosen = picked === optIdx;
                                const isRight = q.correctIndex === optIdx || opt === q.correctAnswer;
                                let cls = 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200';
                                if (picked !== undefined || revealed) {
                                  if (isRight) cls = 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30';
                                  else if (isChosen) cls = 'border-red-500 bg-red-50 dark:bg-red-950/30';
                                }
                                return (
                                  <button
                                    key={optIdx}
                                    type="button"
                                    disabled={picked !== undefined}
                                    onClick={() => setAiAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                                    className={`w-full text-left rounded-lg border px-3 py-2 text-xs font-medium ${cls}`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAiRevealed((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                            >
                              {revealed ? 'Hide Answer & Explanation' : 'Reveal Answer & Marking Scheme'}
                            </button>
                          )}

                          {(picked !== undefined || revealed) && (
                            <div className="rounded-lg bg-white dark:bg-[#25221e] border border-stone-200 dark:border-stone-700 p-3 text-xs space-y-1">
                              <div className="font-bold text-emerald-700 dark:text-emerald-400">
                                Answer: {q.correctAnswer}
                              </div>
                              <p className="text-stone-600 dark:text-stone-300">{q.explanation}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : quizFinished ? (
              <div className="space-y-5 text-center py-6">
                <Trophy className="h-9 w-9 mx-auto text-amber-500" />
                <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                  {mode === 'timed' ? 'Timed Map Examination Completed' : 'Map Practice Drill Completed'}
                </div>
                <h2 className="font-display text-3xl font-bold tabular-nums text-stone-900 dark:text-stone-50">
                  {quizScore} / {quizPool.length}
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-300">
                  Accuracy: {Math.round((quizScore / Math.max(1, quizPool.length)) * 100)}%. Score recorded to your CBSE performance dashboard.
                </p>
                <div className="flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => startQuizMode(mode)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    New Practice Set
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('explore')}
                    className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200"
                  >
                    Back to Revision
                  </button>
                </div>
              </div>
            ) : currentQuizTarget ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between text-xs font-mono text-stone-500 dark:text-stone-400">
                  <span>
                    Question {quizIdx + 1} of {quizPool.length}
                  </span>
                  <div className="flex items-center gap-3">
                    {mode === 'timed' && (
                      <span
                        className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                          timeLeftSec <= 60 ? 'text-red-600 dark:text-red-400' : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {formatTimer(timeLeftSec)}
                      </span>
                    )}
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold tabular-nums">
                      Score: {quizScore}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                    {mode === 'blank'
                      ? `Identify marker (${blankMarkerTags?.[currentQuizTarget.id] ?? quizIdx + 1}) on the blank India map:`
                      : mode === 'identify'
                        ? 'Identify the highlighted location on the India map:'
                        : 'Click the matching marker directly on the India map:'}
                  </div>
                  <h2 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                    {mode === 'identify' || mode === 'blank'
                      ? `Which ${currentQuizTarget.category.replace(/s$/, '')} is marked ${blankMarkerTags?.[currentQuizTarget.id] ? `(${blankMarkerTags[currentQuizTarget.id]})` : 'here'}?`
                      : currentQuizTarget.examPrompt}
                  </h2>
                  <p className="text-xs font-mono text-stone-500 dark:text-stone-400">
                    {currentQuizTarget.chapterName} · Difficulty: {currentQuizTarget.difficulty}
                    {(mode === 'identify' || mode === 'blank') ? ` · ${currentQuizTarget.state}` : ''}
                  </p>
                </div>

                {(mode === 'identify' || mode === 'blank') && (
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
                          onClick={() => handleAnswerChoice(opt.id)}
                          className={`w-full text-left rounded-xl border p-3.5 text-sm font-medium transition-colors flex items-center justify-between ${cls}`}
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

                {(mode === 'locate' || mode === 'timed') && !pickedLocId && (
                  <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-4 text-xs text-stone-600 dark:text-stone-300 space-y-2">
                    <p>Click the exact pin on the Survey of India map to submit your answer. Use + / − zoom controls for clustered cities or mines.</p>
                  </div>
                )}

                {!pickedLocId && (
                  <button
                    type="button"
                    onClick={handleRevealCurrentAnswer}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Reveal Answer on Map
                  </button>
                )}

                {pickedLocId && (
                  <div className="space-y-3">
                    <div
                      className={`rounded-xl border p-4 text-xs sm:text-sm space-y-1 ${
                        pickedLocId === currentQuizTarget.id
                          ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                          : 'border-amber-600/40 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      <div className="font-bold">
                        {pickedLocId === currentQuizTarget.id
                          ? `Correct — ${currentQuizTarget.name} (${currentQuizTarget.state})`
                          : pickedLocId === '__REVEALED__'
                            ? `Revealed — ${currentQuizTarget.name} (${currentQuizTarget.state})`
                            : `Incorrect — Correct location is ${currentQuizTarget.name} (${currentQuizTarget.state})`}
                      </div>
                      <p>{currentQuizTarget.significance}</p>
                    </div>

                    <button
                      type="button"
                      onClick={handleNextQuiz}
                      className="w-full rounded-lg bg-stone-900 dark:bg-stone-100 py-2.5 text-xs font-semibold text-white dark:text-stone-900"
                    >
                      {quizIdx + 1 >= quizPool.length ? 'Finish & View Score' : 'Next Map Item'}
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
