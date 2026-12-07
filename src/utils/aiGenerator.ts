import { DifficultyLevel, FullBoardPaper, QuestionCategory, QuestionItem, SubjectId, SubjectMiniPaper } from '../types';
import { appendAiGeneratedQuestions } from './storage';

export interface VerificationReport {
  spellingChecked: boolean;
  grammarChecked: boolean;
  syllabusChecked: boolean;
  totalVerified: number;
  correctionsApplied: number;
  rejectedOutOfSyllabusCount?: number;
}

export interface GenerateQuestionsRequest {
  subject: SubjectId | 'mixed';
  chapterId?: string;
  topic?: string;
  difficulty: DifficultyLevel | 'mixed';
  questionType: Exclude<QuestionCategory, 'pyq-style'> | 'mixed';
  count: number;
  excludePrompts?: string[];
  saveToBank?: boolean;
}

export interface GenerateQuestionsResponse {
  questions: QuestionItem[];
  verificationReport: VerificationReport;
}

export interface GeneratePaperRequest {
  paperKind: 'subject-mini' | 'mixed-mini' | 'full-board';
  subject?: SubjectId;
  difficulty: DifficultyLevel;
}

export type GeneratePaperResponse =
  | {
      paperType: 'subject-mini';
      paper: SubjectMiniPaper;
      verificationReport: VerificationReport;
    }
  | {
      paperType: 'full-board';
      paper: FullBoardPaper;
      verificationReport: VerificationReport;
    };

// Session memory prevents repeating any generated question prompt within the active browser session
const sessionPromptHistory: string[] = [];

export function getSessionSeenPrompts(): string[] {
  return [...sessionPromptHistory];
}

export function rememberSessionPrompts(prompts: string[]): void {
  for (const p of prompts) {
    const clean = p.trim();
    if (clean && !sessionPromptHistory.includes(clean)) {
      sessionPromptHistory.unshift(clean);
    }
  }
  if (sessionPromptHistory.length > 60) {
    sessionPromptHistory.length = 60;
  }
}

export async function generateNewQuestions(req: GenerateQuestionsRequest): Promise<GenerateQuestionsResponse> {
  const exclude = Array.from(new Set([...(req.excludePrompts ?? []), ...sessionPromptHistory])).slice(0, 35);

  const response = await fetch('/api/ai/generate-questions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subject: req.subject,
      chapterId: req.chapterId || 'all',
      topic: req.topic || '',
      difficulty: req.difficulty,
      questionType: req.questionType,
      count: req.count,
      excludePrompts: exclude,
    }),
  });

  const data = (await response.json()) as GenerateQuestionsResponse & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'Failed to generate new questions.');
  }

  rememberSessionPrompts(data.questions.map((q) => q.prompt));
  if (req.saveToBank !== false && data.questions.length > 0) {
    appendAiGeneratedQuestions(data.questions);
  }
  return data;
}

export async function generateNewQuestionPaper(req: GeneratePaperRequest): Promise<GeneratePaperResponse> {
  const response = await fetch('/api/ai/generate-paper', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });

  const data = (await response.json()) as GeneratePaperResponse & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'Failed to generate question paper.');
  }
  return data;
}
