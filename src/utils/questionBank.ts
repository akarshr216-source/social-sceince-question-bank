import historyQuestionsRaw from '../questions/history.json';
import geographyQuestionsRaw from '../questions/geography.json';
import polSciQuestionsRaw from '../questions/political-science.json';
import economicsQuestionsRaw from '../questions/economics.json';
import { isChapterBoardEligible, isTopicExcludedForChapter } from '../data/syllabusAudit';
import { DifficultyLevel, QuestionCategory, QuestionItem, SubjectId } from '../types';
import { getTodayKey, loadAiGeneratedQuestions, loadImportedQuestions } from './storage';

const BASE_BANK: QuestionItem[] = [
  ...(historyQuestionsRaw as QuestionItem[]),
  ...(geographyQuestionsRaw as QuestionItem[]),
  ...(polSciQuestionsRaw as QuestionItem[]),
  ...(economicsQuestionsRaw as QuestionItem[]),
];

export function isQuestionBoardEligible(q: QuestionItem): boolean {
  if (!isChapterBoardEligible(q.chapterId)) return false;
  const combinedText = `${q.topic ?? ''} ${q.prompt ?? ''} ${q.passage ?? ''} ${q.correctAnswer ?? ''} ${q.explanation ?? ''}`;
  return !isTopicExcludedForChapter(q.chapterId, combinedText);
}

export function getAllQuestions(): QuestionItem[] {
  const imported = loadImportedQuestions();
  const aiGenerated = loadAiGeneratedQuestions();
  return [...aiGenerated, ...imported, ...BASE_BANK].filter(isQuestionBoardEligible);
}

export function getObjectiveQuestions(pool?: QuestionItem[]): QuestionItem[] {
  const src = pool ?? getAllQuestions();
  return src.filter((q) => Array.isArray(q.options) && q.options.length >= 2 && typeof q.correctIndex === 'number');
}

export function getQuestionsBySubject(subject: SubjectId): QuestionItem[] {
  return getAllQuestions().filter((q) => q.subject === subject);
}

export function getQuestionsByChapter(chapterId: string): QuestionItem[] {
  return getAllQuestions().filter((q) => q.chapterId === chapterId);
}

export function getOswaalQuestions(): QuestionItem[] {
  return getAllQuestions().filter((q) => q.source === 'Oswaal-Style Original' || q.source === 'User Imported');
}

export function filterQuestions(params: {
  subject?: SubjectId | 'all';
  chapterId?: string;
  type?: QuestionCategory | 'all';
  difficulty?: DifficultyLevel | 'all';
  source?: string;
  search?: string;
  onlyImportant?: boolean;
  onlyFrequentlyTested?: boolean;
}): QuestionItem[] {
  const qList = getAllQuestions();
  const s = (params.search ?? '').trim().toLowerCase();

  return qList.filter((q) => {
    if (params.subject && params.subject !== 'all' && q.subject !== params.subject) return false;
    if (params.chapterId && params.chapterId !== 'all' && q.chapterId !== params.chapterId) return false;
    if (params.type && params.type !== 'all' && q.type !== params.type) return false;
    if (params.difficulty && params.difficulty !== 'all' && q.difficulty !== params.difficulty) return false;
    if (params.source && params.source !== 'all' && q.source !== params.source) return false;
    if (params.onlyImportant && !q.isImportant) return false;
    if (params.onlyFrequentlyTested && !q.isFrequentlyTested) return false;
    if (s) {
      const hay = `${q.prompt} ${q.chapterName} ${q.topic} ${q.correctAnswer} ${q.explanation}`.toLowerCase();
      if (!hay.includes(s)) return false;
    }
    return true;
  });
}

export function shuffleQuestions<T>(items: T[], seed?: number): T[] {
  const arr = [...items];
  if (typeof seed === 'number') {
    let s = seed;
    for (let i = arr.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) % 4294967296;
      const j = s % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getDailyQuizQuestions(count = 10): QuestionItem[] {
  const today = getTodayKey();
  let seed = 0;
  for (let i = 0; i < today.length; i++) {
    seed = (seed * 31 + today.charCodeAt(i)) % 1000000007;
  }
  const obj = getObjectiveQuestions();
  // Pick balanced across all 4 subjects
  const subjects: SubjectId[] = ['history', 'geography', 'political-science', 'economics'];
  const picked: QuestionItem[] = [];
  subjects.forEach((subj, idx) => {
    const pool = shuffleQuestions(
      obj.filter((q) => q.subject === subj),
      seed + idx * 97
    );
    picked.push(...pool.slice(0, idx < 2 ? 3 : 2));
  });
  return shuffleQuestions(picked, seed + 503).slice(0, count);
}

export const QUESTION_TYPE_LABELS: Record<QuestionCategory, string> = {
  mcq: 'MCQ',
  'assertion-reason': 'Assertion–Reason',
  'true-false': 'True / False',
  'fill-blank': 'Fill in the Blanks',
  'match-following': 'Match the Following',
  'source-based': 'Source-Based',
  'case-based': 'Case-Based',
  'competency-based': 'Competency-Based',
  'map-based': 'Map-Based',
  '2-mark': '2-Mark VSA',
  '3-mark': '3-Mark SA',
  '5-mark': '5-Mark LA',
  hots: 'HOTS',
  'pyq-style': 'Board Pattern',
};
