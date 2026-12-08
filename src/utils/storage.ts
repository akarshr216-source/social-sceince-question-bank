import { FormalTestAttempt, QuestionItem, QuizAttemptRecord, StudentProgress } from '../types';

const PROGRESS_KEY = 'sst_study_hub_progress_v1';
const IMPORTED_QUESTIONS_KEY = 'sst_study_hub_imported_questions_v1';
const TEST_DRAFT_PREFIX = 'sst_study_hub_draft_v1_';

export function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createInitialProgress(): StudentProgress {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  return {
    theme: prefersDark ? 'dark' : 'light',
    chapterCompletionTarget: 70,
    bookmarks: [],
    incorrectBank: [],
    masteredFlashcards: [],
    dailyStreak: {
      completedDates: [],
      currentStreak: 0,
    },
    quizAttempts: [],
    formalAttempts: [],
    mapAttempts: [],
    mapCategoryStats: {},
  };
}

export function loadProgress(): StudentProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<StudentProgress>;
    const base = createInitialProgress();
    return {
      ...base,
      ...parsed,
      chapterCompletionTarget:
        typeof parsed.chapterCompletionTarget === 'number' ? parsed.chapterCompletionTarget : 70,
      dailyStreak: {
        ...base.dailyStreak,
        ...(parsed.dailyStreak ?? {}),
      },
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      incorrectBank: Array.isArray(parsed.incorrectBank) ? parsed.incorrectBank : [],
      masteredFlashcards: Array.isArray(parsed.masteredFlashcards) ? parsed.masteredFlashcards : [],
      quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : [],
      formalAttempts: Array.isArray(parsed.formalAttempts) ? parsed.formalAttempts : [],
      mapAttempts: Array.isArray(parsed.mapAttempts) ? parsed.mapAttempts : [],
      mapCategoryStats:
        parsed.mapCategoryStats && typeof parsed.mapCategoryStats === 'object'
          ? parsed.mapCategoryStats
          : {},
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: StudentProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function computeStreak(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;
  const set = new Set(completedDates);
  let streak = 0;
  const cursor = new Date();
  // Check today; if not completed today, check starting yesterday
  const todayStr = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
  if (!set.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (true) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if (!set.has(key)) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function loadImportedQuestions(): QuestionItem[] {
  try {
    const raw = localStorage.getItem(IMPORTED_QUESTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QuestionItem[]) : [];
  } catch {
    return [];
  }
}

export function saveImportedQuestions(items: QuestionItem[]): void {
  try {
    localStorage.setItem(IMPORTED_QUESTIONS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function clearImportedQuestions(): void {
  try {
    localStorage.removeItem(IMPORTED_QUESTIONS_KEY);
  } catch {
    // Ignore
  }
}

const AI_GENERATED_QUESTIONS_KEY = 'sst_study_hub_ai_questions_v1';

export function loadAiGeneratedQuestions(): QuestionItem[] {
  try {
    const raw = localStorage.getItem(AI_GENERATED_QUESTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QuestionItem[]) : [];
  } catch {
    return [];
  }
}

export function saveAiGeneratedQuestions(items: QuestionItem[]): void {
  try {
    localStorage.setItem(AI_GENERATED_QUESTIONS_KEY, JSON.stringify(items.slice(0, 300)));
  } catch {
    // Ignore storage limits
  }
}

export function appendAiGeneratedQuestions(items: QuestionItem[]): QuestionItem[] {
  const existing = loadAiGeneratedQuestions();
  const seenPrompts = new Set(existing.map((q) => q.prompt.trim().toLowerCase()));
  const fresh = items.filter((q) => !seenPrompts.has(q.prompt.trim().toLowerCase()));
  const merged = [...fresh, ...existing].slice(0, 300);
  saveAiGeneratedQuestions(merged);
  return merged;
}

export function clearAiGeneratedQuestions(): void {
  try {
    localStorage.removeItem(AI_GENERATED_QUESTIONS_KEY);
  } catch {
    // Ignore
  }
}

export interface TestDraftState {
  paperId: string;
  remainingSeconds: number;
  answers: Record<string, { selectedIndex?: number; textResponse?: string; choiceUsed?: 'A' | 'B' }>;
  markedForReview: string[];
  visitedIds: string[];
  currentIndex: number;
  savedAt: number;
}

export function loadTestDraft(paperId: string): TestDraftState | null {
  try {
    const raw = localStorage.getItem(`${TEST_DRAFT_PREFIX}${paperId}`);
    if (!raw) return null;
    return JSON.parse(raw) as TestDraftState;
  } catch {
    return null;
  }
}

export function saveTestDraft(draft: TestDraftState): void {
  try {
    localStorage.setItem(`${TEST_DRAFT_PREFIX}${draft.paperId}`, JSON.stringify(draft));
  } catch {
    // Ignore
  }
}

export function clearTestDraft(paperId: string): void {
  try {
    localStorage.removeItem(`${TEST_DRAFT_PREFIX}${paperId}`);
  } catch {
    // Ignore
  }
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeOverallStats(progress: StudentProgress) {
  const quizAttempts: QuizAttemptRecord[] = progress.quizAttempts;
  const formalAttempts: FormalTestAttempt[] = progress.formalAttempts;

  const totalTestsAttempted = quizAttempts.length + formalAttempts.length;
  let totalMarksObtained = 0;
  let totalMaxMarks = 0;
  let totalQuestionsSolved = 0;

  for (const q of quizAttempts) {
    totalMarksObtained += q.scoreObtained;
    totalMaxMarks += q.maxScore;
    totalQuestionsSolved += q.totalQuestions;
  }
  for (const f of formalAttempts) {
    totalMarksObtained += f.totalMarks;
    totalMaxMarks += f.maxMarks;
    totalQuestionsSolved += f.paperType === 'full-board' ? 38 : 15;
  }

  const overallPercentage = totalMaxMarks > 0 ? Math.round((totalMarksObtained / totalMaxMarks) * 100) : 0;

  return {
    totalTestsAttempted,
    totalMarksObtained,
    totalMaxMarks,
    overallPercentage,
    totalQuestionsSolved,
  };
}
