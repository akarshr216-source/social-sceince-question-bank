import React, { useMemo, useState } from 'react';
import { CheckCircle2, Compass, Eye, HelpCircle, MapPin, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { MAP_LOCATIONS } from '../data/mapData';
import { IndiaMapSvg } from '../maps/IndiaMapSvg';
import { MapLocationItem } from '../types';
import { shuffleQuestions } from '../utils/questionBank';

interface MapPracticePageProps {
  onRecordMapAttempt: (mode: 'history' | 'geography' | 'mixed', score: number, total: number) => void;
}

type MapMode = 'explore' | 'identify' | 'locate' | 'mock';

export const MapPracticePage: React.FC<MapPracticePageProps> = ({ onRecordMapAttempt }) => {
  const [subjectFilter, setSubjectFilter] = useState<'history' | 'geography' | 'mixed'>('history');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [mode, setMode] = useState<MapMode>('explore');
  const [selectedLoc, setSelectedLoc] = useState<MapLocationItem | null>(MAP_LOCATIONS[0]);
  const [showAllLabels, setShowAllLabels] = useState(true);

  // Quiz / Mock state
  const [quizPool, setQuizPool] = useState<MapLocationItem[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [pickedLocId, setPickedLocId] = useState<string | null>(null);
  const [quizFinished, setQuizFinished] = useState(false);

  const subjectLocations = useMemo(() => {
    return MAP_LOCATIONS.filter((m) => (subjectFilter === 'mixed' ? true : m.subject === subjectFilter));
  }, [subjectFilter]);

  const categories = useMemo(() => {
    const set = new Set(subjectLocations.map((m) => m.category));
    return ['all', ...Array.from(set)];
  }, [subjectLocations]);

  const filteredLocations = useMemo(() => {
    if (categoryFilter === 'all') return subjectLocations;
    return subjectLocations.filter((m) => m.category === categoryFilter);
  }, [subjectLocations, categoryFilter]);

  const startInteractiveDrill = (targetMode: 'identify' | 'locate' | 'mock') => {
    const count = targetMode === 'mock' ? Math.min(8, subjectLocations.length) : Math.min(10, filteredLocations.length);
    const pool = shuffleQuestions(targetMode === 'mock' ? subjectLocations : filteredLocations).slice(0, count);
    setQuizPool(pool);
    setQuizIdx(0);
    setQuizScore(0);
    setPickedLocId(null);
    setQuizFinished(false);
    setMode(targetMode);
  };

  const currentQuizTarget = quizPool[quizIdx];

  const identifyOptions = useMemo(() => {
    if (!currentQuizTarget) return [];
    const others = shuffleQuestions(
      subjectLocations.filter((m) => m.id !== currentQuizTarget.id)
    ).slice(0, 3);
    return shuffleQuestions([currentQuizTarget, ...others], currentQuizTarget.name.length * 17);
  }, [currentQuizTarget, subjectLocations]);

  const handleAnswerChoice = (chosenId: string) => {
    if (pickedLocId || !currentQuizTarget) return;
    setPickedLocId(chosenId);
    if (chosenId === currentQuizTarget.id) {
      setQuizScore((s) => s + 1);
    }
  };

  const handleNextQuiz = () => {
    if (quizIdx + 1 >= quizPool.length) {
      setQuizFinished(true);
      onRecordMapAttempt(subjectFilter, quizScore, quizPool.length);
    } else {
      setQuizIdx((i) => i + 1);
      setPickedLocId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
            Official CBSE 2026–27 Map Work · 5 Marks (Q9 History 2M + Q19 Geography 3M)
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
            Interactive India Map Practice Lab
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 max-w-2xl">
            Practice every prescribed History centre and Geography dam, power plant, steel plant, software park, sea port, and airport on a geographically projected India map.
          </p>
        </div>

        {/* Subject Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17] shrink-0">
          {([
            { id: 'history', label: `History Map (${MAP_LOCATIONS.filter((m) => m.subject === 'history').length})` },
            { id: 'geography', label: `Geography Map (${MAP_LOCATIONS.filter((m) => m.subject === 'geography').length})` },
            { id: 'mixed', label: `Combined (${MAP_LOCATIONS.length})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubjectFilter(tab.id);
                setCategoryFilter('all');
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

      {/* Mode Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('explore')}
            className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold border transition-colors ${
              mode === 'explore'
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Explore & Study
          </button>

          <button
            type="button"
            onClick={() => startInteractiveDrill('identify')}
            className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold border transition-colors ${
              mode === 'identify'
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Identify Highlighted Pin
          </button>

          <button
            type="button"
            onClick={() => startInteractiveDrill('locate')}
            className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold border transition-colors ${
              mode === 'locate'
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            Click-to-Locate on Map
          </button>

          <button
            type="button"
            onClick={() => startInteractiveDrill('mock')}
            className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold border transition-colors ${
              mode === 'mock'
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Map Mock Test
          </button>
        </div>

        {mode === 'explore' && (
          <button
            type="button"
            onClick={() => setShowAllLabels((s) => !s)}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200"
          >
            <Eye className="h-3.5 w-3.5" />
            {showAllLabels ? 'Hide Map Labels' : 'Show Map Labels'}
          </button>
        )}
      </div>

      {/* Category Filter Strip (Explore Mode) */}
      {mode === 'explore' && (
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategoryFilter(cat);
                const first = subjectLocations.find((m) => (cat === 'all' ? true : m.category === cat)) ?? null;
                setSelectedLoc(first);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'border-stone-900 dark:border-stone-100 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                  : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] text-stone-600 dark:text-stone-300 hover:border-stone-400'
              }`}
            >
              {cat === 'all' ? 'All Prescribed Locations' : cat}
            </button>
          ))}
        </div>
      )}

      {/* Two-Zone Map Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Map Stage (7 cols) */}
        <div className="lg:col-span-7">
          <IndiaMapSvg
            locations={filteredLocations}
            selectedId={mode === 'explore' ? selectedLoc?.id : null}
            highlightedId={mode === 'identify' ? currentQuizTarget?.id : null}
            correctId={
              pickedLocId && currentQuizTarget
                ? currentQuizTarget.id
                : null
            }
            wrongId={
              pickedLocId && currentQuizTarget && pickedLocId !== currentQuizTarget.id
                ? pickedLocId
                : null
            }
            showLabels={mode === 'explore' && showAllLabels}
            onSelectLocation={(loc) => {
              if (mode === 'explore') {
                setSelectedLoc(loc);
              } else if ((mode === 'locate' || mode === 'mock') && !quizFinished) {
                handleAnswerChoice(loc.id);
              }
            }}
          />
        </div>

        {/* Control & Concept Deck (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 space-y-5">
          {mode === 'explore' ? (
            <>
              {selectedLoc ? (
                <div className="space-y-4">
                  <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                    {selectedLoc.category} · {selectedLoc.state}
                    {selectedLoc.yearOrDetail ? ` · ${selectedLoc.yearOrDetail}` : ''}
                  </div>
                  <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-50">
                    {selectedLoc.name}
                  </h2>
                  <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                    {selectedLoc.significance}
                  </p>
                  <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-4 space-y-1">
                    <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                      Sample CBSE Exam Prompt
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-stone-800 dark:text-stone-200">
                      {selectedLoc.examPrompt}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-stone-500">Click any marker on the India map to inspect NCERT details.</p>
              )}

              <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-2">
                <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  Prescribed Locations ({filteredLocations.length})
                </div>
                <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                  {filteredLocations.map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => setSelectedLoc(loc)}
                      className={`w-full text-left rounded-lg px-3 py-2 text-xs transition-colors flex items-center justify-between ${
                        selectedLoc?.id === loc.id
                          ? 'bg-emerald-600/10 text-emerald-800 dark:text-emerald-300 font-semibold'
                          : 'hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      <span>{loc.name}</span>
                      <span className="font-mono text-[11px] text-stone-500">{loc.state}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : quizFinished ? (
            <div className="space-y-5 text-center py-6">
              <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">Map Drill Completed</div>
              <h2 className="font-display text-3xl font-bold tabular-nums">
                {quizScore} / {quizPool.length}
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-300">
                Accuracy: {Math.round((quizScore / Math.max(1, quizPool.length)) * 100)}%. Your map score has been recorded in your performance dashboard.
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startInteractiveDrill(mode)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Practice Again
                </button>
                <button
                  type="button"
                  onClick={() => setMode('explore')}
                  className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-semibold"
                >
                  Back to Explore
                </button>
              </div>
            </div>
          ) : currentQuizTarget ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between text-xs font-mono text-stone-500">
                <span>
                  Prompt {quizIdx + 1} of {quizPool.length}
                </span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">Score: {quizScore}</span>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  {mode === 'identify'
                    ? 'Identify the highlighted blue marker on the India map:'
                    : 'Click the matching marker directly on the India map:'}
                </div>
                <h2 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                  {mode === 'identify' ? `Which ${currentQuizTarget.category.slice(0, -1)} is highlighted?` : currentQuizTarget.examPrompt}
                </h2>
                {mode === 'identify' && (
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Hint: {currentQuizTarget.chapterName} · {currentQuizTarget.state}
                  </p>
                )}
              </div>

              {mode === 'identify' && (
                <div className="space-y-2.5">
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
                        {pickedLocId && isRight && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                        {pickedLocId && isPicked && !isRight && <XCircle className="h-4 w-4 text-red-500" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {(mode === 'locate' || mode === 'mock') && !pickedLocId && (
                <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-4 text-xs text-stone-600 dark:text-stone-300">
                  Tap any pin directly on the India map to submit your answer for this prompt.
                </div>
              )}

              {pickedLocId && (
                <div className="space-y-3">
                  <div
                    className={`rounded-xl border p-4 text-xs sm:text-sm space-y-1 ${
                      pickedLocId === currentQuizTarget.id
                        ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                        : 'border-red-500/40 bg-red-500/10 text-red-900 dark:text-red-200'
                    }`}
                  >
                    <div className="font-bold">
                      {pickedLocId === currentQuizTarget.id
                        ? `Correct — ${currentQuizTarget.name} (${currentQuizTarget.state})`
                        : `Incorrect — Correct location is ${currentQuizTarget.name} (${currentQuizTarget.state})`}
                    </div>
                    <p>{currentQuizTarget.significance}</p>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextQuiz}
                    className="w-full rounded-lg bg-stone-900 dark:bg-stone-100 py-2.5 text-xs font-semibold text-white dark:text-stone-900"
                  >
                    {quizIdx + 1 >= quizPool.length ? 'Finish & View Score' : 'Next Location'}
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
