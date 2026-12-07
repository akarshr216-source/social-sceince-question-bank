import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  FileText,
  Infinity as InfinityIcon,
  Layers,
  Loader2,
  MapPin,
  Play,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Target,
} from 'lucide-react';
import { CHAPTERS, getExcludedChaptersBySubject, SUBJECT_METAS, SUBJECT_ORDER } from '../data/syllabus';
import {
  GLOBAL_EXCLUDED_PATTERNS,
  isChapterBoardEligible,
  isTopicExcludedForChapter,
} from '../data/syllabusAudit';
import {
  DifficultyLevel,
  FullBoardPaper,
  QuestionCategory,
  QuestionItem,
  QuizConfig,
  StudentProgress,
  SubjectId,
  SubjectMiniPaper,
} from '../types';
import {
  generateNewQuestionPaper,
  generateNewQuestions,
  type VerificationReport,
} from '../utils/aiGenerator';
import { getAllQuestions, QUESTION_TYPE_LABELS } from '../utils/questionBank';
import { clearAiGeneratedQuestions, loadAiGeneratedQuestions } from '../utils/storage';

interface AiGeneratorPageProps {
  progress: StudentProgress;
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onQuestionsUpdated: () => void;
  onLaunchQuiz: (config: QuizConfig, questions: QuestionItem[]) => void;
  onStartGeneratedMiniPaper: (paper: SubjectMiniPaper) => void;
  onStartGeneratedBoardPaper: (paper: FullBoardPaper) => void;
  onViewMiniSolutions: (paper: SubjectMiniPaper, mode: 'paper' | 'answer-key' | 'marking-scheme') => void;
  onViewBoardSolutions: (paper: FullBoardPaper, mode: 'paper' | 'answer-key' | 'marking-scheme') => void;
  onOpenSyllabusAudit?: () => void;
}

const AI_QUESTION_TYPES: Exclude<QuestionCategory, 'pyq-style'>[] = [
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
];

const OBJECTIVE_TYPES = new Set<QuestionCategory>([
  'mcq',
  'assertion-reason',
  'true-false',
  'fill-blank',
  'match-following',
  'competency-based',
  'map-based',
]);

export const AiGeneratorPage: React.FC<AiGeneratorPageProps> = ({
  progress,
  bookmarks,
  onToggleBookmark,
  onQuestionsUpdated,
  onLaunchQuiz,
  onStartGeneratedMiniPaper,
  onStartGeneratedBoardPaper,
  onViewMiniSolutions,
  onViewBoardSolutions,
  onOpenSyllabusAudit,
}) => {
  // Generator Form State
  const [subject, setSubject] = useState<SubjectId | 'mixed'>('history');
  const [chapterId, setChapterId] = useState<string>('hist-1');
  const [topic, setTopic] = useState<string>('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [questionType, setQuestionType] = useState<Exclude<QuestionCategory, 'pyq-style'>>('mcq');
  const [count, setCount] = useState<number>(5);

  // Generation Output & Loading State
  const [generatedQuestions, setGeneratedQuestions] = useState<QuestionItem[]>(() => loadAiGeneratedQuestions().slice(0, 12));
  const [verificationReport, setVerificationReport] = useState<VerificationReport | null>(null);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [loadingSingle, setLoadingSingle] = useState(false);
  const [loadingPaperLabel, setLoadingPaperLabel] = useState<string | null>(null);
  const [loadingUnlimitedLabel, setLoadingUnlimitedLabel] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Paper Generator State
  const [paperDifficulty, setPaperDifficulty] = useState<DifficultyLevel>('medium');
  const [generatedMiniPaper, setGeneratedMiniPaper] = useState<SubjectMiniPaper | null>(null);
  const [generatedBoardPaper, setGeneratedBoardPaper] = useState<FullBoardPaper | null>(null);
  const [paperVerification, setPaperVerification] = useState<VerificationReport | null>(null);

  // Unlimited Practice Controls
  const [unlimitedCount, setUnlimitedCount] = useState<number>(10);
  const [unlimitedDifficulty, setUnlimitedDifficulty] = useState<DifficultyLevel>('medium');

  const availableChapters = useMemo(() => {
    if (subject === 'mixed') return CHAPTERS;
    return CHAPTERS.filter((c) => c.subject === subject);
  }, [subject]);

  const activeChapter = useMemo(
    () => CHAPTERS.find((c) => c.id === chapterId),
    [chapterId]
  );

  const excludedChaptersForSubject = useMemo(() => {
    if (subject === 'mixed') return [];
    return getExcludedChaptersBySubject(subject);
  }, [subject]);

  const allowedQuestionTypes = useMemo(() => {
    if (chapterId === 'geo-7') {
      return ['map-based', 'mcq'] as Exclude<QuestionCategory, 'pyq-style'>[];
    }
    return AI_QUESTION_TYPES;
  }, [chapterId]);

  const effectiveQuestionType: Exclude<QuestionCategory, 'pyq-style'> = allowedQuestionTypes.includes(questionType)
    ? questionType
    : allowedQuestionTypes[0];

  const allBankQuestions = useMemo(() => getAllQuestions(), [generatedQuestions]);

  // Weak chapters (<70% accuracy)
  const weakChapterList = useMemo(() => {
    const map = new Map<string, { c: number; t: number; subject: SubjectId; chapterName: string }>();
    for (const att of progress.quizAttempts) {
      for (const [chId, st] of Object.entries(att.chapterBreakdown)) {
        const cur = map.get(chId) ?? { c: 0, t: 0, subject: st.subject, chapterName: st.chapterName };
        map.set(chId, { ...cur, c: cur.c + st.correct, t: cur.t + st.total });
      }
    }
    const list: { chapterId: string; subject: SubjectId; chapterName: string }[] = [];
    map.forEach((v, k) => {
      if (v.t > 0 && v.c / v.t < 0.7) {
        list.push({ chapterId: k, subject: v.subject, chapterName: v.chapterName });
      }
    });
    return list;
  }, [progress.quizAttempts]);

  // Bookmarked chapters/topics
  const bookmarkedTopics = useMemo(() => {
    const bookmarkedItems = allBankQuestions.filter((q) => bookmarks.includes(q.id));
    const chapters = Array.from(new Set(bookmarkedItems.map((q) => q.chapterId)));
    const topics = Array.from(new Set(bookmarkedItems.map((q) => q.topic))).slice(0, 6);
    return { count: bookmarkedItems.length, chapters, topics, items: bookmarkedItems };
  }, [allBankQuestions, bookmarks]);

  // Incorrect chapters/topics
  const incorrectItems = useMemo(
    () => allBankQuestions.filter((q) => progress.incorrectBank.includes(q.id)),
    [allBankQuestions, progress.incorrectBank]
  );

  const handleSubjectChange = (nextSubj: SubjectId | 'mixed') => {
    setSubject(nextSubj);
    if (nextSubj === 'mixed') {
      setChapterId('all');
      setTopic('');
    } else {
      const first = CHAPTERS.find((c) => c.subject === nextSubj);
      setChapterId(first ? first.id : 'all');
      setTopic('');
    }
  };

  const validateSyllabusScopeClient = (): string | null => {
    if (chapterId !== 'all' && !isChapterBoardEligible(chapterId)) {
      return 'Selected chapter is marked "Not for Board Examination" under CBSE 2026–27 Code 087 and cannot be used for Board question generation.';
    }
    const cleanTopic = topic.trim();
    if (cleanTopic) {
      if (chapterId !== 'all' && isTopicExcludedForChapter(chapterId, cleanTopic)) {
        return `Topic "${cleanTopic}" is excluded from the CBSE 2026–27 Board Examination ("Not for Board Examination") for this chapter.`;
      }
      if (chapterId === 'all' && GLOBAL_EXCLUDED_PATTERNS.some((rx) => rx.test(cleanTopic))) {
        return `Topic "${cleanTopic}" belongs to an excluded chapter or sub-topic ("Not for Board Examination").`;
      }
    }
    return null;
  };

  const handleGenerateQuestions = async () => {
    const scopeError = validateSyllabusScopeClient();
    if (scopeError) {
      setErrorMessage(scopeError);
      return;
    }
    setErrorMessage(null);
    setLoadingQuestions(true);
    try {
      const res = await generateNewQuestions({
        subject,
        chapterId,
        topic: topic.trim(),
        difficulty,
        questionType: effectiveQuestionType,
        count,
        excludePrompts: generatedQuestions.map((q) => q.prompt),
      });
      setGeneratedQuestions(res.questions);
      setVerificationReport(res.verificationReport);
      setExpandedIds(new Set());
      onQuestionsUpdated();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to generate questions.');
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleGenerateAnotherSingle = async () => {
    const scopeError = validateSyllabusScopeClient();
    if (scopeError) {
      setErrorMessage(scopeError);
      return;
    }
    setErrorMessage(null);
    setLoadingSingle(true);
    try {
      const res = await generateNewQuestions({
        subject,
        chapterId,
        topic: topic.trim(),
        difficulty,
        questionType: effectiveQuestionType,
        count: 1,
        excludePrompts: generatedQuestions.map((q) => q.prompt),
      });
      setGeneratedQuestions((prev) => [...res.questions, ...prev]);
      setVerificationReport(res.verificationReport);
      onQuestionsUpdated();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to generate another question.');
    } finally {
      setLoadingSingle(false);
    }
  };

  const handleGeneratePaper = async (
    label: string,
    paperKind: 'subject-mini' | 'mixed-mini' | 'full-board',
    targetDiff: DifficultyLevel,
    targetSubject?: SubjectId
  ) => {
    setErrorMessage(null);
    setLoadingPaperLabel(label);
    try {
      const res = await generateNewQuestionPaper({
        paperKind,
        subject: targetSubject,
        difficulty: targetDiff,
      });
      setPaperVerification(res.verificationReport);
      if (res.paperType === 'full-board') {
        setGeneratedBoardPaper(res.paper);
      } else {
        setGeneratedMiniPaper(res.paper);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to generate paper.');
    } finally {
      setLoadingPaperLabel(null);
    }
  };

  const handleLaunchAiUnlimited = async (
    modeKey: 'stream' | 'incorrect' | 'weak' | 'bookmarks' | 'mixed',
    label: string
  ) => {
    setErrorMessage(null);
    setLoadingUnlimitedLabel(label);
    try {
      let targetSubj: SubjectId | 'mixed' = 'mixed';
      let targetChapter = 'all';
      let targetTopic = '';
      let quizTitle = '';
      let source: QuizConfig['source'] = 'ai-unlimited';

      if (modeKey === 'stream') {
        targetSubj = subject;
        targetChapter = chapterId;
        targetTopic = topic.trim();
        quizTitle = `Unlimited AI Practice · ${subject === 'mixed' ? 'All 4 Subjects' : SUBJECT_METAS[subject].name}`;
      } else if (modeKey === 'mixed') {
        targetSubj = 'mixed';
        targetChapter = 'all';
        quizTitle = `Random Mixed Social Science Set (${unlimitedCount} Qs)`;
      } else if (modeKey === 'weak') {
        source = 'weak-topics';
        if (weakChapterList.length > 0) {
          const picked = weakChapterList[0];
          targetSubj = picked.subject;
          targetChapter = picked.chapterId;
          quizTitle = `Weak Chapter AI Repair · ${picked.chapterName}`;
        } else {
          targetSubj = 'mixed';
          quizTitle = 'Weak Topic & HOTS AI Repair';
        }
      } else if (modeKey === 'bookmarks') {
        source = 'bookmarks';
        if (bookmarkedTopics.items.length > 0) {
          const sample = bookmarkedTopics.items[0];
          targetSubj = bookmarkedTopics.chapters.length === 1 ? sample.subject : 'mixed';
          targetChapter = bookmarkedTopics.chapters.length === 1 ? sample.chapterId : 'all';
          targetTopic = bookmarkedTopics.topics.join(', ');
          quizTitle = `Bookmarked Topics Fresh Set (${unlimitedCount} Qs)`;
        } else {
          targetSubj = subject;
          targetChapter = chapterId;
          quizTitle = `Topic Practice Fresh Set (${unlimitedCount} Qs)`;
        }
      } else if (modeKey === 'incorrect') {
        source = 'incorrect';
        if (incorrectItems.length > 0) {
          const sample = incorrectItems[0];
          const uniqChapters = Array.from(new Set(incorrectItems.map((q) => q.chapterId)));
          targetSubj = uniqChapters.length === 1 ? sample.subject : 'mixed';
          targetChapter = uniqChapters.length === 1 ? sample.chapterId : 'all';
          targetTopic = Array.from(new Set(incorrectItems.map((q) => q.topic))).slice(0, 5).join(', ');
          quizTitle = `Incorrect Concepts Fresh Drill (${unlimitedCount} Qs)`;
        } else {
          targetSubj = 'mixed';
          quizTitle = `Mistake Prevention Mixed Drill (${unlimitedCount} Qs)`;
        }
      }

      const res = await generateNewQuestions({
        subject: targetSubj,
        chapterId: targetChapter,
        topic: targetTopic,
        difficulty: modeKey === 'weak' && weakChapterList.length === 0 ? 'hard' : unlimitedDifficulty,
        questionType: 'mcq',
        count: Math.min(15, unlimitedCount),
      });

      onQuestionsUpdated();
      onLaunchQuiz(
        {
          id: `ai-quiz-${Date.now()}`,
          title: quizTitle,
          source,
          mode: 'practice',
          subject: targetSubj === 'mixed' ? 'all' : targetSubj,
          chapterId: targetChapter,
          difficulty: unlimitedDifficulty,
          topic: targetTopic,
          questionType: 'mcq',
          questionCount: res.questions.length,
          durationSeconds: Math.max(10, res.questions.length) * 60,
        },
        res.questions
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to start AI practice session.');
    } finally {
      setLoadingUnlimitedLabel(null);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const objectiveGenerated = useMemo(
    () =>
      generatedQuestions.filter(
        (q) => Array.isArray(q.options) && q.options.length >= 2 && typeof q.correctIndex === 'number'
      ),
    [generatedQuestions]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-2">
          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
            CBSE Class 10 2026–27 · AI Question & Paper Generation System · Spelling & Grammar Verified
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-50">
            AI Question & Exam Paper Generator
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 max-w-3xl">
            Generate original, NCERT-verified Social Science questions across all 13 CBSE formats, build fresh 30-mark subject or 80-mark full board mock papers, and launch unlimited non-repeating practice sessions.
          </p>
        </div>

        <button
          type="button"
          disabled={loadingQuestions}
          onClick={handleGenerateQuestions}
          className="whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60 transition-colors"
        >
          {loadingQuestions ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          GENERATE NEW QUESTIONS
        </button>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 flex items-start gap-3 text-sm text-red-800 dark:text-red-200">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="flex-1">{errorMessage}</div>
        </div>
      )}

      {/* SECTION 1: GENERATE NEW QUESTIONS */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-50">
              1. Generate New Syllabus-Compliant Questions
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400">
              Select subject, chapter, topic, difficulty level, CBSE question format, and count. Every batch runs through automatic spelling, grammar, and NCERT alignment verification.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Subject */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">Subject</label>
            <select
              value={subject}
              onChange={(e) => handleSubjectChange(e.target.value as SubjectId | 'mixed')}
              className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            >
              {SUBJECT_ORDER.map((s) => (
                <option key={s} value={s}>
                  {SUBJECT_METAS[s].name} ({SUBJECT_METAS[s].bookTitle})
                </option>
              ))}
              <option value="mixed">Mixed (All 4 Social Science Subjects)</option>
            </select>
          </div>

          {/* Chapter */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">Chapter (Board-Eligible Only)</label>
            <select
              value={chapterId}
              onChange={(e) => {
                const nextId = e.target.value;
                setChapterId(nextId);
                setTopic('');
                if (nextId === 'geo-7' && questionType !== 'map-based' && questionType !== 'mcq') {
                  setQuestionType('map-based');
                }
              }}
              className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            >
              <option value="all">All Board-Exam Chapters in Scope ({availableChapters.length})</option>
              {availableChapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {subject === 'mixed' ? `${SUBJECT_METAS[c.subject].shortName} · ` : ''}Ch {c.number}: {c.title}
                </option>
              ))}
            </select>
          </div>

          {/* Topic */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">Topic (Optional or Select)</label>
            <input
              type="text"
              list="ai-topic-suggestions"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={
                activeChapter
                  ? `e.g., ${activeChapter.topics[0]}`
                  : 'Leave blank for balanced chapter coverage'
              }
              className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            />
            {activeChapter && (
              <datalist id="ai-topic-suggestions">
                {activeChapter.topics.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            )}
          </div>

          {/* Difficulty */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">Difficulty Level</label>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-stone-100 dark:bg-[#1c1a17]">
              {(['easy', 'medium', 'hard'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`py-2 rounded-lg text-xs font-semibold capitalize transition-colors ${
                    difficulty === lvl
                      ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Question Type */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">
              Question Type {chapterId === 'geo-7' ? '(Map Work Only)' : ''}
            </label>
            <select
              value={effectiveQuestionType}
              onChange={(e) => setQuestionType(e.target.value as Exclude<QuestionCategory, 'pyq-style'>)}
              className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            >
              {allowedQuestionTypes.map((t) => (
                <option key={t} value={t}>
                  {QUESTION_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          {/* Number of Questions */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">Number of Questions</label>
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            >
              {[1, 3, 5, 8, 10, 12, 15].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'Question' : 'Questions'}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Board-Exam Syllabus Gate Notice */}
        {(activeChapter || excludedChaptersForSubject.length > 0) && (
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#1c1a17] p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                CBSE 2026–27 Board-Exam Syllabus Filter Active
              </span>
              {onOpenSyllabusAudit && (
                <button
                  type="button"
                  onClick={onOpenSyllabusAudit}
                  className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  Inspect Full Syllabus Audit →
                </button>
              )}
            </div>

            {activeChapter && (
              <div className="space-y-1.5">
                <div className="text-stone-700 dark:text-stone-300">
                  <strong className="text-stone-900 dark:text-stone-100">Prescribed Topics:</strong>{' '}
                  {activeChapter.boardExamTopics.join(' · ')}
                </div>
                {activeChapter.prescribedMapItems && activeChapter.prescribedMapItems.length > 0 && (
                  <div className="text-sky-700 dark:text-sky-400 flex items-start gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>
                      <strong>Map Work:</strong> {activeChapter.prescribedMapItems.join(' · ')}
                    </span>
                  </div>
                )}
                {activeChapter.excludedTopics.length > 0 && (
                  <div className="text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>
                      <strong>Blocked (“Not for Board Examination”):</strong>{' '}
                      {activeChapter.excludedTopics.map((e) => e.topic).join(' · ')}
                    </span>
                  </div>
                )}
              </div>
            )}

            {excludedChaptersForSubject.length > 0 && (
              <div className="text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>
                  <strong>Excluded from {SUBJECT_METAS[subject as SubjectId].name} Board Exam:</strong>{' '}
                  {excludedChaptersForSubject.map((c) => `Ch ${c.number}: ${c.title} (${c.syllabusStatus})`).join(', ')} — labelled “Not for Board Examination”.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Difficulty Guide + Primary Generate Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-stone-200 dark:border-stone-800">
          <div className="text-xs text-stone-600 dark:text-stone-400">
            {difficulty === 'easy' &&
              'Easy: Direct NCERT knowledge, core terms, dates, and clear foundational definitions.'}
            {difficulty === 'medium' &&
              'Medium: Standard CBSE board questions, Assertion–Reason, application, and competency scenarios.'}
            {difficulty === 'hard' &&
              'Hard: Analytical HOTS, complex source/case reasoning, and multi-concept Class 10 synthesis without out-of-syllabus jargon.'}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={loadingQuestions}
              onClick={handleGenerateQuestions}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {loadingQuestions ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              GENERATE NEW QUESTIONS
            </button>
            <button
              type="button"
              disabled={loadingSingle || loadingQuestions}
              onClick={handleGenerateAnotherSingle}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-stone-700 px-4 py-2.5 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50"
            >
              {loadingSingle ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Generate Another Question
            </button>
          </div>
        </div>

        {/* Verification & Generated Output */}
        {verificationReport && (
          <div className="rounded-xl border border-emerald-600/30 bg-emerald-500/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              <span>
                Quality Verification Passed · Spelling Checked · Grammar Checked · CBSE 2026–27 Board-Only Aligned ({verificationReport.totalVerified} verified
                {verificationReport.rejectedOutOfSyllabusCount
                  ? `, ${verificationReport.rejectedOutOfSyllabusCount} out-of-syllabus rejected`
                  : ''}
                )
              </span>
            </div>
            {objectiveGenerated.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onLaunchQuiz(
                    {
                      id: `ai-batch-${Date.now()}`,
                      title: `AI Generated Set (${objectiveGenerated.length} Qs)`,
                      source: 'ai-generated',
                      mode: 'practice',
                      subject: subject === 'mixed' ? 'all' : subject,
                      chapterId,
                      difficulty,
                      topic,
                      questionType: effectiveQuestionType,
                      questionCount: objectiveGenerated.length,
                      durationSeconds: Math.max(5, objectiveGenerated.length) * 60,
                    },
                    objectiveGenerated
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Play className="h-3.5 w-3.5" />
                Practice This Batch ({objectiveGenerated.length} Qs)
              </button>
            )}
          </div>
        )}

        {generatedQuestions.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
              <span className="font-semibold text-stone-700 dark:text-stone-200">
                Showing {generatedQuestions.length} Recently Generated Questions (Saved to Question Bank)
              </span>
              <button
                type="button"
                onClick={() => {
                  clearAiGeneratedQuestions();
                  setGeneratedQuestions([]);
                  setVerificationReport(null);
                  onQuestionsUpdated();
                }}
                className="text-stone-500 hover:text-red-600 font-medium"
              >
                Clear Saved AI History
              </button>
            </div>

            {generatedQuestions.map((q) => {
              const expanded = expandedIds.has(q.id);
              const isBookmarked = bookmarks.includes(q.id);
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#1c1a17] p-4 sm:p-5 space-y-3"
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
                      {q.qualityVerified && (
                        <>
                          <span className="mx-2">·</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">Spelling & Grammar Verified</span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q.id)}
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isBookmarked ? 'text-amber-600 dark:text-amber-400' : 'text-stone-500'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                      {isBookmarked ? 'Bookmarked' : 'Bookmark'}
                    </button>
                  </div>

                  {q.passage && (
                    <p className="text-xs italic text-stone-700 dark:text-stone-300 bg-white dark:bg-[#25221e] p-3 rounded-lg border border-stone-200 dark:border-stone-800">
                      “{q.passage}”
                    </p>
                  )}

                  {q.matchPairs && q.matchPairs.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg bg-white dark:bg-[#25221e] p-3 border border-stone-200 dark:border-stone-800 text-xs">
                      {q.matchPairs.map((pair, pIdx) => (
                        <div key={pIdx} className="flex items-center justify-between gap-3">
                          <span className="font-medium">{pair.left}</span>
                          <span className="text-stone-500">{pair.right}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="text-sm sm:text-base font-medium text-stone-900 dark:text-stone-50 whitespace-pre-line">
                    {q.prompt}
                  </p>

                  {q.options && q.options.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
                      {q.options.map((opt, idx) => (
                        <div
                          key={idx}
                          className={`rounded-lg border px-3 py-2 ${
                            expanded && idx === q.correctIndex
                              ? 'border-emerald-600 bg-emerald-500/10 font-semibold text-stone-900 dark:text-stone-50'
                              : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-[#25221e]'
                          }`}
                        >
                          ({String.fromCharCode(65 + idx)}) {opt}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-stone-500">
                      Topic: {q.topic} · Syllabus: {q.syllabusStatus}
                    </span>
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
                          View Answer & Explanation <ChevronDown className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  </div>

                  {expanded && (
                    <div className="rounded-xl border border-emerald-600/25 bg-emerald-500/5 p-4 space-y-2 text-xs sm:text-sm">
                      <div className="font-semibold text-emerald-800 dark:text-emerald-300">
                        Answer: {q.correctAnswer}
                      </div>
                      <p className="text-stone-700 dark:text-stone-300">{q.explanation}</p>
                      {q.markingPoints && q.markingPoints.length > 0 && (
                        <ul className="space-y-1 text-stone-700 dark:text-stone-300">
                          {q.markingPoints.map((mp, i) => (
                            <li key={i}>• {mp}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 2: GENERATE NEW QUESTION PAPERS */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 sm:p-7 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-50">
              2. Generate New Question Papers
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
              Generate brand-new 30-mark timed practice papers (15 Qs · custom practice structure) or an official 80-mark 3-hour Full Syllabus Mock Paper (38 Qs · 4 CBSE sections).
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-stone-500 font-medium">Paper Difficulty:</span>
            <div className="inline-flex rounded-xl bg-stone-100 dark:bg-[#1c1a17] p-1">
              {(['easy', 'medium', 'hard'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setPaperDifficulty(lvl)}
                  className={`px-3 py-1.5 rounded-lg font-semibold capitalize ${
                    paperDifficulty === lvl
                      ? 'bg-white dark:bg-[#25221e] text-stone-900 dark:text-stone-100 shadow-xs'
                      : 'text-stone-500'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Three Dedicated Difficulty Paper Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            disabled={loadingPaperLabel !== null}
            onClick={() => handleGeneratePaper('easy-paper', 'mixed-mini', 'easy')}
            className="rounded-xl border border-emerald-600/30 bg-emerald-500/5 hover:bg-emerald-500/10 p-4 text-left space-y-1 transition-colors disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-base font-bold text-stone-900 dark:text-stone-50">
                Generate New Easy Paper
              </span>
              {loadingPaperLabel === 'easy-paper' ? (
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              ) : (
                <FileText className="h-4 w-4 text-emerald-600" />
              )}
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              15 Qs · 30 Marks · Foundation NCERT concepts & definitions
            </p>
          </button>

          <button
            type="button"
            disabled={loadingPaperLabel !== null}
            onClick={() => handleGeneratePaper('medium-paper', 'mixed-mini', 'medium')}
            className="rounded-xl border border-amber-600/30 bg-amber-500/5 hover:bg-amber-500/10 p-4 text-left space-y-1 transition-colors disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-base font-bold text-stone-900 dark:text-stone-50">
                Generate New Medium Paper
              </span>
              {loadingPaperLabel === 'medium-paper' ? (
                <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
              ) : (
                <FileText className="h-4 w-4 text-amber-600" />
              )}
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              15 Qs · 30 Marks · Standard CBSE application & competency
            </p>
          </button>

          <button
            type="button"
            disabled={loadingPaperLabel !== null}
            onClick={() => handleGeneratePaper('hard-paper', 'mixed-mini', 'hard')}
            className="rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] hover:border-emerald-600 p-4 text-left space-y-1 transition-colors disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-base font-bold text-stone-900 dark:text-stone-50">
                Generate New Hard Paper
              </span>
              {loadingPaperLabel === 'hard-paper' ? (
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              ) : (
                <FileText className="h-4 w-4 text-stone-700 dark:text-stone-300" />
              )}
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              15 Qs · 30 Marks · HOTS analytical reasoning & source synthesis
            </p>
          </button>
        </div>

        {/* Separate Subject Papers + Mixed Paper + Full Syllabus Mock Paper */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SUBJECT_ORDER.map((s) => (
            <button
              key={s}
              type="button"
              disabled={loadingPaperLabel !== null}
              onClick={() => handleGeneratePaper(`subj-${s}`, 'subject-mini', paperDifficulty, s)}
              className="rounded-xl border border-stone-200 dark:border-stone-700 p-4 text-left hover:border-emerald-600 transition-colors flex items-center justify-between gap-3 disabled:opacity-50"
            >
              <div>
                <div className="font-semibold text-sm text-stone-900 dark:text-stone-100">
                  Generate {SUBJECT_METAS[s].name} Paper
                </div>
                <div className="text-xs text-stone-500 capitalize">
                  {paperDifficulty} · 15 Qs · 30M · 30 Min
                </div>
              </div>
              {loadingPaperLabel === `subj-${s}` ? (
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600 shrink-0" />
              ) : (
                <BookOpen className="h-4 w-4 text-stone-500 shrink-0" />
              )}
            </button>
          ))}

          <button
            type="button"
            disabled={loadingPaperLabel !== null}
            onClick={() => handleGeneratePaper('mixed-social', 'mixed-mini', paperDifficulty)}
            className="rounded-xl border border-stone-200 dark:border-stone-700 p-4 text-left hover:border-emerald-600 transition-colors flex items-center justify-between gap-3 disabled:opacity-50"
          >
            <div>
              <div className="font-semibold text-sm text-stone-900 dark:text-stone-100">
                Generate Mixed Social Science Paper
              </div>
              <div className="text-xs text-stone-500 capitalize">
                {paperDifficulty} · All 4 Subjects · 30M · 30 Min
              </div>
            </div>
            {loadingPaperLabel === 'mixed-social' ? (
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600 shrink-0" />
            ) : (
              <Layers className="h-4 w-4 text-emerald-600 shrink-0" />
            )}
          </button>

          <button
            type="button"
            disabled={loadingPaperLabel !== null}
            onClick={() => handleGeneratePaper('full-board-mock', 'full-board', paperDifficulty)}
            className="rounded-xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 p-4 text-left hover:opacity-95 transition-opacity flex items-center justify-between gap-3 disabled:opacity-50"
          >
            <div>
              <div className="font-bold text-sm">Generate Full Syllabus Mock Paper</div>
              <div className="text-xs opacity-80 capitalize">
                Official CBSE 2026–27 · 80M · 38 Qs · 3 Hours ({paperDifficulty})
              </div>
            </div>
            {loadingPaperLabel === 'full-board-mock' ? (
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            ) : (
              <Sparkles className="h-4 w-4 shrink-0" />
            )}
          </button>
        </div>

        {/* Ready Generated Papers */}
        {(generatedMiniPaper || generatedBoardPaper) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
            {generatedMiniPaper && (
              <div className="rounded-xl border border-emerald-600/35 bg-emerald-500/5 p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                      {generatedMiniPaper.paperCode} · {generatedMiniPaper.questionCount} Qs · {generatedMiniPaper.maxMarks} Marks
                    </div>
                    <h3 className="font-display text-lg font-bold">{generatedMiniPaper.title}</h3>
                    <p className="text-xs text-stone-600 dark:text-stone-300 mt-1">{generatedMiniPaper.subtitle}</p>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                </div>

                {paperVerification && (
                  <div className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                    Spelling, grammar & CBSE 2026–27 syllabus alignment verified
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onStartGeneratedMiniPaper(generatedMiniPaper)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Attempt 30-Min Exam
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewMiniSolutions(generatedMiniPaper, 'answer-key')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-semibold"
                  >
                    <FileCheck2 className="h-3.5 w-3.5" />
                    Answer Key
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewMiniSolutions(generatedMiniPaper, 'paper')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-semibold"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print Paper
                  </button>
                </div>
              </div>
            )}

            {generatedBoardPaper && (
              <div className="rounded-xl border border-amber-600/35 bg-amber-500/5 p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono text-amber-700 dark:text-amber-400">
                      {generatedBoardPaper.paperCode} · {generatedBoardPaper.questionCount} Qs · {generatedBoardPaper.maxMarks} Marks
                    </div>
                    <h3 className="font-display text-lg font-bold">{generatedBoardPaper.title}</h3>
                    <p className="text-xs text-stone-600 dark:text-stone-300 mt-1">{generatedBoardPaper.subtitle}</p>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-amber-600 shrink-0" />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onStartGeneratedBoardPaper(generatedBoardPaper)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Attempt 3-Hour Mock
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewBoardSolutions(generatedBoardPaper, 'marking-scheme')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-semibold"
                  >
                    <FileCheck2 className="h-3.5 w-3.5" />
                    Marking Scheme
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewBoardSolutions(generatedBoardPaper, 'paper')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-semibold"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print Paper
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* SECTION 3: UNLIMITED PRACTICE MODE */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#25221e] p-6 sm:p-7 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
              Non-Repeating Session Memory · Instant Generation Inside Quizzes
            </div>
            <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-50">
              3. UNLIMITED PRACTICE
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
              Launch fresh AI-generated drills targeting your incorrect questions, weak chapters, or bookmarked topics. Inside every Unlimited session, generate another fresh question or a brand-new set without repeating earlier prompts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={unlimitedCount}
              onChange={(e) => setUnlimitedCount(Number(e.target.value))}
              className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 font-semibold"
            >
              <option value={5}>5 Questions</option>
              <option value={10}>10 Questions</option>
              <option value={15}>15 Questions</option>
            </select>
            <select
              value={unlimitedDifficulty}
              onChange={(e) => setUnlimitedDifficulty(e.target.value as DifficultyLevel)}
              className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#1c1a17] px-3 py-2 font-semibold"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            disabled={loadingUnlimitedLabel !== null}
            onClick={() => handleLaunchAiUnlimited('stream', 'stream')}
            className="rounded-xl border border-stone-200 dark:border-stone-700 p-5 text-left hover:border-emerald-600 transition-colors space-y-2 disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <InfinityIcon className="h-5 w-5 text-emerald-600" />
              {loadingUnlimitedLabel === 'stream' && <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />}
            </div>
            <div className="font-display text-lg font-bold">Unlimited AI Stream</div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Start an interactive practice session and click “Generate Another Question” anytime to keep going endlessly.
            </p>
          </button>

          <button
            type="button"
            disabled={loadingUnlimitedLabel !== null}
            onClick={() => handleLaunchAiUnlimited('incorrect', 'incorrect')}
            className="rounded-xl border border-stone-200 dark:border-stone-700 p-5 text-left hover:border-emerald-600 transition-colors space-y-2 disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <RotateCcw className="h-5 w-5 text-red-600" />
              {loadingUnlimitedLabel === 'incorrect' && <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />}
            </div>
            <div className="font-display text-lg font-bold">
              Practice Incorrect Topics ({incorrectItems.length})
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Generates fresh variations on concepts from your recorded incorrect answers so you truly master them.
            </p>
          </button>

          <button
            type="button"
            disabled={loadingUnlimitedLabel !== null}
            onClick={() => handleLaunchAiUnlimited('weak', 'weak')}
            className="rounded-xl border border-stone-200 dark:border-stone-700 p-5 text-left hover:border-emerald-600 transition-colors space-y-2 disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <Target className="h-5 w-5 text-amber-600" />
              {loadingUnlimitedLabel === 'weak' && <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />}
            </div>
            <div className="font-display text-lg font-bold">
              Practice Weak Chapters ({weakChapterList.length})
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Targets chapters below 70% accuracy with fresh NCERT practice questions (or HOTS challenges).
            </p>
          </button>

          <button
            type="button"
            disabled={loadingUnlimitedLabel !== null}
            onClick={() => handleLaunchAiUnlimited('bookmarks', 'bookmarks')}
            className="rounded-xl border border-stone-200 dark:border-stone-700 p-5 text-left hover:border-emerald-600 transition-colors space-y-2 disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <Bookmark className="h-5 w-5 text-amber-600" />
              {loadingUnlimitedLabel === 'bookmarks' && <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />}
            </div>
            <div className="font-display text-lg font-bold">
              From Bookmarked Topics ({bookmarkedTopics.count})
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Generates brand-new questions matched to the chapters and topics of your bookmarked items.
            </p>
          </button>

          <button
            type="button"
            disabled={loadingUnlimitedLabel !== null}
            onClick={() => handleLaunchAiUnlimited('mixed', 'mixed')}
            className="rounded-xl border border-stone-200 dark:border-stone-700 p-5 text-left hover:border-emerald-600 transition-colors space-y-2 md:col-span-2 lg:col-span-2 disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <Shuffle className="h-5 w-5 text-emerald-600" />
              {loadingUnlimitedLabel === 'mixed' && <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />}
            </div>
            <div className="font-display text-lg font-bold">
              Create Random Mixed-Subject Test ({unlimitedCount} Qs)
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Generates a fresh, non-repeating mixed quiz spanning History, Geography, Political Science, and Economics.
            </p>
          </button>
        </div>
      </section>
    </div>
  );
};
