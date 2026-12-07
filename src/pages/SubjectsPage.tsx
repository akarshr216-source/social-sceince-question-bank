import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  Loader2,
  MapPin,
  Play,
  RotateCw,
  Search,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Target,
} from 'lucide-react';
import { CHAPTERS, getExcludedChaptersBySubject, SUBJECT_METAS, SUBJECT_ORDER } from '../data/syllabus';
import {
  DifficultyLevel,
  QuestionCategory,
  QuestionItem,
  QuizConfig,
  StudentProgress,
  SubjectId,
} from '../types';
import { generateNewQuestions } from '../utils/aiGenerator';
import {
  buildAllSubjectsMixedQuiz,
  buildChapterQuizSet,
  buildRandomChapterChallenge,
  CHAPTER_QUIZ_PRESETS,
  getAllowedQuestionTypesForChapter,
  getChapterPerformance,
} from '../utils/chapterQuizStats';
import { getQuestionsByChapter, QUESTION_TYPE_LABELS } from '../utils/questionBank';

interface SubjectsPageProps {
  selectedSubject: SubjectId;
  selectedChapterId: string;
  progress: StudentProgress;
  onSelectSubject: (s: SubjectId) => void;
  onSelectChapter: (id: string) => void;
  onToggleMasteredFlashcard: (id: string) => void;
  onToggleBookmark: (qId: string) => void;
  onUpdateCompletionTarget: (targetPct: number) => void;
  onLaunchQuiz: (config: QuizConfig, questions: QuestionItem[]) => void;
  onQuestionsUpdated: () => void;
  onOpenSubjectTests: (s: SubjectId) => void;
  onOpenSyllabusAudit?: () => void;
}

type ImportantFilter =
  | 'most-important'
  | 'frequently-tested'
  | 'pyq-style'
  | 'ncert'
  | 'competency'
  | 'ai-generated';

export const SubjectsPage: React.FC<SubjectsPageProps> = ({
  selectedSubject,
  selectedChapterId,
  progress,
  onSelectSubject,
  onSelectChapter,
  onToggleMasteredFlashcard,
  onToggleBookmark,
  onUpdateCompletionTarget,
  onLaunchQuiz,
  onQuestionsUpdated,
  onOpenSubjectTests,
  onOpenSyllabusAudit,
}) => {
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'workspace'>('grid');
  const [activeTab, setActiveTab] = useState<
    'quiz-studio' | 'important' | 'summary' | 'dates' | 'definitions' | 'flashcards'
  >('quiz-studio');
  const [flippedIds, setFlippedIds] = useState<Set<string>>(new Set());

  // Chapter Quiz Settings
  const [quizDifficulty, setQuizDifficulty] = useState<DifficultyLevel | 'all'>('medium');
  const [presetIdx, setPresetIdx] = useState<number>(1); // Default 10 Qs - 15m
  const [quizQuestionType, setQuizQuestionType] = useState<QuestionCategory | 'mixed'>('mixed');
  const [quizMode, setQuizMode] = useState<'timed' | 'practice'>('timed');

  // Random Chapter Challenge & Mixed Quiz Controls
  const [challengeDifficulty, setChallengeDifficulty] = useState<DifficultyLevel | 'all'>('medium');
  const [challengePresetIdx, setChallengePresetIdx] = useState<number>(1);

  // Chapter AI Generation State
  const [aiLoadingAction, setAiLoadingAction] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiGeneratedForChapter, setAiGeneratedForChapter] = useState<QuestionItem[]>([]);
  const [aiVerifiedCount, setAiVerifiedCount] = useState<number | null>(null);

  // Important Questions Mode inside Chapter
  const [impFilter, setImpFilter] = useState<ImportantFilter>('most-important');
  const [expandedImpIds, setExpandedImpIds] = useState<Set<string>>(new Set());

  const completionTarget = progress.chapterCompletionTarget ?? 70;
  const meta = SUBJECT_METAS[selectedSubject];

  const excludedForSubject = useMemo(
    () => getExcludedChaptersBySubject(selectedSubject),
    [selectedSubject]
  );

  const subjectChapters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CHAPTERS.filter((c) => {
      if (c.subject !== selectedSubject) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.topics.some((t) => t.toLowerCase().includes(q)) ||
        `chapter ${c.number}`.includes(q)
      );
    });
  }, [selectedSubject, search]);

  const activeChapter = useMemo(() => {
    const found = CHAPTERS.find((c) => c.id === selectedChapterId && c.subject === selectedSubject);
    return found ?? subjectChapters[0] ?? CHAPTERS.find((c) => c.subject === selectedSubject)!;
  }, [selectedChapterId, selectedSubject, subjectChapters]);

  const allowedTypes = useMemo(
    () => getAllowedQuestionTypesForChapter(activeChapter.id),
    [activeChapter.id]
  );

  // Ensure selected question type stays valid when switching chapters
  const effectiveQuestionType =
    quizQuestionType === 'mixed' || allowedTypes.includes(quizQuestionType) ? quizQuestionType : 'mixed';

  const chapterQuestions = useMemo(() => getQuestionsByChapter(activeChapter.id), [activeChapter.id, aiGeneratedForChapter]);

  const activeChapterPerf = useMemo(
    () => getChapterPerformance(activeChapter.id, progress.quizAttempts, completionTarget),
    [activeChapter.id, progress.quizAttempts, completionTarget]
  );

  const selectedPreset = CHAPTER_QUIZ_PRESETS[presetIdx] ?? CHAPTER_QUIZ_PRESETS[1];
  const challengePreset = CHAPTER_QUIZ_PRESETS[challengePresetIdx] ?? CHAPTER_QUIZ_PRESETS[1];

  const importantFilteredQuestions = useMemo(() => {
    switch (impFilter) {
      case 'most-important':
        return chapterQuestions.filter((q) => q.isImportant);
      case 'frequently-tested':
        return chapterQuestions.filter((q) => q.isFrequentlyTested);
      case 'pyq-style':
        return chapterQuestions.filter((q) => q.type === 'pyq-style' || q.source === 'CBSE Pattern Practice');
      case 'ncert':
        return chapterQuestions.filter((q) => q.source === 'NCERT Verified');
      case 'competency':
        return chapterQuestions.filter(
          (q) => q.type === 'competency-based' || q.type === 'case-based' || q.type === 'assertion-reason'
        );
      case 'ai-generated':
        return chapterQuestions.filter((q) => q.aiGenerated || q.id.startsWith('ai-'));
      default:
        return chapterQuestions;
    }
  }, [chapterQuestions, impFilter]);

  const toggleFlip = (id: string) => {
    setFlippedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleExpandImp = (id: string) => {
    setExpandedImpIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const launchConfiguredChapterQuiz = (
    chapterId: string,
    difficulty: DifficultyLevel | 'all',
    qType: QuestionCategory | 'mixed' = effectiveQuestionType,
    preset = selectedPreset
  ) => {
    const ch = CHAPTERS.find((c) => c.id === chapterId)!;
    const perf = getChapterPerformance(chapterId, progress.quizAttempts, completionTarget);
    const picked = buildChapterQuizSet({
      chapterId,
      difficulty,
      questionType: qType,
      count: preset.questions,
      excludeIds: perf.attemptedQuestionIds,
    });
    const diffLabel = difficulty === 'all' ? 'Mixed' : difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
    onLaunchQuiz(
      {
        id: `ch-${chapterId}-${Date.now()}`,
        title: `Ch ${ch.number}: ${ch.title} (${diffLabel} · ${picked.length} Qs)`,
        source: 'chapter',
        mode: quizMode,
        subject: ch.subject,
        chapterId,
        difficulty,
        questionType: qType,
        questionCount: picked.length,
        durationSeconds: preset.minutes * 60,
      },
      picked
    );
  };

  const handleGenerateChapterQuestions = async (
    actionKey: string,
    opts: {
      count: number;
      difficulty: DifficultyLevel | 'mixed';
      autoLaunch?: boolean;
    }
  ) => {
    setAiError(null);
    setAiLoadingAction(actionKey);
    try {
      const previouslyAttemptedIds = activeChapterPerf.attemptedQuestionIds;
      const previouslyAttemptedPrompts = chapterQuestions
        .filter((q) => previouslyAttemptedIds.has(q.id))
        .map((q) => q.prompt);

      const reqType =
        opts.autoLaunch || effectiveQuestionType === 'mixed'
          ? 'mixed'
          : effectiveQuestionType === 'pyq-style'
          ? 'mcq'
          : effectiveQuestionType;

      const res = await generateNewQuestions({
        subject: activeChapter.subject,
        chapterId: activeChapter.id,
        difficulty: opts.difficulty,
        questionType: reqType,
        count: opts.count,
        excludePrompts: [
          ...previouslyAttemptedPrompts,
          ...aiGeneratedForChapter.map((q) => q.prompt),
        ],
      });

      setAiGeneratedForChapter(res.questions);
      setAiVerifiedCount(res.verificationReport.totalVerified);
      onQuestionsUpdated();

      if (opts.autoLaunch && res.questions.length > 0) {
        onLaunchQuiz(
          {
            id: `ai-ch-${activeChapter.id}-${Date.now()}`,
            title: `AI Fresh Quiz · Ch ${activeChapter.number}: ${activeChapter.title}`,
            source: 'chapter',
            mode: quizMode,
            subject: activeChapter.subject,
            chapterId: activeChapter.id,
            difficulty: opts.difficulty === 'mixed' ? 'all' : opts.difficulty,
            questionType: reqType,
            questionCount: res.questions.length,
            durationSeconds: Math.max(10, res.questions.length * 1.5) * 60,
          },
          res.questions
        );
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate chapter questions right now.');
    } finally {
      setAiLoadingAction(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Subject Header & Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-1.5">
          <div className={`text-xs font-mono ${meta.accentText}`}>
            CBSE Class 10 2026–27 · {meta.bookTitle} · {meta.marksWeightage} Marks Weightage
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
            {meta.name} — Chapter-Wise Quiz & Revision Hub
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 max-w-2xl">
            Navigate cleanly from Subject → Chapter → Difficulty → Quiz. Track chapter mastery, generate fresh NCERT questions, and challenge random chapters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenSyllabusAudit && (
            <button
              type="button"
              onClick={onOpenSyllabusAudit}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#25221e] px-3 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-emerald-600"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Syllabus Audit
            </button>
          )}
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17]">
            {SUBJECT_ORDER.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  onSelectSubject(s);
                  const firstCh = CHAPTERS.find((c) => c.subject === s);
                  if (firstCh) onSelectChapter(firstCh.id);
                }}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  selectedSubject === s
                    ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                {SUBJECT_METAS[s].name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* View Mode & Completion Target Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              viewMode === 'grid'
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                : 'bg-stone-100 dark:bg-[#1c1a17] text-stone-600 dark:text-stone-300'
            }`}
          >
            All {meta.shortName} Chapter Cards ({subjectChapters.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('workspace')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              viewMode === 'workspace'
                ? 'bg-emerald-600 text-white'
                : 'bg-stone-100 dark:bg-[#1c1a17] text-stone-600 dark:text-stone-300'
            }`}
          >
            Active Chapter Workspace (Ch {activeChapter.number})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="text-stone-500 font-medium">Chapter Completion Target:</label>
          <select
            value={completionTarget}
            onChange={(e) => onUpdateCompletionTarget(Number(e.target.value))}
            className="rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-2.5 py-1.5 font-mono font-semibold"
          >
            {[60, 70, 75, 80, 90].map((pct) => (
              <option key={pct} value={pct}>
                {pct}% Accuracy
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* RANDOM CHAPTER CHALLENGE & ALL SUBJECTS MIXED QUIZ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                <Shuffle className="h-3.5 w-3.5" />
                Subject-Specific Multi-Chapter Drill
              </div>
              <h2 className="font-display text-xl font-bold">RANDOM CHAPTER CHALLENGE</h2>
              <p className="text-xs text-stone-600 dark:text-stone-300">
                Selects random chapters from {meta.name}, avoids duplicate questions, and shows performance broken down by chapter after completion.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={challengeDifficulty}
              onChange={(e) => setChallengeDifficulty(e.target.value as DifficultyLevel | 'all')}
              className="rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 text-xs font-semibold"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
              <option value="all">Mixed Difficulty</option>
            </select>

            <select
              value={challengePresetIdx}
              onChange={(e) => setChallengePresetIdx(Number(e.target.value))}
              className="rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 text-xs font-semibold"
            >
              {CHAPTER_QUIZ_PRESETS.map((p, i) => (
                <option key={p.label} value={i}>
                  {p.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                const res = buildRandomChapterChallenge({
                  subject: selectedSubject,
                  difficulty: challengeDifficulty,
                  count: challengePreset.questions,
                });
                onLaunchQuiz(
                  {
                    id: `rand-ch-${selectedSubject}-${Date.now()}`,
                    title: `Random Chapter Challenge · ${meta.name} (${res.selectedChapterNames.length} Chapters)`,
                    source: 'random-chapter',
                    mode: 'timed',
                    subject: selectedSubject,
                    difficulty: challengeDifficulty,
                    questionCount: res.questions.length,
                    durationSeconds: challengePreset.minutes * 60,
                  },
                  res.questions
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Play className="h-3.5 w-3.5" />
              Start Random Challenge
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-amber-700 dark:text-amber-400">
              <Layers className="h-3.5 w-3.5" />
              History · Geography · Political Science · Economics
            </div>
            <h2 className="font-display text-xl font-bold">ALL SUBJECTS MIXED QUIZ</h2>
            <p className="text-xs text-stone-600 dark:text-stone-300">
              Covers all four Social Science disciplines with balanced weightage, custom timer, and full chapter & subject performance tracking.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const qs = buildAllSubjectsMixedQuiz({
                  difficulty: challengeDifficulty,
                  count: challengePreset.questions,
                });
                onLaunchQuiz(
                  {
                    id: `all-subj-${Date.now()}`,
                    title: `All Subjects Mixed Quiz (${qs.length} Qs)`,
                    source: 'mixed',
                    mode: 'timed',
                    subject: 'all',
                    difficulty: challengeDifficulty,
                    questionCount: qs.length,
                    durationSeconds: challengePreset.minutes * 60,
                  },
                  qs
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 px-4 py-2 text-xs font-semibold text-white dark:text-stone-900 hover:opacity-90"
            >
              <Play className="h-3.5 w-3.5" />
              Start All-Subjects Mixed Quiz ({challengePreset.questions} Qs · {challengePreset.minutes}m)
            </button>
          </div>
        </div>
      </div>

      {/* GRID VIEW: SUBJECT → CHAPTER CARDS → DIFFICULTY → QUIZ */}
      {viewMode === 'grid' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-bold">
              {meta.name} — All Prescribed Chapters ({subjectChapters.length})
            </h2>
            <div className="relative w-full sm:w-80">
              <Search className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Filter ${meta.shortName} chapters or topics...`}
                className="w-full rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] pl-10 pr-4 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {subjectChapters.map((ch) => {
              const totalQ = getQuestionsByChapter(ch.id).length;
              const perf = getChapterPerformance(ch.id, progress.quizAttempts, completionTarget);
              const statusColor =
                perf.status === 'Completed'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : perf.status === 'Needs Revision'
                  ? 'text-red-600 dark:text-red-400'
                  : perf.status === 'In Progress'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-stone-500';

              return (
                <div
                  key={ch.id}
                  className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-5 flex flex-col justify-between space-y-4 hover:border-emerald-600/60 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-stone-500">Chapter {ch.number} · {totalQ} Questions</span>
                      <span className={`font-semibold ${statusColor}`}>{perf.status}</span>
                    </div>

                    <h3 className="font-display text-xl font-bold text-stone-900 dark:text-stone-50">
                      {ch.title}
                    </h3>

                    <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed line-clamp-2">
                      {ch.revisionSummary[0] ?? ch.syllabusNote}
                    </p>

                    <div className="text-[11px] text-stone-500 dark:text-stone-400 space-y-1">
                      <div>
                        {ch.syllabusStatus}
                        {perf.bestScorePct !== null && (
                          <>
                            {' · '}
                            <strong className="text-stone-800 dark:text-stone-200">
                              Best Score: {perf.bestScorePct}%
                            </strong>
                          </>
                        )}
                      </div>
                      {ch.prescribedMapItems && ch.prescribedMapItems.length > 0 && (
                        <div className="text-sky-700 dark:text-sky-400 font-medium">
                          Prescribed Map Work: {ch.prescribedMapItems.length} group{ch.prescribedMapItems.length > 1 ? 's' : ''}
                        </div>
                      )}
                      {ch.excludedTopics.length > 0 && (
                        <div className="text-amber-700 dark:text-amber-400 font-medium">
                          Excluded sub-topics marked “Not for Board Examination”
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-stone-200 dark:border-stone-800">
                    {/* Separate Easy / Medium / Hard difficulty buttons */}
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => launchConfiguredChapterQuiz(ch.id, 'easy', 'mixed', selectedPreset)}
                        className="rounded-lg border border-emerald-600/35 bg-emerald-500/10 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                      >
                        Easy
                      </button>
                      <button
                        type="button"
                        onClick={() => launchConfiguredChapterQuiz(ch.id, 'medium', 'mixed', selectedPreset)}
                        className="rounded-lg border border-amber-600/35 bg-amber-500/10 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
                      >
                        Medium
                      </button>
                      <button
                        type="button"
                        onClick={() => launchConfiguredChapterQuiz(ch.id, 'hard', 'mixed', selectedPreset)}
                        className="rounded-lg border border-red-600/35 bg-red-500/10 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-500/20"
                      >
                        Hard
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectChapter(ch.id);
                          setViewMode('workspace');
                          setActiveTab('quiz-studio');
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 py-2 text-xs font-semibold text-white dark:text-stone-900 hover:opacity-90"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Start Quiz & Studio
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {excludedForSubject.length > 0 && (
            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/5 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                Excluded From CBSE 2026–27 Board Examination ({meta.name})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {excludedForSubject.map((ex) => (
                  <div
                    key={ex.id}
                    className="rounded-xl border border-amber-500/30 bg-white dark:bg-[#25221e] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-stone-500">Chapter {ex.number}</span>
                      <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-800 dark:text-amber-300">
                        Not for Board Examination
                      </span>
                    </div>
                    <div className="font-display text-lg font-bold text-stone-900 dark:text-stone-100">
                      {ex.title}
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-300">{ex.syllabusNote}</p>
                    <div className="text-[11px] text-stone-500">
                      Assessment Status: <strong>{ex.syllabusStatus}</strong> · Excluded from board quizzes, mock tests & AI generation.
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* WORKSPACE VIEW: CHAPTER SIDEBAR + COMPLETE CHAPTER WORKSPACE */}
      {viewMode === 'workspace' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 space-y-4">
            <div className="relative">
              <Search className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${meta.shortName} chapters or topics...`}
                className="w-full rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] pl-10 pr-4 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="space-y-2.5">
              {subjectChapters.map((ch) => {
                const active = ch.id === activeChapter.id;
                const qCount = getQuestionsByChapter(ch.id).length;
                const perf = getChapterPerformance(ch.id, progress.quizAttempts, completionTarget);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      onSelectChapter(ch.id);
                      setAiGeneratedForChapter([]);
                      setAiVerifiedCount(null);
                    }}
                    className={`w-full text-left rounded-xl border p-4 transition-colors space-y-1.5 ${
                      active
                        ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/25 dark:border-emerald-500'
                        : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] hover:border-stone-400 dark:hover:border-stone-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                      <span className="font-mono font-semibold">Chapter {ch.number}</span>
                      <span className="font-mono">{perf.status}</span>
                    </div>
                    <div className="font-display text-base font-bold text-stone-900 dark:text-stone-100">
                      {ch.title}
                    </div>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400">
                      {qCount} Qs{perf.bestScorePct !== null ? ` · Best: ${perf.bestScorePct}%` : ''}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-4 space-y-2.5">
              <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                {meta.name} Timed Subject Tests
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Attempt 30-minute, 30-mark Easy, Medium, and Hard tests dedicated exclusively to {meta.name}.
              </p>
              <button
                type="button"
                onClick={() => onOpenSubjectTests(selectedSubject)}
                className="w-full rounded-lg bg-stone-900 dark:bg-stone-100 py-2 text-xs font-semibold text-white dark:text-stone-900 hover:opacity-90"
              >
                Open {meta.shortName} 3-Level Tests
              </button>
            </div>
          </aside>

          {/* Active Chapter Workspace */}
          <div className="lg:col-span-8 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-stone-200 dark:border-stone-800">
              <div className="space-y-1.5">
                <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                  {meta.name} · Chapter {activeChapter.number} · {activeChapter.syllabusStatus} · {chapterQuestions.length} Bank Questions
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50">
                  {activeChapter.title}
                </h2>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">{activeChapter.syllabusNote}</p>
              </div>

              <div className="text-right shrink-0">
                <div className="text-[11px] text-stone-500">Completion Status (Target {completionTarget}%)</div>
                <div className="font-display text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  {activeChapterPerf.status}
                </div>
              </div>
            </div>

            {/* Verified Board-Exam Syllabus Topics, Map Work & Excluded Topics */}
            <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-[#1c1a17] p-4 space-y-3 text-xs">
              <div className="space-y-1.5">
                <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                  Board-Exam Prescribed Topics (CBSE 2026–27)
                </div>
                <ul className="space-y-1 text-stone-700 dark:text-stone-300">
                  {activeChapter.boardExamTopics.map((bt, idx) => (
                    <li key={idx}>• {bt}</li>
                  ))}
                </ul>
              </div>

              {activeChapter.prescribedMapItems && activeChapter.prescribedMapItems.length > 0 && (
                <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-1">
                  <div className="inline-flex items-center gap-1 font-mono font-bold text-sky-700 dark:text-sky-400">
                    <MapPin className="h-3.5 w-3.5" />
                    Prescribed Map Work (Board Examination)
                  </div>
                  <ul className="space-y-1 text-stone-700 dark:text-stone-300">
                    {activeChapter.prescribedMapItems.map((mp, idx) => (
                      <li key={idx}>• {mp}</li>
                    ))}
                  </ul>
                </div>
              )}

              {activeChapter.excludedTopics.length > 0 && (
                <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-1.5">
                  <div className="inline-flex items-center gap-1 font-mono font-bold text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Excluded Topics — Not for Board Examination
                  </div>
                  <ul className="space-y-1 text-stone-600 dark:text-stone-400">
                    {activeChapter.excludedTopics.map((ex, idx) => (
                      <li key={idx}>
                        <span className="font-semibold text-stone-800 dark:text-stone-200">{ex.topic}</span>
                        {' — '}
                        <span className="font-mono text-[11px] text-amber-700 dark:text-amber-400">[{ex.label}]</span>{' '}
                        {ex.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Chapter Sub-Tabs */}
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17]">
              {[
                { id: 'quiz-studio', label: 'Chapter Quiz & Analytics' },
                { id: 'important', label: 'Important Questions Mode' },
                { id: 'summary', label: 'Revision Notes' },
                { id: 'dates', label: activeChapter.importantDates ? 'Timeline & Personalities' : 'Frequently Tested' },
                { id: 'definitions', label: 'Key Definitions' },
                { id: 'flashcards', label: `Flashcards (${activeChapter.flashcards.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* TAB 1: CHAPTER QUIZ STUDIO, AI GENERATION & ANALYTICS */}
            {activeTab === 'quiz-studio' && (
              <div className="space-y-6">
                {/* Quiz Configuration Panel */}
                <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-5 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-bold">Configure Chapter Quiz</h3>
                      <p className="text-xs text-stone-500">
                        Custom practice-test settings (not official CBSE board exam pattern). Automatically calculates marks and avoids previously attempted questions.
                      </p>
                    </div>
                  </div>

                  {activeChapter.id === 'geo-7' && (
                    <div className="rounded-lg border border-sky-500/35 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-900 dark:text-sky-200">
                      <strong>Map-Work-Only Chapter (CBSE 2026–27):</strong> Questions and AI generation for Ch 7 cover only the 10 Major Sea Ports and 6 International Airports. Theory topics (Roadways, Golden Quadrilateral, Railways, Pipelines, Trade) are marked “Not for Board Examination”.
                    </div>
                  )}

                  {/* Difficulty Buttons: Easy / Medium / Hard / Mixed */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">
                      Select Difficulty Level
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { id: 'easy', label: 'Easy', hint: 'Basic NCERT & definitions', activeCls: 'border-emerald-600 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200' },
                        { id: 'medium', label: 'Medium', hint: 'Standard CBSE competency', activeCls: 'border-amber-600 bg-amber-500/15 text-amber-800 dark:text-amber-200' },
                        { id: 'hard', label: 'Hard', hint: 'HOTS & analytical', activeCls: 'border-red-600 bg-red-500/15 text-red-800 dark:text-red-200' },
                        { id: 'all', label: 'Mixed', hint: 'Balanced 3-tier blend', activeCls: 'border-stone-900 dark:border-stone-100 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900' },
                      ].map((lvl) => (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => setQuizDifficulty(lvl.id as DifficultyLevel | 'all')}
                          className={`rounded-xl border p-3 text-left transition-colors ${
                            quizDifficulty === lvl.id
                              ? lvl.activeCls
                              : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-[#25221e] hover:border-stone-400'
                          }`}
                        >
                          <div className="text-xs font-bold">{lvl.label}</div>
                          <div className="text-[11px] opacity-80 mt-0.5">{lvl.hint}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Length/Time Preset + Question Format + Timed/Practice */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">
                        Questions & Timer
                      </label>
                      <select
                        value={presetIdx}
                        onChange={(e) => setPresetIdx(Number(e.target.value))}
                        className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#25221e] px-3 py-2 text-xs font-semibold"
                      >
                        {CHAPTER_QUIZ_PRESETS.map((p, idx) => (
                          <option key={p.label} value={idx}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">
                        Question Format (Chapter-Appropriate)
                      </label>
                      <select
                        value={effectiveQuestionType}
                        onChange={(e) => setQuizQuestionType(e.target.value as QuestionCategory | 'mixed')}
                        className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#25221e] px-3 py-2 text-xs font-semibold"
                      >
                        <option value="mixed">Mixed Chapter Formats</option>
                        {allowedTypes.map((t) => (
                          <option key={t} value={t}>
                            {QUESTION_TYPE_LABELS[t]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">Quiz Mode</label>
                      <select
                        value={quizMode}
                        onChange={(e) => setQuizMode(e.target.value as 'timed' | 'practice')}
                        className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#25221e] px-3 py-2 text-xs font-semibold"
                      >
                        <option value="timed">Timed Exam (Answers Locked Until End)</option>
                        <option value="practice">Practice (Instant Check Available)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        launchConfiguredChapterQuiz(
                          activeChapter.id,
                          quizDifficulty,
                          effectiveQuestionType,
                          selectedPreset
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700"
                    >
                      <Play className="h-4 w-4" />
                      Start Chapter Quiz ({selectedPreset.questions} Qs · {selectedPreset.minutes}m)
                    </button>
                  </div>
                </div>

                {/* NEW QUESTION GENERATION PANEL */}
                <div className="rounded-xl border border-emerald-600/35 bg-emerald-500/5 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                        Original NCERT 2026–27 Generation · Non-Repeating · Verified Answers
                      </div>
                      <h3 className="font-display text-lg font-bold">
                        AI Chapter Question Generator — Ch {activeChapter.number}: {activeChapter.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      disabled={aiLoadingAction !== null}
                      onClick={() =>
                        handleGenerateChapterQuestions('main', {
                          count: Math.min(20, selectedPreset.questions),
                          difficulty: quizDifficulty === 'all' ? 'mixed' : quizDifficulty,
                          autoLaunch: false,
                        })
                      }
                      className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {aiLoadingAction === 'main' ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      GENERATE NEW CHAPTER QUESTIONS
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={aiLoadingAction !== null}
                      onClick={() =>
                        handleGenerateChapterQuestions('another-quiz', {
                          count: 10,
                          difficulty: quizDifficulty === 'all' ? 'mixed' : quizDifficulty,
                          autoLaunch: true,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#25221e] px-3.5 py-2 text-xs font-semibold hover:border-emerald-600 disabled:opacity-50"
                    >
                      {aiLoadingAction === 'another-quiz' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Generate Another Quiz
                    </button>

                    <button
                      type="button"
                      disabled={aiLoadingAction !== null}
                      onClick={() =>
                        handleGenerateChapterQuestions('gen-10', {
                          count: 10,
                          difficulty: quizDifficulty === 'all' ? 'mixed' : quizDifficulty,
                          autoLaunch: false,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#25221e] px-3.5 py-2 text-xs font-semibold hover:border-emerald-600 disabled:opacity-50"
                    >
                      {aiLoadingAction === 'gen-10' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Generate 10 New Questions
                    </button>

                    <button
                      type="button"
                      disabled={aiLoadingAction !== null}
                      onClick={() =>
                        handleGenerateChapterQuestions('gen-20', {
                          count: 20,
                          difficulty: quizDifficulty === 'all' ? 'mixed' : quizDifficulty,
                          autoLaunch: false,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#25221e] px-3.5 py-2 text-xs font-semibold hover:border-emerald-600 disabled:opacity-50"
                    >
                      {aiLoadingAction === 'gen-20' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Generate 20 New Questions
                    </button>

                    <button
                      type="button"
                      disabled={aiLoadingAction !== null}
                      onClick={() =>
                        handleGenerateChapterQuestions('gen-mixed', {
                          count: 10,
                          difficulty: 'mixed',
                          autoLaunch: true,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#25221e] px-3.5 py-2 text-xs font-semibold hover:border-emerald-600 disabled:opacity-50"
                    >
                      {aiLoadingAction === 'gen-mixed' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Generate Mixed Difficulty Quiz
                    </button>
                  </div>

                  {aiError && (
                    <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{aiError}</span>
                    </div>
                  )}

                  {aiGeneratedForChapter.length > 0 && (
                    <div className="space-y-3 pt-2 border-t border-emerald-600/20">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                          <ShieldCheck className="h-4 w-4" />
                          {aiGeneratedForChapter.length} Fresh Questions Generated & Verified ({aiVerifiedCount ?? aiGeneratedForChapter.length} spelling/grammar checked)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onLaunchQuiz(
                              {
                                id: `ai-custom-ch-${Date.now()}`,
                                title: `Fresh AI Set · Ch ${activeChapter.number} (${aiGeneratedForChapter.length} Qs)`,
                                source: 'chapter',
                                mode: quizMode,
                                subject: activeChapter.subject,
                                chapterId: activeChapter.id,
                                difficulty: quizDifficulty,
                                questionCount: aiGeneratedForChapter.length,
                                durationSeconds: Math.max(10, aiGeneratedForChapter.length * 1.5) * 60,
                              },
                              aiGeneratedForChapter
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Start Quiz on These Questions
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* CHAPTER-WISE PERFORMANCE TRACKING */}
                <div className="rounded-xl border border-stone-200 dark:border-stone-700 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-emerald-600" />
                      <h3 className="font-display text-lg font-bold">Chapter Performance Analytics</h3>
                    </div>
                    <span className="text-xs font-mono text-stone-500">
                      Status: <strong className="text-stone-900 dark:text-stone-100">{activeChapterPerf.status}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div className="rounded-lg bg-stone-50 dark:bg-[#1c1a17] p-3">
                      <div className="font-mono text-lg font-bold">{activeChapterPerf.totalQuizzes}</div>
                      <div className="text-[11px] text-stone-500">Quizzes Attempted</div>
                    </div>
                    <div className="rounded-lg bg-stone-50 dark:bg-[#1c1a17] p-3">
                      <div className="font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400">
                        {activeChapterPerf.bestScorePct !== null ? `${activeChapterPerf.bestScorePct}%` : '—'}
                      </div>
                      <div className="text-[11px] text-stone-500">Best Score</div>
                    </div>
                    <div className="rounded-lg bg-stone-50 dark:bg-[#1c1a17] p-3">
                      <div className="font-mono text-lg font-bold">
                        {activeChapterPerf.latestScorePct !== null ? `${activeChapterPerf.latestScorePct}%` : '—'}
                      </div>
                      <div className="text-[11px] text-stone-500">Latest Score</div>
                    </div>
                    <div className="rounded-lg bg-stone-50 dark:bg-[#1c1a17] p-3">
                      <div className="font-mono text-lg font-bold">
                        {activeChapterPerf.averagePct !== null ? `${activeChapterPerf.averagePct}%` : '—'}
                      </div>
                      <div className="text-[11px] text-stone-500">Average Percentage</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 text-center text-xs">
                    <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-2.5">
                      <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {activeChapterPerf.easyAccuracy !== null ? `${activeChapterPerf.easyAccuracy}%` : '—'}
                      </div>
                      <div className="text-[10px] text-stone-500">Easy Acc.</div>
                    </div>
                    <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-2.5">
                      <div className="font-mono font-bold text-amber-600">
                        {activeChapterPerf.mediumAccuracy !== null ? `${activeChapterPerf.mediumAccuracy}%` : '—'}
                      </div>
                      <div className="text-[10px] text-stone-500">Medium Acc.</div>
                    </div>
                    <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-2.5">
                      <div className="font-mono font-bold text-red-600 dark:text-red-400">
                        {activeChapterPerf.hardAccuracy !== null ? `${activeChapterPerf.hardAccuracy}%` : '—'}
                      </div>
                      <div className="text-[10px] text-stone-500">Hard Acc.</div>
                    </div>
                    <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-2.5">
                      <div className="font-mono font-bold">{activeChapterPerf.correctAnswers}</div>
                      <div className="text-[10px] text-stone-500">Correct</div>
                    </div>
                    <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-2.5">
                      <div className="font-mono font-bold">{activeChapterPerf.incorrectAnswers}</div>
                      <div className="text-[10px] text-stone-500">Incorrect</div>
                    </div>
                    <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-2.5">
                      <div className="font-mono font-bold">{activeChapterPerf.unattemptedQuestions}</div>
                      <div className="text-[10px] text-stone-500">Unattempted</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                    <div className="rounded-lg bg-stone-50 dark:bg-[#1c1a17] p-3 space-y-1">
                      <div className="font-semibold text-red-700 dark:text-red-400 flex items-center gap-1">
                        <Target className="h-3.5 w-3.5" /> Weak Topics
                      </div>
                      {activeChapterPerf.weakTopics.length > 0 ? (
                        activeChapterPerf.weakTopics.map((wt) => (
                          <div key={wt.topic} className="text-stone-600 dark:text-stone-300">
                            • {wt.topic} ({wt.accuracy}%)
                          </div>
                        ))
                      ) : (
                        <div className="text-stone-500">No weak topics flagged yet — attempt a quiz to analyse topics.</div>
                      )}
                    </div>

                    <div className="rounded-lg bg-stone-50 dark:bg-[#1c1a17] p-3 space-y-1">
                      <div className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Strong Topics
                      </div>
                      {activeChapterPerf.strongTopics.length > 0 ? (
                        activeChapterPerf.strongTopics.map((st) => (
                          <div key={st.topic} className="text-stone-600 dark:text-stone-300">
                            • {st.topic} ({st.accuracy}%)
                          </div>
                        ))
                      ) : (
                        <div className="text-stone-500">Topics at or above {completionTarget}% accuracy appear here.</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: IMPORTANT QUESTIONS MODE */}
            {activeTab === 'important' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'most-important', label: 'Most Important' },
                      { id: 'frequently-tested', label: 'Frequently Tested' },
                      { id: 'pyq-style', label: 'Previous-Year-Style' },
                      { id: 'ncert', label: 'NCERT-Based' },
                      { id: 'competency', label: 'Competency-Based' },
                      { id: 'ai-generated', label: 'AI-Generated' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setImpFilter(f.id as ImportantFilter)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          impFilter === f.id
                            ? 'bg-emerald-600 text-white'
                            : 'bg-stone-100 dark:bg-[#1c1a17] text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={importantFilteredQuestions.length === 0}
                    onClick={() =>
                      onLaunchQuiz(
                        {
                          id: `imp-${activeChapter.id}-${impFilter}-${Date.now()}`,
                          title: `Ch ${activeChapter.number} Important Drill (${impFilter})`,
                          source: 'chapter',
                          mode: 'practice',
                          subject: activeChapter.subject,
                          chapterId: activeChapter.id,
                          questionCount: Math.min(15, importantFilteredQuestions.length),
                          durationSeconds: 15 * 60,
                        },
                        importantFilteredQuestions.slice(0, 15)
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 px-3.5 py-2 text-xs font-semibold text-white dark:text-stone-900 disabled:opacity-40"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Practice Filtered ({importantFilteredQuestions.length})
                  </button>
                </div>

                {impFilter === 'pyq-style' && (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-300">
                    Note: Questions tagged Previous-Year-Style are independently written practice items modelled on CBSE board patterns and are distinct from official CBSE board papers.
                  </div>
                )}

                {importantFilteredQuestions.length === 0 ? (
                  <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-6 text-center text-sm text-stone-500 space-y-3">
                    <div>
                      {impFilter === 'ai-generated'
                        ? 'No AI-generated questions saved for this chapter yet. Click Generate New Chapter Questions to create fresh items.'
                        : 'No matching questions in this filter for this chapter.'}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {importantFilteredQuestions.slice(0, 20).map((q) => {
                      const expanded = expandedImpIds.has(q.id);
                      const isBookmarked = progress.bookmarks.includes(q.id);
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-stone-200 dark:border-stone-700 p-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                            <span>
                              <strong className="font-mono text-stone-800 dark:text-stone-200">{QUESTION_TYPE_LABELS[q.type]}</strong>
                              {' · '}
                              <span className="capitalize">{q.difficulty}</span>
                              {' · '}
                              <span className="font-mono">{q.marks}M</span>
                              {' · '}
                              <span>{q.aiGenerated ? 'AI-Generated Original' : q.source}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => onToggleBookmark(q.id)}
                              className={`inline-flex items-center gap-1 font-semibold ${
                                isBookmarked ? 'text-amber-600' : 'text-stone-500'
                              }`}
                            >
                              <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                              {isBookmarked ? 'Bookmarked' : 'Bookmark'}
                            </button>
                          </div>

                          <p className="text-sm font-medium text-stone-900 dark:text-stone-100 whitespace-pre-line">
                            {q.prompt}
                          </p>

                          <button
                            type="button"
                            onClick={() => toggleExpandImp(q.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                          >
                            {expanded ? (
                              <>
                                Hide Solution <ChevronUp className="h-3.5 w-3.5" />
                              </>
                            ) : (
                              <>
                                View Answer & Explanation <ChevronDown className="h-3.5 w-3.5" />
                              </>
                            )}
                          </button>

                          {expanded && (
                            <div className="rounded-lg bg-emerald-500/5 border border-emerald-600/20 p-3 text-xs space-y-1.5">
                              <div className="font-semibold text-emerald-800 dark:text-emerald-300">
                                Answer: {q.correctAnswer}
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
            )}

            {/* TAB 3: REVISION SUMMARY */}
            {activeTab === 'summary' && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">Prescribed NCERT Topics</h3>
                  <div className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                    {activeChapter.topics.join(' · ')}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">Concise Board Revision Points</h3>
                  <ul className="space-y-2.5 text-sm text-stone-700 dark:text-stone-300">
                    {activeChapter.revisionSummary.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                          {String(i + 1).padStart(2, '0')}.
                        </span>
                        <span className="leading-relaxed">{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-4 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-stone-300">
                    High-Yield Takeaways
                  </h3>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-stone-700 dark:text-stone-300">
                    {activeChapter.keyTakeaways.map((tk, i) => (
                      <li key={i}>• {tk}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* TAB 4: DATES & PERSONALITIES */}
            {activeTab === 'dates' && (
              <div className="space-y-6">
                {activeChapter.importantDates && activeChapter.importantDates.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">Chronological Timeline</h3>
                    <div className="space-y-2.5">
                      {activeChapter.importantDates.map((ev, i) => (
                        <div
                          key={i}
                          className="rounded-xl border border-stone-200 dark:border-stone-700 p-3.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4"
                        >
                          <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400 w-28 shrink-0">
                            {ev.year}
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-stone-900 dark:text-stone-100">{ev.title}</div>
                            <div className="text-xs text-stone-600 dark:text-stone-300">{ev.detail}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeChapter.personalities && activeChapter.personalities.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">Important Personalities</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {activeChapter.personalities.map((p, i) => (
                        <div key={i} className="rounded-xl border border-stone-200 dark:border-stone-700 p-4 space-y-1">
                          <div className="font-display text-base font-bold text-stone-900 dark:text-stone-100">{p.name}</div>
                          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">{p.role}</div>
                          <p className="text-xs text-stone-600 dark:text-stone-300 pt-1">{p.contribution}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">Frequently Tested Board Concepts</h3>
                  <ul className="space-y-2 text-sm text-stone-700 dark:text-stone-300">
                    {activeChapter.frequentlyTestedConcepts.map((c, i) => (
                      <li key={i} className="rounded-lg bg-stone-50 dark:bg-[#1c1a17] px-3.5 py-2.5">
                        {i + 1}. {c}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* TAB 5: KEY DEFINITIONS */}
            {activeTab === 'definitions' && (
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">NCERT Key Terms & Definitions</h3>
                <div className="grid grid-cols-1 gap-3">
                  {activeChapter.definitions.map((d, i) => (
                    <div key={i} className="rounded-xl border border-stone-200 dark:border-stone-700 p-4 space-y-1">
                      <div className="font-display text-base font-bold text-stone-900 dark:text-stone-100">{d.term}</div>
                      <p className="text-sm text-stone-600 dark:text-stone-300">{d.definition}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 6: FLASHCARDS */}
            {activeTab === 'flashcards' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {activeChapter.flashcards.map((fc) => {
                  const flipped = flippedIds.has(fc.id);
                  const mastered = progress.masteredFlashcards.includes(fc.id);
                  return (
                    <div key={fc.id} className="space-y-2">
                      <div onClick={() => toggleFlip(fc.id)} className="perspective-1000 cursor-pointer h-44">
                        <div
                          className={`relative w-full h-full transition-transform duration-300 transform-style-3d ${
                            flipped ? 'rotate-y-180' : ''
                          }`}
                        >
                          <div className="absolute inset-0 backface-hidden rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] p-5 flex flex-col justify-between">
                            <div className="text-[11px] font-mono text-stone-500 flex items-center justify-between">
                              <span>Prompt · Click to flip</span>
                              <RotateCw className="h-3.5 w-3.5" />
                            </div>
                            <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">{fc.front}</p>
                            <div className="text-[11px] text-emerald-700 dark:text-emerald-400">Tap to reveal answer</div>
                          </div>

                          <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-xl border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/30 p-5 flex flex-col justify-between">
                            <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">NCERT Answer</div>
                            <p className="text-sm text-stone-900 dark:text-stone-100">{fc.back}</p>
                            <div className="text-[11px] text-stone-500">Tap to flip back</div>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleMasteredFlashcard(fc.id)}
                        className={`w-full rounded-lg border py-1.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          mastered
                            ? 'border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {mastered ? 'Mastered' : 'Mark as Mastered'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
