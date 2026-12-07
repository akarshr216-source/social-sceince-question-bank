import { CHAPTERS, SUBJECT_METAS } from '../data/syllabus';
import { DifficultyLevel, QuestionItem, SubjectId, SubjectMiniPaper, TestQuestion } from '../types';
import { getQuestionsBySubject, shuffleQuestions } from '../utils/questionBank';

const LEVEL_LABELS: Record<DifficultyLevel, { title: string; subtitle: string; seedOffset: number }> = {
  easy: {
    title: 'Level 1 · Foundation (Easy)',
    subtitle: 'Direct NCERT definitions, core facts, basic MCQs, and straightforward short answers',
    seedOffset: 101,
  },
  medium: {
    title: 'Level 2 · Board Standard (Medium)',
    subtitle: 'Standard CBSE concepts, Assertion–Reason, case/source interpretation, and conceptual reasoning',
    seedOffset: 202,
  },
  hard: {
    title: 'Level 3 · HOTS & Analytical (Hard)',
    subtitle: 'Higher-Order Thinking, multi-concept synthesis, challenging case scenarios, and deep evaluation',
    seedOffset: 303,
  },
};

function convertToTestQuestion(
  q: QuestionItem,
  qNum: number,
  section: string,
  kind: TestQuestion['kind'],
  categoryLabel: string,
  marks: number
): TestQuestion {
  const markingPoints =
    q.markingPoints && q.markingPoints.length > 0
      ? q.markingPoints.map((step, i) => ({
          id: `${q.id}-mp-${i}`,
          step,
          marks: 1,
        }))
      : [
          {
            id: `${q.id}-mp-0`,
            step: q.correctAnswer,
            marks,
            acceptableAlternatives: 'Any logically equivalent NCERT terminology or phrasing is accepted.',
          },
        ];

  return {
    id: `${q.id}-mini-${qNum}`,
    questionNumber: qNum,
    section,
    subject: q.subject,
    chapterId: q.chapterId,
    chapterName: q.chapterName,
    kind,
    categoryLabel,
    marks,
    prompt: q.prompt,
    passage: q.passage,
    options: q.options,
    correctIndex: q.correctIndex,
    solution: {
      correctAnswerText: q.correctAnswer,
      explanation: q.explanation,
      ncertChapter: `${SUBJECT_METAS[q.subject].name} · ${q.chapterName}`,
      expectedStructure:
        marks === 1
          ? 'Select the single most accurate option.'
          : marks === 2
          ? 'Write 2 crisp bullet points (~40 words) highlighting key NCERT terms.'
          : marks === 3
          ? 'Provide 3 distinct analytical points (~60 words) with clear examples.'
          : 'Structure into 5 numbered points with brief subheadings (~120 words).',
      markingScheme: markingPoints,
    },
  };
}

export function getSubjectMiniPaper(subject: SubjectId, level: DifficultyLevel): SubjectMiniPaper {
  const meta = SUBJECT_METAS[subject];
  const lvl = LEVEL_LABELS[level];
  const boardChapters = CHAPTERS.filter(
    (c) => c.subject === subject && c.syllabusStatus !== 'Periodic Assessment Only' && c.syllabusStatus !== 'Project Work / Internal Assessment'
  );
  const allowedIds = new Set(boardChapters.map((c) => c.id));
  const pool = getQuestionsBySubject(subject).filter((q) => allowedIds.has(q.chapterId));

  // Partition objective and subjective items deterministically by difficulty so Easy/Medium/Hard have distinct question sets
  const seed = subject.length * 131 + lvl.seedOffset;

  const objPool = shuffleQuestions(
    pool.filter(
      (q) =>
        Array.isArray(q.options) &&
        q.options.length >= 2 &&
        typeof q.correctIndex === 'number' &&
        q.difficulty === level
    ),
    seed
  );

  const fallbackObj = shuffleQuestions(
    pool.filter((q) => Array.isArray(q.options) && q.options.length >= 2 && typeof q.correctIndex === 'number'),
    seed + 19
  );

  const pickedMcqs: QuestionItem[] = [];
  const usedIds = new Set<string>();
  for (const item of [...objPool, ...fallbackObj]) {
    if (pickedMcqs.length >= 8) break;
    if (!usedIds.has(item.id)) {
      pickedMcqs.push(item);
      usedIds.add(item.id);
    }
  }

  // 3 Short Answer (2 Marks each = 6M)
  const sa2Pool = shuffleQuestions(
    pool.filter((q) => q.type === '2-mark' && (level === 'easy' ? q.difficulty === 'easy' : q.difficulty === 'medium' || level === 'hard')),
    seed + 37
  );
  const pickedSa2: QuestionItem[] = [];
  for (const item of [...sa2Pool, ...pool.filter((q) => q.type === '2-mark')]) {
    if (pickedSa2.length >= 3) break;
    if (!usedIds.has(item.id)) {
      pickedSa2.push(item);
      usedIds.add(item.id);
    }
  }

  // 2 Application-Based (3 Marks each = 6M)
  const appPool = shuffleQuestions(
    pool.filter((q) => q.type === '3-mark'),
    seed + 59
  );
  const pickedApp: QuestionItem[] = [];
  for (const item of appPool) {
    if (pickedApp.length >= 2) break;
    if (!usedIds.has(item.id)) {
      pickedApp.push(item);
      usedIds.add(item.id);
    }
  }

  // 2 Competency-Based / HOTS (5 Marks each = 10M) -> Total: 8 + 6 + 6 + 10 = 30 Marks!
  const compPool = shuffleQuestions(
    pool.filter((q) => (level === 'hard' ? q.type === 'hots' : q.type === '5-mark')),
    seed + 83
  );
  const pickedComp: QuestionItem[] = [];
  for (const item of [...compPool, ...pool.filter((q) => q.type === '5-mark' || q.type === 'hots')]) {
    if (pickedComp.length >= 2) break;
    if (!usedIds.has(item.id)) {
      pickedComp.push(item);
      usedIds.add(item.id);
    }
  }

  const questions: TestQuestion[] = [
    ...pickedMcqs.map((q, i) =>
      convertToTestQuestion(
        q,
        i + 1,
        'A',
        q.type === 'assertion-reason' ? 'assertion-reason' : 'mcq',
        q.type === 'assertion-reason' ? 'Assertion–Reason' : 'MCQ',
        1
      )
    ),
    ...pickedSa2.map((q, i) => convertToTestQuestion(q, 9 + i, 'B', 'vsa', 'Short Answer (2M)', 2)),
    ...pickedApp.map((q, i) => convertToTestQuestion(q, 12 + i, 'C', 'sa', 'Application-Based (3M)', 3)),
    ...pickedComp.map((q, i) => convertToTestQuestion(q, 14 + i, 'D', 'la', 'Competency-Based (5M)', 5)),
  ];

  const codePrefix = subject === 'political-science' ? 'POL' : subject.slice(0, 3).toUpperCase();
  const lvlCode = level === 'easy' ? 'E1' : level === 'medium' ? 'M2' : 'H3';

  return {
    id: `mini-${subject}-${level}`,
    subject,
    level,
    paperCode: `SST-${codePrefix}-${lvlCode}`,
    title: `${meta.name} Practice Test — ${lvl.title}`,
    subtitle: `${meta.bookTitle} · ${lvl.subtitle}`,
    durationMinutes: 30,
    questionCount: 15,
    maxMarks: 30,
    patternNote:
      'Custom 30-Minute Practice Test Format (15 Questions · 30 Marks): 8 MCQs (1M each = 8M), 3 Short-Answer (2M each = 6M), 2 Application-Based (3M each = 6M), and 2 Competency-Based (5M each = 10M).',
    generalInstructions: [
      'All 15 questions are compulsory. Total duration is 30 minutes.',
      'Section A (Q1–Q8): Multiple Choice & Assertion-Reason questions carrying 1 mark each.',
      'Section B (Q9–Q11): Short-Answer questions carrying 2 marks each (~40 words).',
      'Section C (Q12–Q13): Application-Based questions carrying 3 marks each (~60 words).',
      'Section D (Q14–Q15): Competency-Based analytical questions carrying 5 marks each (~120 words).',
      'Your responses are saved automatically. Subjective answers can be self-evaluated against the official marking rubric after submission.',
    ],
    sections: [
      { id: 'A', title: 'Section A · Multiple Choice Questions', questionRange: 'Q1–Q8', totalMarks: 8 },
      { id: 'B', title: 'Section B · Short-Answer Questions', questionRange: 'Q9–Q11', totalMarks: 6 },
      { id: 'C', title: 'Section C · Application-Based Questions', questionRange: 'Q12–Q13', totalMarks: 6 },
      { id: 'D', title: 'Section D · Competency-Based Questions', questionRange: 'Q14–Q15', totalMarks: 10 },
    ],
    questions,
  };
}
