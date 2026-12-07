import { CHAPTERS } from '../data/syllabus';
import { DifficultyLevel, QuestionCategory, QuestionItem, QuizAttemptRecord, SubjectId } from '../types';
import { getAllQuestions, getQuestionsByChapter, shuffleQuestions } from './questionBank';

export const CHAPTERS_WITH_PRESCRIBED_MAPS = new Set(['hist-2', 'geo-1', 'geo-3', 'geo-4', 'geo-5', 'geo-6', 'geo-7']);

export interface ChapterQuizPreset {
  questions: number;
  minutes: number;
  label: string;
}

export const CHAPTER_QUIZ_PRESETS: ChapterQuizPreset[] = [
  { questions: 5, minutes: 10, label: '5 Questions · 10 Minutes' },
  { questions: 10, minutes: 15, label: '10 Questions · 15 Minutes' },
  { questions: 15, minutes: 20, label: '15 Questions · 20 Minutes' },
  { questions: 20, minutes: 25, label: '20 Questions · 25 Minutes' },
  { questions: 30, minutes: 30, label: '30 Questions · 30 Minutes' },
];

export type ChapterCompletionStatus = 'Not Started' | 'In Progress' | 'Completed' | 'Needs Revision';

export interface ChapterPerformanceSummary {
  chapterId: string;
  status: ChapterCompletionStatus;
  totalQuizzes: number;
  bestScorePct: number | null;
  bestScoreLabel: string | null;
  latestScorePct: number | null;
  averagePct: number | null;
  easyAccuracy: number | null;
  mediumAccuracy: number | null;
  hardAccuracy: number | null;
  correctAnswers: number;
  incorrectAnswers: number;
  unattemptedQuestions: number;
  weakTopics: { topic: string; accuracy: number; total: number }[];
  strongTopics: { topic: string; accuracy: number; total: number }[];
  attemptedQuestionIds: Set<string>;
}

const ALL_QUIZ_TYPES: QuestionCategory[] = [
  'mcq',
  'assertion-reason',
  'true-false',
  'fill-blank',
  'match-following',
  'source-based',
  'case-based',
  'map-based',
  'competency-based',
  '2-mark',
  '3-mark',
  '5-mark',
  'hots',
];

export function getAllowedQuestionTypesForChapter(chapterId: string): QuestionCategory[] {
  if (chapterId === 'geo-7') {
    return ['map-based', 'mcq', 'true-false', 'fill-blank', 'match-following', 'case-based', 'assertion-reason'];
  }
  const hasMap = CHAPTERS_WITH_PRESCRIBED_MAPS.has(chapterId);
  return ALL_QUIZ_TYPES.filter((t) => (t === 'map-based' ? hasMap : true));
}

export function getChapterPerformance(
  chapterId: string,
  quizAttempts: QuizAttemptRecord[],
  completionTarget = 70
): ChapterPerformanceSummary {
  const dedicated = quizAttempts.filter((a) => a.chapterBreakdown && Boolean(a.chapterBreakdown[chapterId]));
  const chapterDirectQuizzes = quizAttempts.filter((a) => a.chapterBreakdown && Object.keys(a.chapterBreakdown).length === 1 && Boolean(a.chapterBreakdown[chapterId]));

  let correctAnswers = 0;
  let incorrectAnswers = 0;
  let unattemptedQuestions = 0;
  let pctSum = 0;
  let bestScorePct: number | null = null;
  let bestScoreLabel: string | null = null;
  let latestScorePct: number | null = null;

  const diffAgg: Record<DifficultyLevel, { c: number; t: number }> = {
    easy: { c: 0, t: 0 },
    medium: { c: 0, t: 0 },
    hard: { c: 0, t: 0 },
  };
  const topicAgg = new Map<string, { c: number; t: number }>();
  const attemptedQuestionIds = new Set<string>();

  for (const att of dedicated) {
    const chStat = att.chapterBreakdown[chapterId];
    if (!chStat) continue;

    for (const id of att.questionIds) {
      attemptedQuestionIds.add(id);
    }

    const isDirect = Object.keys(att.chapterBreakdown).length === 1;
    const attPct = isDirect
      ? att.percentage
      : chStat.total > 0
      ? Math.round((chStat.correct / chStat.total) * 100)
      : 0;

    if (latestScorePct === null) {
      latestScorePct = attPct;
    }
    pctSum += attPct;
    if (bestScorePct === null || attPct > bestScorePct) {
      bestScorePct = attPct;
      bestScoreLabel = isDirect ? `${att.scoreObtained}/${att.maxScore}` : `${chStat.correct}/${chStat.total}`;
    }

    if (isDirect) {
      correctAnswers += att.correctCount;
      const unatt = att.unattemptedCount ?? 0;
      unattemptedQuestions += unatt;
      const inc = att.incorrectCount ?? Math.max(0, att.totalQuestions - att.correctCount - unatt);
      incorrectAnswers += inc;
    } else {
      correctAnswers += chStat.correct;
      incorrectAnswers += Math.max(0, chStat.total - chStat.correct);
    }

    if (att.difficultyBreakdown) {
      for (const lvl of ['easy', 'medium', 'hard'] as const) {
        const dStat = att.difficultyBreakdown[lvl];
        if (dStat && (isDirect || att.difficulty === lvl)) {
          diffAgg[lvl].c += dStat.correct;
          diffAgg[lvl].t += dStat.total;
        }
      }
    } else if (att.difficulty !== 'mixed') {
      diffAgg[att.difficulty].c += chStat.correct;
      diffAgg[att.difficulty].t += chStat.total;
    }

    if (att.topicBreakdown) {
      for (const [topic, tStat] of Object.entries(att.topicBreakdown)) {
        if (tStat.chapterId === chapterId) {
          const prev = topicAgg.get(topic) ?? { c: 0, t: 0 };
          topicAgg.set(topic, { c: prev.c + tStat.correct, t: prev.t + tStat.total });
        }
      }
    }
  }

  const averagePct = dedicated.length > 0 ? Math.round(pctSum / dedicated.length) : null;
  const easyAccuracy = diffAgg.easy.t > 0 ? Math.round((diffAgg.easy.c / diffAgg.easy.t) * 100) : null;
  const mediumAccuracy = diffAgg.medium.t > 0 ? Math.round((diffAgg.medium.c / diffAgg.medium.t) * 100) : null;
  const hardAccuracy = diffAgg.hard.t > 0 ? Math.round((diffAgg.hard.c / diffAgg.hard.t) * 100) : null;

  const weakTopics: { topic: string; accuracy: number; total: number }[] = [];
  const strongTopics: { topic: string; accuracy: number; total: number }[] = [];
  topicAgg.forEach((v, topic) => {
    const acc = v.t > 0 ? Math.round((v.c / v.t) * 100) : 0;
    if (acc < completionTarget) {
      weakTopics.push({ topic, accuracy: acc, total: v.t });
    } else {
      strongTopics.push({ topic, accuracy: acc, total: v.t });
    }
  });

  weakTopics.sort((a, b) => a.accuracy - b.accuracy);
  strongTopics.sort((a, b) => b.accuracy - a.accuracy);

  let status: ChapterCompletionStatus = 'Not Started';
  if (dedicated.length > 0) {
    if (bestScorePct !== null && bestScorePct >= completionTarget) {
      status = 'Completed';
    } else if (latestScorePct !== null && latestScorePct < 50) {
      status = 'Needs Revision';
    } else {
      status = 'In Progress';
    }
  }

  return {
    chapterId,
    status,
    totalQuizzes: chapterDirectQuizzes.length || dedicated.length,
    bestScorePct,
    bestScoreLabel,
    latestScorePct,
    averagePct,
    easyAccuracy,
    mediumAccuracy,
    hardAccuracy,
    correctAnswers,
    incorrectAnswers,
    unattemptedQuestions,
    weakTopics: weakTopics.slice(0, 5),
    strongTopics: strongTopics.slice(0, 5),
    attemptedQuestionIds,
  };
}

export function buildChapterQuizSet(params: {
  chapterId: string;
  difficulty: DifficultyLevel | 'all';
  questionType: QuestionCategory | 'all' | 'mixed';
  count: number;
  excludeIds?: Set<string>;
}): QuestionItem[] {
  const pool = getQuestionsByChapter(params.chapterId).filter((q) => {
    if (params.difficulty !== 'all' && q.difficulty !== params.difficulty) return false;
    if (params.questionType !== 'all' && params.questionType !== 'mixed' && q.type !== params.questionType) return false;
    if (params.questionType === 'mixed') {
      // Keep mixed interactive quiz friendly by allowing all objective + case/source/short formats
      return true;
    }
    return true;
  });

  const unseen = params.excludeIds ? pool.filter((q) => !params.excludeIds!.has(q.id)) : pool;
  const seen = params.excludeIds ? pool.filter((q) => params.excludeIds!.has(q.id)) : [];
  const ordered = [...shuffleQuestions(unseen), ...shuffleQuestions(seen)];

  if (ordered.length >= params.count) {
    return ordered.slice(0, params.count);
  }

  // Fallback within the SAME chapter only (strictly never mix chapters!)
  const sameChapterPool = getQuestionsByChapter(params.chapterId).filter(
    (q) => !ordered.some((chosen) => chosen.id === q.id)
  );
  return [...ordered, ...shuffleQuestions(sameChapterPool)].slice(0, params.count);
}

export function buildRandomChapterChallenge(params: {
  subject: SubjectId;
  difficulty: DifficultyLevel | 'all';
  count: number;
}): { questions: QuestionItem[]; selectedChapterNames: string[] } {
  const subjectChapters = shuffleQuestions(
    CHAPTERS.filter((c) => c.subject === params.subject)
  );
  const pickedChapters = subjectChapters.slice(0, Math.min(3, subjectChapters.length));
  const pickedChapterIds = new Set(pickedChapters.map((c) => c.id));

  const pool = getAllQuestions().filter(
    (q) =>
      q.subject === params.subject &&
      pickedChapterIds.has(q.chapterId) &&
      (params.difficulty === 'all' || q.difficulty === params.difficulty) &&
      Array.isArray(q.options) &&
      q.options.length >= 2 &&
      typeof q.correctIndex === 'number'
  );

  // Deduplicate by prompt & id strictly
  const seenPrompts = new Set<string>();
  const uniquePool: QuestionItem[] = [];
  for (const item of shuffleQuestions(pool)) {
    const key = item.prompt.trim().toLowerCase();
    if (!seenPrompts.has(key)) {
      seenPrompts.add(key);
      uniquePool.push(item);
    }
  }

  return {
    questions: uniquePool.slice(0, params.count),
    selectedChapterNames: pickedChapters.map((c) => c.title),
  };
}

export function buildAllSubjectsMixedQuiz(params: {
  difficulty: DifficultyLevel | 'all';
  count: number;
}): QuestionItem[] {
  const subjects: SubjectId[] = ['history', 'geography', 'political-science', 'economics'];
  const allObj = getAllQuestions().filter(
    (q) =>
      (params.difficulty === 'all' || q.difficulty === params.difficulty) &&
      Array.isArray(q.options) &&
      q.options.length >= 2 &&
      typeof q.correctIndex === 'number'
  );

  const perSubject = Math.max(1, Math.ceil(params.count / 4));
  const seenIds = new Set<string>();
  const picked: QuestionItem[] = [];

  for (const s of subjects) {
    const subPool = shuffleQuestions(allObj.filter((q) => q.subject === s));
    for (const q of subPool.slice(0, perSubject)) {
      if (!seenIds.has(q.id)) {
        seenIds.add(q.id);
        picked.push(q);
      }
    }
  }

  return shuffleQuestions(picked).slice(0, params.count);
}
