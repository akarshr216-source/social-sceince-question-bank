export type SubjectId = 'history' | 'geography' | 'political-science' | 'economics';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type QuestionCategory =
  | 'mcq'
  | 'assertion-reason'
  | 'true-false'
  | 'fill-blank'
  | 'match-following'
  | 'source-based'
  | 'case-based'
  | 'competency-based'
  | 'map-based'
  | '2-mark'
  | '3-mark'
  | '5-mark'
  | 'hots'
  | 'pyq-style';

export type QuestionSource =
  | 'NCERT Verified'
  | 'CBSE Pattern Practice'
  | 'Oswaal-Style Original'
  | 'User Imported';

export type SyllabusStatus =
  | 'Board Exam 2026–27'
  | 'Board Exam (Sub-topics 1–1.3)'
  | 'Periodic Assessment Only'
  | 'Map Work Only (Board Exam)'
  | 'Project Work / Internal Assessment';

export interface QuestionItem {
  id: string;
  subject: SubjectId;
  chapterId: string;
  chapterName: string;
  topic: string;
  type: QuestionCategory;
  difficulty: DifficultyLevel;
  marks: number;
  prompt: string;
  passage?: string;
  assertion?: string;
  reason?: string;
  matchPairs?: { left: string; right: string }[];
  options?: string[];
  correctAnswer: string;
  correctIndex?: number;
  acceptableAnswers?: string[];
  explanation: string;
  markingPoints?: string[];
  source: QuestionSource;
  syllabusStatus: SyllabusStatus;
  isImportant?: boolean;
  isFrequentlyTested?: boolean;
  aiGenerated?: boolean;
  qualityVerified?: boolean;
}

export interface TimelineEvent {
  year: string;
  title: string;
  detail: string;
  chapterId: string;
  subject: SubjectId;
}

export interface KeyPersonality {
  name: string;
  role: string;
  contribution: string;
  chapterId: string;
}

export interface DefinitionItem {
  term: string;
  definition: string;
  subject: SubjectId;
  chapterId: string;
  chapterName: string;
}

export interface FlashcardItem {
  id: string;
  chapterId: string;
  subject: SubjectId;
  front: string;
  back: string;
  hint?: string;
}

export interface ExcludedTopicItem {
  topic: string;
  reason: string;
  label: 'Not for Board Examination';
}

export interface SyllabusAuditRecord {
  id: string;
  subject: SubjectId;
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  topic: string;
  subtopic: string;
  boardEligible: boolean;
  mapWorkEligible: boolean;
  assessmentCategory:
    | 'Board Examination (Theory)'
    | 'Board Examination (Map Work Only)'
    | 'Periodic Assessment Only'
    | 'Interdisciplinary Project (Internal Assessment)'
    | 'Project Work (Internal Assessment)'
    | 'Deleted / Rationalized NCERT Section';
  excludedLabel?: 'Not for Board Examination';
  officialSource: string;
  lastVerifiedDate: string;
}

export interface ChapterInfo {
  id: string;
  number: number;
  subject: SubjectId;
  title: string;
  bookTitle: string;
  boardExamEligible: boolean;
  syllabusStatus: SyllabusStatus;
  syllabusNote: string;
  topics: string[];
  boardExamTopics: string[];
  excludedTopics: ExcludedTopicItem[];
  prescribedMapItems?: string[];
  revisionSummary: string[];
  keyTakeaways: string[];
  frequentlyTestedConcepts: string[];
  importantDates?: TimelineEvent[];
  personalities?: KeyPersonality[];
  definitions: { term: string; definition: string }[];
  flashcards: FlashcardItem[];
}

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  shortName: string;
  bookTitle: string;
  marksWeightage: number;
  imagePath: string;
  description: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
}

export interface MarkingPoint {
  id: string;
  step: string;
  marks: number;
  acceptableAlternatives?: string;
}

export interface ExamSolution {
  correctAnswerText: string;
  explanation: string;
  ncertChapter: string;
  expectedStructure?: string;
  markingScheme: MarkingPoint[];
}

export interface TestQuestion {
  id: string;
  questionNumber: number;
  section: string;
  subject: SubjectId;
  chapterId: string;
  chapterName: string;
  kind: 'mcq' | 'assertion-reason' | 'vsa' | 'sa' | 'la' | 'case-based' | 'map';
  categoryLabel: string;
  marks: number;
  prompt: string;
  passage?: string;
  subQuestions?: { label: string; prompt: string; marks: number; answer: string }[];
  options?: string[];
  correctIndex?: number;
  internalChoice?: {
    prompt: string;
    solution: ExamSolution;
  };
  mapTargetIds?: string[];
  solution: ExamSolution;
}

export interface SubjectMiniPaper {
  id: string;
  subject: SubjectId;
  level: DifficultyLevel;
  paperCode: string;
  title: string;
  subtitle: string;
  durationMinutes: number;
  questionCount: number;
  maxMarks: number;
  patternNote: string;
  generalInstructions: string[];
  sections: {
    id: string;
    title: string;
    questionRange: string;
    totalMarks: number;
  }[];
  questions: TestQuestion[];
}

export interface FullBoardPaper {
  id: string;
  setName: string;
  level: DifficultyLevel;
  paperCode: string;
  title: string;
  subtitle: string;
  durationMinutes: number;
  questionCount: number;
  maxMarks: number;
  generalInstructions: string[];
  sections: {
    id: string;
    title: string;
    subject: SubjectId;
    questionRange: string;
    totalMarks: number;
  }[];
  questions: TestQuestion[];
}

export interface QuizConfig {
  id: string;
  title: string;
  source:
    | 'daily'
    | 'chapter'
    | 'random'
    | 'unlimited'
    | 'mixed'
    | 'quick-revision'
    | 'pyq'
    | 'bookmarks'
    | 'incorrect'
    | 'weak-topics'
    | 'oswaal'
    | 'ai-generated'
    | 'ai-unlimited'
    | 'random-chapter'
    | 'custom';
  mode: 'timed' | 'practice';
  subject?: SubjectId | 'all';
  chapterId?: string;
  difficulty?: DifficultyLevel | 'all';
  topic?: string;
  questionType?: QuestionCategory | 'all' | 'mixed';
  questionCount: number;
  durationSeconds: number;
}

export interface QuizAttemptRecord {
  attemptId: string;
  timestamp: number;
  title: string;
  source: string;
  subject: SubjectId | 'mixed';
  difficulty: DifficultyLevel | 'mixed';
  totalQuestions: number;
  correctCount: number;
  scoreObtained: number;
  maxScore: number;
  percentage: number;
  durationTakenSeconds: number;
  incorrectCount?: number;
  unattemptedCount?: number;
  difficultyBreakdown?: Record<DifficultyLevel, { correct: number; total: number }>;
  topicBreakdown?: Record<string, { correct: number; total: number; chapterId: string }>;
  checkedSubjectivePoints?: Record<string, boolean>;
  chapterBreakdown: Record<string, { correct: number; total: number; subject: SubjectId; chapterName: string }>;
  incorrectQuestionIds: string[];
  answers: Record<string, string | number>;
  questionIds: string[];
}

export interface FormalTestAttempt {
  attemptId: string;
  paperId: string;
  paperType: 'subject-mini' | 'full-board';
  subject?: SubjectId;
  level: DifficultyLevel;
  title: string;
  timestamp: number;
  durationTakenSeconds: number;
  objectiveMarks: number;
  subjectiveSelfMarks: number;
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  answers: Record<string, { selectedIndex?: number; textResponse?: string; choiceUsed?: 'A' | 'B' }>;
  checkedMarkingPoints: Record<string, boolean>;
}

export interface StudentProgress {
  theme: 'light' | 'dark';
  chapterCompletionTarget?: number;
  bookmarks: string[];
  incorrectBank: string[];
  masteredFlashcards: string[];
  dailyStreak: {
    completedDates: string[];
    currentStreak: number;
  };
  quizAttempts: QuizAttemptRecord[];
  formalAttempts: FormalTestAttempt[];
  mapAttempts: {
    timestamp: number;
    mode: 'history' | 'geography' | 'mixed';
    score: number;
    total: number;
    chapterId?: string;
    difficulty?: DifficultyLevel | 'all';
  }[];
  mapCategoryStats?: Record<string, MapCategoryStats>;
}

export type MapExamMode = 'learn' | 'practice' | 'blank' | 'timed' | 'random' | 'revision';

export type MapCategoryKey =
  | 'hist-all'
  | 'hist-congress'
  | 'hist-movements'
  | 'geo-1'
  | 'geo-3'
  | 'geo-4'
  | 'geo-5'
  | 'geo-6'
  | 'geo-7'
  | 'geo-all'
  | 'combined';

export interface MapCategoryAttemptRecord {
  timestamp: number;
  mode: MapExamMode;
  score: number;
  total: number;
  percentage: number;
  correctLocationIds?: string[];
  incorrectLocationIds?: string[];
  durationSeconds?: number;
}

export interface MapCategoryStats {
  categoryKey: MapCategoryKey;
  subject: 'history' | 'geography' | 'mixed';
  questionsAttempted: number;
  correctAnswers: number;
  incorrectAnswers: number;
  bestScorePct: number;
  masteredLocationIds: string[];
  revisionLocationIds: string[];
  attempts: MapCategoryAttemptRecord[];
}

export type MapFeatureType =
  | 'history-centre'
  | 'soil-region'
  | 'dam'
  | 'crop-region'
  | 'crop-state'
  | 'iron-mine'
  | 'coal-mine'
  | 'oil-field'
  | 'thermal-plant'
  | 'nuclear-plant'
  | 'cotton-centre'
  | 'steel-plant'
  | 'stpi'
  | 'port'
  | 'airport';

export interface MapLocationItem {
  id: string;
  name: string;
  state: string;
  subject: 'history' | 'geography';
  category:
    | 'INC Sessions'
    | 'National Movement Centres'
    | 'Major Soil Types'
    | 'Major Dams'
    | 'Major Rice & Wheat Areas'
    | 'Major Crop Producer States'
    | 'Iron Ore Mines'
    | 'Coal Mines'
    | 'Oil Fields'
    | 'Thermal Power Plants'
    | 'Nuclear Power Plants'
    | 'Cotton Textile Industries'
    | 'Iron & Steel Plants'
    | 'Software Technology Parks'
    | 'Major Sea Ports'
    | 'International Airports';
  featureType: MapFeatureType;
  mapAction: 'Locate & Label' | 'Identify Only';
  difficulty: DifficultyLevel;
  chapterId: string;
  chapterName: string;
  lat: number;
  lon: number;
  x: number;
  y: number;
  regionPolygons?: [number, number][][];
  regionColor?: string;
  significance: string;
  examPrompt: string;
  yearOrDetail?: string;
}

export type AppRoute =
  | 'home'
  | 'subjects'
  | 'subject-tests'
  | 'subject-exam'
  | 'subject-results'
  | 'subject-solutions'
  | 'full-mock'
  | 'board-exam'
  | 'board-results'
  | 'board-solutions'
  | 'question-bank'
  | 'oswaal'
  | 'important'
  | 'maps'
  | 'daily-practice'
  | 'active-quiz'
  | 'quiz-results'
  | 'ai-generator'
  | 'syllabus-audit'
  | 'dashboard';
