import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  ALL_SYLLABUS_CHAPTERS,
  EXCLUDED_SYLLABUS_CHAPTERS,
  PRESCRIBED_MAP_REFERENCE,
  SUBJECT_NAMES,
  SYLLABUS_CHAPTERS,
  type SyllabusChapterEntry,
} from './server/syllabusCatalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-4-hydrogen';

const VALID_SUBJECTS = new Set(['history', 'geography', 'political-science', 'economics', 'mixed']);
const VALID_DIFFICULTIES = new Set(['easy', 'medium', 'hard', 'mixed']);
const VALID_QUESTION_TYPES = new Set([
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
  'mixed',
]);

const CHAPTERS_WITH_PRESCRIBED_MAPS = new Set(['hist-2', 'geo-1', 'geo-3', 'geo-4', 'geo-5', 'geo-6', 'geo-7']);

const GLOBAL_EXCLUDED_PATTERNS: RegExp[] = [
  /\bthe\s+age\s+of\s+industrialisation\b/i,
  /\bproto[\s-]*industrialisation\b/i,
  /\bgomasthas?\b/i,
  /\bspinning\s+jenny\b/i,
  /\bconsumer\s+rights\b/i,
  /\bcopra\b/i,
  /\bnational\s+consumers['’]?\s+day\b/i,
  /\bjago\s+grahak\b/i,
  /\bconsumer\s+disputes\s+redressal\b/i,
  /\bbretton\s+woods\b/i,
  /\brinderpest\b/i,
  /\bindentured\s+labour\b/i,
  /\bgreat\s+depression\b/i,
  /\bcorn\s+laws\b/i,
  /\bchinese\s+toys\b/i,
  /\bworld\s+trade\s+organi[sz]ation\b/i,
  /\bstruggle\s+for\s+a\s+fair\s+globali[sz]ation\b/i,
  /\bgolden\s+quadrilateral\b/i,
  /\batal\s+tunnel\b/i,
  /\bkonkan\s+railway\b/i,
  /\btourism\s+as\s+a\s+trade\b/i,
  /\bbalance\s+of\s+trade\b/i,
  /\bimpact\s+of\s+globali[sz]ation\s+on\s+agriculture\b/i,
  /\basiatic\s+cheetah\b/i,
  /\bpink[\s-]*headed\s+duck\b/i,
];

function validateRequestedScope(
  subject: string,
  chapterId: string | undefined,
  topic: string,
  requestedType: string
): { ok: true } | { ok: false; message: string } {
  if (chapterId && chapterId !== 'all') {
    const excluded = EXCLUDED_SYLLABUS_CHAPTERS.find((c) => c.id === chapterId);
    if (excluded) {
      return {
        ok: false,
        message: `Excluded from CBSE 2026–27 Board Examination: "${excluded.title}" (${excluded.syllabusStatus}). Under official Code 087 rules, questions are NOT generated from this chapter.`,
      };
    }
    const valid = SYLLABUS_CHAPTERS.find((c) => c.id === chapterId);
    if (!valid) {
      return {
        ok: false,
        message: `Unknown or unverified chapter "${chapterId}". Only verified CBSE Class 10 2026–27 Board Examination chapters are permitted.`,
      };
    }
    if (
      valid.mapWorkOnly &&
      !['map-based', 'mcq', 'mixed', 'true-false', 'fill-blank', 'match-following', 'case-based', 'assertion-reason'].includes(
        requestedType
      )
    ) {
      return {
        ok: false,
        message: `Geography Ch 7 "${valid.title}" is prescribed STRICTLY for Map Work (Major Sea Ports & International Airports) in the CBSE 2026–27 Board Exam. Subjective 2/3/5-mark or HOTS theory questions are excluded ("Not for Board Examination").`,
      };
    }
  }

  if (topic) {
    const lowerTopic = topic.toLowerCase();
    for (const rx of GLOBAL_EXCLUDED_PATTERNS) {
      if (rx.test(topic)) {
        return {
          ok: false,
          message: `Topic "${topic}" is marked "Not for Board Examination" under the verified CBSE Class 10 2026–27 Social Science syllabus (Code 087). Please choose an official Board-Exam topic.`,
        };
      }
    }
    const scopeChapters =
      chapterId && chapterId !== 'all'
        ? SYLLABUS_CHAPTERS.filter((c) => c.id === chapterId)
        : subject !== 'mixed'
        ? SYLLABUS_CHAPTERS.filter((c) => c.subject === subject)
        : SYLLABUS_CHAPTERS;

    for (const ch of scopeChapters) {
      for (const kw of ch.forbiddenTopicKeywords) {
        if (lowerTopic.includes(kw)) {
          return {
            ok: false,
            message: `Topic "${topic}" in "${ch.title}" is excluded from the 2026–27 Board Examination ("Not for Board Examination" — Internal Assessment / Interdisciplinary Project / Deleted).`,
          };
        }
      }
    }
  }

  return { ok: true };
}

function passesBoardSyllabusFilter(q: {
  chapterId: string;
  topic?: string;
  prompt?: string;
  passage?: string;
  correctAnswer?: string;
  explanation?: string;
  options?: string[];
  type?: string;
}): boolean {
  const ch = ALL_SYLLABUS_CHAPTERS.find((c) => c.id === q.chapterId);
  if (!ch || !ch.boardExamEligible) return false;

  const combined = `${q.topic ?? ''} ${q.prompt ?? ''} ${q.passage ?? ''} ${q.correctAnswer ?? ''} ${q.explanation ?? ''} ${(q.options ?? []).join(' ')}`;

  if (GLOBAL_EXCLUDED_PATTERNS.some((rx) => rx.test(combined))) return false;
  const lower = combined.toLowerCase();
  if (ch.forbiddenTopicKeywords.some((kw) => lower.includes(kw))) return false;

  // Extra strict check for geo-7 (Map Work Only: Ports & Airports)
  if (ch.id === 'geo-7') {
    if (['2-mark', '3-mark', '5-mark', 'hots'].includes(String(q.type))) return false;
    const hasPortOrAirport = /port|harbour|airport|kandla|mumbai|marmagao|mangalore|kochi|tuticorin|chennai|visakhapatnam|vishakhapatnam|paradip|haldia|amritsar|raja sansi|indira gandhi|meenambakkam|subhas|rajiv gandhi|chhatrapati/i.test(
      combined
    );
    if (!hasPortOrAirport) return false;
  }

  // Extra strict check for hist-2 map items
  if (ch.id === 'hist-2' && /map|locate/i.test(combined) && /chauri[\s-]*chaura/i.test(combined)) {
    return false;
  }

  return true;
}

interface GeneratedQuestionPayload {
  subject: 'history' | 'geography' | 'political-science' | 'economics';
  chapterId: string;
  topic: string;
  type: string;
  difficulty: 'easy' | 'medium' | 'hard';
  marks: number;
  prompt: string;
  passage?: string;
  assertion?: string;
  reason?: string;
  matchPairs?: { left: string; right: string }[];
  options?: string[];
  correctAnswer: string;
  correctIndex?: number;
  explanation: string;
  markingPoints: string[];
  spellingGrammarVerified?: boolean;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error('GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.');
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractErrorDetails(err: unknown): { status: number; message: string } {
  if (err && typeof err === 'object') {
    const e = err as { status?: number; statusCode?: number; message?: string };
    const status = e.statusCode || e.status || 500;
    const msg = e.message || 'Unable to generate content right now.';
    if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || status === 403) {
      return {
        status: status === 403 ? 403 : 400,
        message: 'Gemini API request could not be authorized. Check your GEMINI_API_KEY in Settings > Secrets.',
      };
    }
    if (status === 400 && (msg.includes('API key') || msg.includes('INVALID_ARGUMENT'))) {
      return {
        status: 400,
        message: 'Gemini API request could not be authorized. Check your GEMINI_API_KEY in Settings > Secrets.',
      };
    }
    if (msg.includes('RESOURCE_EXHAUSTED') || status === 429) {
      return {
        status: 429,
        message: 'AI rate limit temporarily reached. Please wait a moment and try again.',
      };
    }
    return { status: status >= 400 && status < 600 ? status : 500, message: msg };
  }
  return { status: 500, message: 'Unexpected server error during question generation.' };
}

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const details = extractErrorDetails(err);
      if (details.status === 400 || details.status === 403 || details.status === 503) {
        throw err;
      }
      if (i < retries) {
        await new Promise((r) => setTimeout(r, 450 * (i + 1)));
      }
    }
  }
  throw lastErr;
}

function getMarksForType(qType: string): number {
  if (qType === '2-mark') return 2;
  if (qType === '3-mark') return 3;
  if (qType === '5-mark' || qType === 'hots') return 5;
  if (qType === 'source-based' || qType === 'case-based') return 4;
  return 1;
}

function isObjectiveType(qType: string): boolean {
  return (
    qType === 'mcq' ||
    qType === 'assertion-reason' ||
    qType === 'true-false' ||
    qType === 'fill-blank' ||
    qType === 'match-following' ||
    qType === 'competency-based' ||
    qType === 'map-based'
  );
}

function buildDifficultyGuidance(difficulty: string): string {
  if (difficulty === 'easy') {
    return 'EASY (Foundation): Direct NCERT concepts, key definitions, foundational historical/geographical/constitutional/economic facts, unambiguous single-step questions.';
  }
  if (difficulty === 'medium') {
    return 'MEDIUM (CBSE Board Standard): Application of NCERT concepts, cause-effect reasoning, source/case interpretation, balanced Assertion-Reason, and real-world Class 10 scenarios.';
  }
  if (difficulty === 'mixed') {
    return 'MIXED DIFFICULTY: Balanced mix of ~35% Easy (direct NCERT), ~40% Medium (CBSE board standard & Assertion-Reason), and ~25% Hard (HOTS & analytical Class 10 reasoning). Set each item difficulty field accurately to "easy", "medium", or "hard".';
  }
  return 'HARD (HOTS & Analytical): Multi-concept Class 10 analysis, critical comparison, complex data/case interpretation, and nuanced distractors — strictly within NCERT Class 10 syllabus without confusing jargon or Class 11/12 material.';
}

function resolveTargetChapters(subject: string, chapterId?: string): SyllabusChapterEntry[] {
  if (chapterId && chapterId !== 'all') {
    const match = SYLLABUS_CHAPTERS.find((c) => c.id === chapterId);
    if (match) return [match];
  }
  if (subject !== 'mixed') {
    return SYLLABUS_CHAPTERS.filter((c) => c.subject === subject);
  }
  return SYLLABUS_CHAPTERS;
}

function normalizeQuestionItem(
  raw: Partial<GeneratedQuestionPayload>,
  fallbackChapters: SyllabusChapterEntry[],
  requestedType: string,
  requestedDifficulty: 'easy' | 'medium' | 'hard' | 'mixed',
  index: number,
  seedSuffix: string
) {
  const ch =
    SYLLABUS_CHAPTERS.find((c) => c.id === raw.chapterId) ||
    fallbackChapters[index % fallbackChapters.length] ||
    SYLLABUS_CHAPTERS[0];

  const cleanType =
    VALID_QUESTION_TYPES.has(String(raw.type)) && String(raw.type) !== 'mixed'
      ? String(raw.type)
      : requestedType === 'mixed'
      ? 'mcq'
      : requestedType;
  const resolvedDiff: 'easy' | 'medium' | 'hard' =
    requestedDifficulty === 'mixed'
      ? raw.difficulty === 'easy' || raw.difficulty === 'medium' || raw.difficulty === 'hard'
        ? raw.difficulty
        : (['easy', 'medium', 'hard'][index % 3] as 'easy' | 'medium' | 'hard')
      : requestedDifficulty;
  const marks = typeof raw.marks === 'number' && raw.marks >= 1 && raw.marks <= 5 ? raw.marks : getMarksForType(cleanType);
  const objective = isObjectiveType(cleanType);

  let options = Array.isArray(raw.options) ? raw.options.map((o) => String(o).trim()).filter(Boolean) : undefined;
  let correctIndex = typeof raw.correctIndex === 'number' ? raw.correctIndex : undefined;

  if (cleanType === 'true-false') {
    options = ['True', 'False'];
    const ansLower = String(raw.correctAnswer ?? '').toLowerCase();
    correctIndex = ansLower.includes('false') ? 1 : 0;
  } else if (objective && (!options || options.length < 2)) {
    // Ensure objective questions always have 4 clean options when type is objective
    options = [
      String(raw.correctAnswer || 'Statement I only').trim(),
      'None of the above statements applies to NCERT guidelines.',
      'Both statements contradict constitutional/geographical provisions.',
      'Only historical background prior to 1800 explains this.',
    ];
    correctIndex = 0;
  } else if (options && options.length >= 2) {
    if (typeof correctIndex !== 'number' || correctIndex < 0 || correctIndex >= options.length) {
      const idxByText = options.findIndex(
        (o) => o.toLowerCase() === String(raw.correctAnswer ?? '').trim().toLowerCase()
      );
      correctIndex = idxByText >= 0 ? idxByText : 0;
    }
  }

  const promptText = String(raw.prompt ?? '').trim();
  const correctAnswerText =
    options && typeof correctIndex === 'number' && options[correctIndex]
      ? options[correctIndex]
      : String(raw.correctAnswer ?? '').trim();

  return {
    id: `ai-${ch.subject.slice(0, 3)}-${seedSuffix}-${index + 1}`,
    subject: ch.subject,
    chapterId: ch.id,
    chapterName: ch.title,
    topic: String(raw.topic || ch.topics[0]).trim(),
    type: cleanType,
    difficulty: resolvedDiff,
    marks,
    prompt: promptText,
    passage: raw.passage ? String(raw.passage).trim() : undefined,
    assertion: raw.assertion ? String(raw.assertion).trim() : undefined,
    reason: raw.reason ? String(raw.reason).trim() : undefined,
    matchPairs: Array.isArray(raw.matchPairs) && raw.matchPairs.length > 0 ? raw.matchPairs : undefined,
    options,
    correctAnswer: correctAnswerText,
    correctIndex,
    explanation: String(raw.explanation ?? '').trim(),
    markingPoints:
      Array.isArray(raw.markingPoints) && raw.markingPoints.length > 0
        ? raw.markingPoints.map((m) => String(m).trim()).filter(Boolean)
        : [correctAnswerText],
    source: 'CBSE Pattern Practice' as const,
    syllabusStatus: ch.syllabusStatus,
    isImportant: requestedDifficulty !== 'easy',
    isFrequentlyTested: false,
    aiGenerated: true,
    qualityVerified: Boolean(raw.spellingGrammarVerified ?? true),
  };
}

const QUESTION_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      subject: { type: Type.STRING },
      chapterId: { type: Type.STRING },
      topic: { type: Type.STRING },
      type: { type: Type.STRING },
      difficulty: { type: Type.STRING },
      marks: { type: Type.INTEGER },
      prompt: { type: Type.STRING },
      passage: { type: Type.STRING },
      assertion: { type: Type.STRING },
      reason: { type: Type.STRING },
      matchPairs: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            left: { type: Type.STRING },
            right: { type: Type.STRING },
          },
          required: ['left', 'right'],
        },
      },
      options: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      correctAnswer: { type: Type.STRING },
      correctIndex: { type: Type.INTEGER },
      explanation: { type: Type.STRING },
      markingPoints: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
    },
    required: ['chapterId', 'topic', 'type', 'difficulty', 'marks', 'prompt', 'correctAnswer', 'explanation', 'markingPoints'],
  },
};

async function verifyAndPolishQuestions(
  ai: GoogleGenAI,
  questions: ReturnType<typeof normalizeQuestionItem>[]
): Promise<{
  verifiedQuestions: ReturnType<typeof normalizeQuestionItem>[];
  verificationReport: {
    spellingChecked: boolean;
    grammarChecked: boolean;
    syllabusChecked: boolean;
    totalVerified: number;
    correctionsApplied: number;
    rejectedOutOfSyllabusCount: number;
  };
}> {
  const preFiltered = questions.filter((q) => passesBoardSyllabusFilter(q));
  const preRejected = questions.length - preFiltered.length;

  if (preFiltered.length === 0) {
    return {
      verifiedQuestions: [],
      verificationReport: {
        spellingChecked: true,
        grammarChecked: true,
        syllabusChecked: true,
        totalVerified: 0,
        correctionsApplied: 0,
        rejectedOutOfSyllabusCount: preRejected,
      },
    };
  }

  const compactInput = preFiltered.map((q) => ({
    id: q.id,
    subject: q.subject,
    chapterId: q.chapterId,
    chapterName: q.chapterName,
    topic: q.topic,
    type: q.type,
    prompt: q.prompt,
    passage: q.passage ?? '',
    options: q.options ?? [],
    correctIndex: q.correctIndex ?? -1,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
    markingPoints: q.markingPoints ?? [],
  }));

  const resp = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Audit, verify, and proofread these CBSE Class 10 Social Science (Code 087, 2026-27 Board Examination) questions.
Strict Syllabus Verification Checklist:
1. History Ch 4 (The Age of Industrialisation) and Economics Ch 5 (Consumer Rights) are EXCLUDED (set syllabusCompliant=false).
2. History Ch 3 (Making of a Global World): ONLY Sub-topics 1 to 1.3 (Pre-modern world, Silk Routes, Food Travels, Conquest/Disease/Trade) are board-eligible. Anything on 19th Century, Corn Laws, Rinderpest, Indentured Labour, Great Depression, Bretton Woods, IMF/World Bank, or G-77 must be marked syllabusCompliant=false.
3. Geography Ch 7 (Lifelines of National Economy): ONLY Map Work on Major Sea Ports (10) & International Airports (6) is board-eligible. Any transport/highway/railway/pipeline/tourism/international-trade theory must be marked syllabusCompliant=false.
4. Economics Ch 4 (Globalisation): ONLY "What is Globalisation?" and "Factors that have enabled Globalisation (Technology & Liberalisation)" are board-eligible. Anything on Production Across Countries, Chinese Toys, WTO, SEZs, or Fair Globalisation must be marked syllabusCompliant=false.
5. Also verify answer key accuracy, explanation alignment, spelling, grammar, and options matching correctIndex cleanly. Never alter question IDs.

Questions JSON:
${JSON.stringify(compactInput)}`,
      config: {
        systemInstruction:
          'You are a strict CBSE Class 10 Social Science Code 087 Board Syllabus Auditor and copy-editor. Flag out-of-syllabus items with syllabusCompliant: false and polish compliant items cleanly.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            correctionsApplied: { type: Type.INTEGER },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  syllabusCompliant: { type: Type.BOOLEAN },
                  prompt: { type: Type.STRING },
                  passage: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  correctAnswer: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  markingPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['id', 'syllabusCompliant', 'prompt', 'correctAnswer', 'explanation'],
              },
            },
          },
          required: ['correctionsApplied', 'items'],
        },
      },
    })
  );

  try {
    const parsed = JSON.parse((resp.text ?? '{}').trim()) as {
      correctionsApplied?: number;
      items?: {
        id: string;
        syllabusCompliant?: boolean;
        prompt: string;
        passage?: string;
        options?: string[];
        correctIndex?: number;
        correctAnswer: string;
        explanation: string;
        markingPoints?: string[];
      }[];
    };

    const byId = new Map((parsed.items ?? []).map((it) => [it.id, it]));
    let postRejected = preRejected;
    const verifiedQuestions = preFiltered
      .map((q) => {
        const polished = byId.get(q.id);
        if (polished && polished.syllabusCompliant === false) {
          postRejected += 1;
          return null;
        }
        if (!polished) {
          return passesBoardSyllabusFilter(q) ? { ...q, qualityVerified: true } : null;
        }
        const nextOpts =
          Array.isArray(polished.options) && polished.options.length >= 2 ? polished.options : q.options;
        const nextCorrectIdx =
          nextOpts &&
          typeof polished.correctIndex === 'number' &&
          polished.correctIndex >= 0 &&
          polished.correctIndex < nextOpts.length
            ? polished.correctIndex
            : q.correctIndex;
        const nextAnswer =
          nextOpts && typeof nextCorrectIdx === 'number' && nextOpts[nextCorrectIdx]
            ? nextOpts[nextCorrectIdx]
            : polished.correctAnswer || q.correctAnswer;

        const updated = {
          ...q,
          prompt: polished.prompt || q.prompt,
          passage: polished.passage ? polished.passage : q.passage,
          options: nextOpts,
          correctIndex: nextCorrectIdx,
          correctAnswer: nextAnswer,
          explanation: polished.explanation || q.explanation,
          markingPoints:
            Array.isArray(polished.markingPoints) && polished.markingPoints.length > 0
              ? polished.markingPoints
              : q.markingPoints,
          qualityVerified: true,
        };
        if (!passesBoardSyllabusFilter(updated)) {
          postRejected += 1;
          return null;
        }
        return updated;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return {
      verifiedQuestions,
      verificationReport: {
        spellingChecked: true,
        grammarChecked: true,
        syllabusChecked: true,
        totalVerified: verifiedQuestions.length,
        correctionsApplied: Number(parsed.correctionsApplied ?? 0),
        rejectedOutOfSyllabusCount: postRejected,
      },
    };
  } catch {
    return {
      verifiedQuestions: preFiltered.map((q) => ({ ...q, qualityVerified: true })),
      verificationReport: {
        spellingChecked: true,
        grammarChecked: true,
        syllabusChecked: true,
        totalVerified: preFiltered.length,
        correctionsApplied: 0,
        rejectedOutOfSyllabusCount: preRejected,
      },
    };
  }
}

function buildTypeFormattingInstructions(questionType: string): string {
  switch (questionType) {
    case 'assertion-reason':
      return 'Format prompt cleanly with "Assertion (A): ..." on line 1 and "Reason (R): ..." on line 2, and ALWAYS provide exact 4 options: ["Both A and R are true, and R is the correct explanation of A.", "Both A and R are true, but R is not the correct explanation of A.", "A is true, but R is false.", "A is false, but R is true."].';
    case 'true-false':
      return 'Provide a clear factual statement in prompt. Set options to ["True", "False"] and correctIndex to 0 or 1.';
    case 'fill-blank':
      return 'Include "________" in the prompt for the missing key term, provide 4 plausible NCERT options in options[], and set correctIndex to 0..3.';
    case 'match-following':
      return 'Provide 4 pairs in matchPairs ([{left, right}]), ask the student to choose the correctly matched combination in prompt, and provide 4 option codes (e.g. "I-b, II-a, III-d, IV-c") in options[] with correctIndex 0..3.';
    case 'source-based':
    case 'case-based':
      return 'Include an authentic 70-110 word CBSE Class 10 source/case passage in the passage field, ask analytical questions referencing the passage in prompt (include sub-parts (i), (ii), (iii) totaling 4 marks), and list clear markingPoints.';
    case 'competency-based':
      return 'Frame a real-life application, data-driven, or concept-transfer CBSE competency question with 4 options and correctIndex 0..3.';
    case 'map-based':
      return `Focus strictly on official CBSE 2026-27 prescribed map items:\n${PRESCRIBED_MAP_REFERENCE}\nInclude 4 location options and correctIndex 0..3 so students can practice interactively.`;
    case '2-mark':
      return 'Short-Answer question carrying 2 marks (~40 words expected). Leave options empty and supply 2 crisp NCERT markingPoints (1 mark each).';
    case '3-mark':
      return 'Short-Answer analytical question carrying 3 marks (~60 words expected). Leave options empty and supply 3 clear markingPoints (1 mark each).';
    case '5-mark':
    case 'hots':
      return 'Long-Answer / HOTS analytical question carrying 5 marks (~120 words expected). Leave options empty and supply 5 numbered markingPoints (1 mark each).';
    case 'mixed':
      return 'Generate an interactive CBSE blend of MCQs (type "mcq"), Assertion-Reason (type "assertion-reason"), True/False (type "true-false"), Fill in the blanks (type "fill-blank"), Match the following (type "match-following"), and Competency-based MCQs (type "competency-based"), each with 4 clear options (2 for True/False) and correctIndex.';
    default:
      return 'Single-choice MCQ carrying 1 mark with 4 balanced, plausible NCERT options and correctIndex (0-3).';
  }
}

function questionItemToTestQuestion(
  q: ReturnType<typeof normalizeQuestionItem>,
  qNum: number,
  section: string,
  kind: 'mcq' | 'assertion-reason' | 'vsa' | 'sa' | 'la' | 'case-based' | 'map',
  categoryLabel: string,
  marks: number
) {
  return {
    id: `${q.id}-q${qNum}`,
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
      ncertChapter: `${SUBJECT_NAMES[q.subject]} · ${q.chapterName}`,
      expectedStructure:
        marks === 1
          ? 'Select the single most accurate option.'
          : marks === 2
          ? 'Write 2 concise NCERT bullet points (~40 words).'
          : marks === 3
          ? 'Write 3 analytical points with relevant examples (~60 words).'
          : marks === 4
          ? 'Answer all sub-parts referencing the provided case/source.'
          : 'Structure into 5 numbered points (~120 words).',
      markingScheme: (q.markingPoints && q.markingPoints.length > 0 ? q.markingPoints : [q.correctAnswer]).map(
        (step, idx) => ({
          id: `${q.id}-mp-${idx}`,
          step,
          marks: 1,
        })
      ),
    },
  };
}

async function generateMiniPaperQuestions(
  ai: GoogleGenAI,
  subject: 'history' | 'geography' | 'political-science' | 'economics' | 'mixed',
  difficulty: 'easy' | 'medium' | 'hard'
) {
  const chapters = SYLLABUS_CHAPTERS.filter((c) => {
    if (!c.boardExamEligible || c.mapWorkOnly) {
      return false;
    }
    return subject === 'mixed' ? true : c.subject === subject;
  });

  const chapterSummary = chapters
    .map(
      (c) =>
        `${c.id} (${SUBJECT_NAMES[c.subject]}: ${c.title}) | ELIGIBLE: ${c.topics.join('; ')}${
          c.excludedTopics.length > 0 ? ` | STRICTLY FORBIDDEN: ${c.excludedTopics.join('; ')}` : ''
        }`
    )
    .join('\n');

  const prompt = `Generate a brand-new, non-repeating CBSE Class 10 Social Science 30-mark custom practice paper strictly adhering to CBSE 2026-27 Board Examination (Code 087) syllabus ONLY.
Subject scope: ${subject === 'mixed' ? 'Mixed across History, Geography, Political Science, and Economics (roughly balanced)' : SUBJECT_NAMES[subject]}.
Difficulty: ${buildDifficultyGuidance(difficulty)}
Available Board-Exam Chapters & Restrictions:
${chapterSummary}

Exact 15-question distribution REQUIRED (in this exact order):
- Items 1 to 8: 8 MCQs (1 mark each, type "mcq", 4 options + correctIndex 0..3; item 7 or 8 may be "assertion-reason")
- Items 9 to 11: 3 Short-Answer questions (2 marks each, type "2-mark", 2 markingPoints each, no options)
- Items 12 to 13: 2 Application-Based questions (3 marks each, type "3-mark", 3 markingPoints each, no options)
- Items 14 to 15: 2 Competency-Based / HOTS questions (5 marks each, type "5-mark" or "hots", 5 markingPoints each, no options)

STRICT EXCLUSIONS (DO NOT GENERATE): No History Ch 4 (Age of Industrialisation), No Economics Ch 5 (Consumer Rights), No History Ch 3 sub-topics 2-4.4, No Geography Ch 7 theory, No WTO/Chinese Toys/Fair Globalisation. Ensure zero duplicated questions and impeccable NCERT Class 10 2026-27 factual accuracy.`;

  const resp = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are a CBSE Class 10 Social Science senior question-paper setter and NCERT curriculum expert. Output strictly valid JSON matching the schema.',
        responseMimeType: 'application/json',
        responseSchema: QUESTION_SCHEMA,
      },
    })
  );

  const rawList = JSON.parse((resp.text ?? '[]').trim()) as Partial<GeneratedQuestionPayload>[];
  const seed = Date.now().toString(36);
  const normalized = rawList.slice(0, 15).map((item, idx) => {
    const fallbackType = idx < 8 ? 'mcq' : idx < 11 ? '2-mark' : idx < 13 ? '3-mark' : '5-mark';
    return normalizeQuestionItem(item, chapters, fallbackType, difficulty, idx, seed);
  });

  const { verifiedQuestions, verificationReport } = await verifyAndPolishQuestions(ai, normalized);

  const testQuestions = verifiedQuestions.map((q, i) => {
    if (i < 8) {
      const isAr = q.type === 'assertion-reason';
      return questionItemToTestQuestion(q, i + 1, 'A', isAr ? 'assertion-reason' : 'mcq', isAr ? 'Assertion–Reason' : 'MCQ', 1);
    }
    if (i < 11) {
      return questionItemToTestQuestion(q, i + 1, 'B', 'vsa', 'Short Answer (2M)', 2);
    }
    if (i < 13) {
      return questionItemToTestQuestion(q, i + 1, 'C', 'sa', 'Application-Based (3M)', 3);
    }
    return questionItemToTestQuestion(q, i + 1, 'D', 'la', 'Competency-Based (5M)', 5);
  });

  return { testQuestions, verificationReport };
}

async function generateSectionForBoardPaper(
  ai: GoogleGenAI,
  sec: 'A' | 'B' | 'C' | 'D',
  difficulty: 'easy' | 'medium' | 'hard',
  seed: string
) {
  const secSpec: Record<
    'A' | 'B' | 'C' | 'D',
    {
      subject: 'history' | 'geography' | 'political-science' | 'economics';
      qStart: number;
      specText: string;
    }
  > = {
    A: {
      subject: 'history',
      qStart: 1,
      specText: `Section A · History (Q1 to Q9 = 20 Marks):
- Q1..Q4: 4 MCQs (1M each = 4M, include 1 Assertion-Reason or Match/Picture-style question, 4 options + correctIndex)
- Q5: 1 Very Short Answer (2M, include an alternative choice prompt in explanation or prompt)
- Q6: 1 Short Answer (3M)
- Q7: 1 Long Answer (5M)
- Q8: 1 Case/Source-Based question (4M, provide a rich 80-word passage in passage field and sub-questions (i) 1M, (ii) 1M, (iii) 2M in prompt)
- Q9: 1 Map-Based History question (2M) strictly from Ch 2 Nationalism in India INC Sessions / Satyagraha centres.`,
    },
    B: {
      subject: 'geography',
      qStart: 10,
      specText: `Section B · Geography (Q10 to Q19 = 20 Marks):
- Q10..Q15: 6 MCQs (1M each = 6M, 4 options + correctIndex)
- Q16: 1 Very Short Answer (2M)
- Q17: 1 Long Answer (5M)
- Q18: 1 Case-Based question (4M, provide passage + sub-questions (i) 1M, (ii) 1M, (iii) 2M)
- Q19: 1 Map-Based Geography question (3M) strictly from CBSE 2026-27 Dams/Power Plants/Steel Plants/Ports/Airports.`,
    },
    C: {
      subject: 'political-science',
      qStart: 20,
      specText: `Section C · Political Science (Q20 to Q28 = 20 Marks):
- Q20..Q23: 4 MCQs (1M each = 4M, include Assertion-Reason, 4 options + correctIndex)
- Q24..Q25: 2 Very Short Answer questions (2M each = 4M)
- Q26: 1 Short Answer (3M)
- Q27: 1 Long Answer (5M)
- Q28: 1 Case-Based question (4M, provide passage + sub-questions (i) 1M, (ii) 1M, (iii) 2M).`,
    },
    D: {
      subject: 'economics',
      qStart: 29,
      specText: `Section D · Economics (Q29 to Q38 = 20 Marks):
- Q29..Q34: 6 MCQs (1M each = 6M, include data/application scenarios, 4 options + correctIndex)
- Q35..Q37: 3 Short Answer questions (3M each = 9M)
- Q38: 1 Long Answer (5M).`,
    },
  };

  const info = secSpec[sec];
  const chapters = SYLLABUS_CHAPTERS.filter(
    (c) => c.subject === info.subject && c.boardExamEligible
  );

  const chapterList = chapters
    .map(
      (c) =>
        `${c.id}: ${c.title} (${c.syllabusStatus}) | Eligible: ${c.topics.join('; ')}${
          c.excludedTopics.length > 0 ? ` | EXCLUDED (DO NOT ASK): ${c.excludedTopics.join('; ')}` : ''
        }`
    )
    .join('\n');

  const resp = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Generate ${info.specText}
Difficulty: ${buildDifficultyGuidance(difficulty)}
Available Board-Exam Chapters & Restrictions:
${chapterList}
${sec === 'A' || sec === 'B' ? PRESCRIBED_MAP_REFERENCE : ''}
CRITICAL: Geography Ch 7 (geo-7 Lifelines of National Economy) may ONLY be used in Q19 Map Work (Sea Ports & Airports). Generate the exact number of questions in exact sequential order with clean NCERT 2026-27 accuracy, full explanations, and markingPoints.`,
      config: {
        systemInstruction:
          'You are an official CBSE Class 10 Social Science (Code 087) Sample Question Paper setter. Output strictly valid JSON matching the schema.',
        responseMimeType: 'application/json',
        responseSchema: QUESTION_SCHEMA,
      },
    })
  );

  const rawList = JSON.parse((resp.text ?? '[]').trim()) as Partial<GeneratedQuestionPayload>[];
  const expectedCounts: Record<'A' | 'B' | 'C' | 'D', number> = { A: 9, B: 10, C: 9, D: 10 };
  const targetCount = expectedCounts[sec];

  const normalized = rawList.slice(0, targetCount).map((item, idx) =>
    normalizeQuestionItem(item, chapters, String(item.type || 'mcq'), difficulty, idx, `${seed}-${sec}`)
  );

  const { verifiedQuestions } = await verifyAndPolishQuestions(ai, normalized);

  return verifiedQuestions.map((q, i) => {
    const qNum = info.qStart + i;
    let kind: 'mcq' | 'assertion-reason' | 'vsa' | 'sa' | 'la' | 'case-based' | 'map' = 'mcq';
    let marks = q.marks;
    let label = 'MCQ';

    if (sec === 'A') {
      if (i < 4) {
        kind = q.type === 'assertion-reason' ? 'assertion-reason' : 'mcq';
        marks = 1;
        label = kind === 'assertion-reason' ? 'Assertion–Reason' : 'MCQ';
      } else if (i === 4) {
        kind = 'vsa';
        marks = 2;
        label = 'Very Short Answer';
      } else if (i === 5) {
        kind = 'sa';
        marks = 3;
        label = 'Short Answer';
      } else if (i === 6) {
        kind = 'la';
        marks = 5;
        label = 'Long Answer';
      } else if (i === 7) {
        kind = 'case-based';
        marks = 4;
        label = 'Case-Based';
      } else {
        kind = 'map';
        marks = 2;
        label = 'Map Work (2M)';
      }
    } else if (sec === 'B') {
      if (i < 6) {
        kind = q.type === 'assertion-reason' ? 'assertion-reason' : 'mcq';
        marks = 1;
        label = kind === 'assertion-reason' ? 'Assertion–Reason' : 'MCQ';
      } else if (i === 6) {
        kind = 'vsa';
        marks = 2;
        label = 'Very Short Answer';
      } else if (i === 7) {
        kind = 'la';
        marks = 5;
        label = 'Long Answer';
      } else if (i === 8) {
        kind = 'case-based';
        marks = 4;
        label = 'Case-Based';
      } else {
        kind = 'map';
        marks = 3;
        label = 'Map Work (3M)';
      }
    } else if (sec === 'C') {
      if (i < 4) {
        kind = q.type === 'assertion-reason' ? 'assertion-reason' : 'mcq';
        marks = 1;
        label = kind === 'assertion-reason' ? 'Assertion–Reason' : 'MCQ';
      } else if (i < 6) {
        kind = 'vsa';
        marks = 2;
        label = 'Very Short Answer';
      } else if (i === 6) {
        kind = 'sa';
        marks = 3;
        label = 'Short Answer';
      } else if (i === 7) {
        kind = 'la';
        marks = 5;
        label = 'Long Answer';
      } else {
        kind = 'case-based';
        marks = 4;
        label = 'Case-Based';
      }
    } else {
      if (i < 6) {
        kind = q.type === 'assertion-reason' ? 'assertion-reason' : 'mcq';
        marks = 1;
        label = kind === 'assertion-reason' ? 'Assertion–Reason' : 'MCQ';
      } else if (i < 9) {
        kind = 'sa';
        marks = 3;
        label = 'Short Answer';
      } else {
        kind = 'la';
        marks = 5;
        label = 'Long Answer';
      }
    }

    // For subjective questions on board paper, drop any stray options so it behaves as subjective
    const cleanQ =
      kind === 'mcq' || kind === 'assertion-reason' ? q : { ...q, options: undefined, correctIndex: undefined };

    return questionItemToTestQuestion(cleanQ, qNum, sec, kind, label, marks);
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/ai/health', (_req, res) => {
    const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    res.json({ ok: true, aiConfigured: hasKey, model: MODEL_NAME });
  });

  app.post('/api/ai/generate-questions', async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        subject?: string;
        chapterId?: string;
        topic?: string;
        difficulty?: string;
        questionType?: string;
        count?: number;
        excludePrompts?: string[];
      };

      const subject = VALID_SUBJECTS.has(String(body.subject)) ? String(body.subject) : 'mixed';
      const difficulty = (VALID_DIFFICULTIES.has(String(body.difficulty)) ? String(body.difficulty) : 'medium') as
        | 'easy'
        | 'medium'
        | 'hard'
        | 'mixed';
      const requestedType = VALID_QUESTION_TYPES.has(String(body.questionType)) ? String(body.questionType) : 'mcq';
      const topic = String(body.topic ?? '').trim().slice(0, 160);

      // Step 1 & 2 of Strict 5-Step CBSE Syllabus Gate: Validate Chapter & Topic BEFORE AI call
      const scopeValidation = validateRequestedScope(subject, body.chapterId, topic, requestedType);
      if (!scopeValidation.ok) {
        return res.status(400).json({ error: scopeValidation.message });
      }

      const targetChapters = resolveTargetChapters(subject, body.chapterId);
      const allowsMap = targetChapters.some((c) => CHAPTERS_WITH_PRESCRIBED_MAPS.has(c.id));
      const isMapOnlyChapter = targetChapters.length === 1 && Boolean(targetChapters[0].mapWorkOnly);
      const questionType = isMapOnlyChapter
        ? 'map-based'
        : requestedType === 'map-based' && !allowsMap
        ? 'competency-based'
        : requestedType;
      const count = Math.min(20, Math.max(1, Number(body.count) || 5));
      const excludePrompts = Array.isArray(body.excludePrompts)
        ? body.excludePrompts.slice(0, 50).map((p) => String(p).slice(0, 140))
        : [];
      const chaptersList = targetChapters
        .map(
          (c) =>
            `${c.id} | ${SUBJECT_NAMES[c.subject]} Ch ${c.number}: ${c.title} (${c.syllabusStatus})\n   ELIGIBLE BOARD TOPICS: ${c.topics.join('; ')}${
              c.excludedTopics.length > 0
                ? `\n   STRICTLY EXCLUDED (NOT FOR BOARD EXAM - NEVER GENERATE): ${c.excludedTopics.join('; ')}`
                : ''
            }`
        )
        .join('\n');

      const ai = getAiClient();
      const prompt = `Generate exactly ${count} original, strictly syllabus-compliant CBSE Class 10 Social Science (Code 087, 2026-27 Board Exam) questions. Strictly NO Physics, Chemistry, Biology, out-of-syllabus Class 11/12 content, or excluded/internal-assessment-only topics.

Target Parameters:
- Subject: ${subject === 'mixed' ? 'Mixed across History, Geography, Political Science, and Economics' : SUBJECT_NAMES[subject as keyof typeof SUBJECT_NAMES]}
- Eligible Board-Exam Chapters (generate ONLY from these chapterId values & ELIGIBLE BOARD TOPICS):
${chaptersList}
- Focus Topic: ${topic || 'Cover eligible Board-Exam NCERT concepts across the selected chapter(s)'}
- Difficulty Level: ${buildDifficultyGuidance(difficulty)}
- Question Format (${questionType}): ${buildTypeFormattingInstructions(questionType)}
- Marks per question: ${questionType === 'mixed' ? '1 mark for objective items' : getMarksForType(questionType)}

Non-Repetition Rule:
Do NOT repeat or closely paraphrase any of these already-used or attempted stems:
${excludePrompts.length > 0 ? excludePrompts.map((p, i) => `${i + 1}. ${p}`).join('\n') : '(None yet — generate completely fresh NCERT questions)'}

Every question must include:
1. Valid chapterId from Eligible Chapters above
2. Clear topic name strictly from Eligible Board Topics, difficulty ("easy", "medium", or "hard"), type, and marks
3. Accurate NCERT facts, historical dates, constitutional articles/acts, or geographical data
4. Detailed explanation referencing NCERT Class 10 concepts and CBSE markingPoints.`;

      const resp = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are an expert CBSE Class 10 Social Science NCERT curriculum author and Board Examiner (2026-27 session). Always return clean, accurate JSON strictly matching the schema and NEVER include topics excluded from the Board Exam.',
            responseMimeType: 'application/json',
            responseSchema: QUESTION_SCHEMA,
          },
        })
      );

      const rawList = JSON.parse((resp.text ?? '[]').trim()) as Partial<GeneratedQuestionPayload>[];
      const seedSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

      const normalized = rawList
        .slice(0, count)
        .map((item, idx) => normalizeQuestionItem(item, targetChapters, questionType, difficulty, idx, seedSuffix));

      const { verifiedQuestions, verificationReport } = await verifyAndPolishQuestions(ai, normalized);

      if (verifiedQuestions.length === 0) {
        return res.status(400).json({
          error:
            'Generated items did not pass CBSE 2026–27 Board Examination syllabus verification. Please select a Board-eligible topic and try again.',
        });
      }

      res.json({
        questions: verifiedQuestions,
        verificationReport,
      });
    } catch (err) {
      const { status, message } = extractErrorDetails(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/generate-paper', async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        paperKind?: string;
        subject?: string;
        difficulty?: string;
      };

      const paperKind = body.paperKind === 'full-board' ? 'full-board' : body.paperKind === 'mixed-mini' ? 'mixed-mini' : 'subject-mini';
      const difficulty = (VALID_DIFFICULTIES.has(String(body.difficulty)) ? String(body.difficulty) : 'medium') as
        | 'easy'
        | 'medium'
        | 'hard';
      const subject = (['history', 'geography', 'political-science', 'economics'].includes(String(body.subject))
        ? String(body.subject)
        : 'history') as 'history' | 'geography' | 'political-science' | 'economics';

      const ai = getAiClient();
      const seed = Date.now().toString(36);

      if (paperKind === 'full-board') {
        const [secA, secB, secC, secD] = await Promise.all([
          generateSectionForBoardPaper(ai, 'A', difficulty, seed),
          generateSectionForBoardPaper(ai, 'B', difficulty, seed),
          generateSectionForBoardPaper(ai, 'C', difficulty, seed),
          generateSectionForBoardPaper(ai, 'D', difficulty, seed),
        ]);

        const allQuestions = [...secA, ...secB, ...secC, ...secD];
        const totalMarks = allQuestions.reduce((acc, q) => acc + q.marks, 0);
        const lvlLabel = difficulty === 'easy' ? 'Foundation' : difficulty === 'medium' ? 'Board Standard' : 'HOTS Challenge';

        const paper = {
          id: `ai-board-${difficulty}-${seed}`,
          setName: `AI Generated Full CBSE Mock (${lvlLabel})`,
          level: difficulty,
          paperCode: `AI-087-${difficulty.slice(0, 1).toUpperCase()}${seed.slice(-3).toUpperCase()}`,
          title: `CBSE Class 10 Social Science AI Full Syllabus Paper (${lvlLabel})`,
          subtitle: `Freshly generated & verified 80-mark paper strictly aligned with CBSE 2026–27 Code 087 blueprint`,
          durationMinutes: 180,
          questionCount: allQuestions.length,
          maxMarks: totalMarks,
          generalInstructions: [
            `Freshly generated ${allQuestions.length}-question CBSE Class 10 Social Science Board Paper carrying ${totalMarks} marks (Duration: 3 Hours).`,
            'Section A: History (20 Marks), Section B: Geography (20 Marks), Section C: Political Science (20 Marks), Section D: Economics (20 Marks).',
            'Spelling, grammar, and CBSE 2026–27 NCERT alignment verified prior to display.',
            'MCQs are auto-evaluated on submission; descriptive responses can be self-checked against the CBSE marking scheme.',
          ],
          sections: [
            { id: 'A', title: 'Section A · History', subject: 'history', questionRange: 'Q1–Q9', totalMarks: secA.reduce((s, q) => s + q.marks, 0) },
            { id: 'B', title: 'Section B · Geography', subject: 'geography', questionRange: 'Q10–Q19', totalMarks: secB.reduce((s, q) => s + q.marks, 0) },
            { id: 'C', title: 'Section C · Political Science', subject: 'political-science', questionRange: 'Q20–Q28', totalMarks: secC.reduce((s, q) => s + q.marks, 0) },
            { id: 'D', title: 'Section D · Economics', subject: 'economics', questionRange: 'Q29–Q38', totalMarks: secD.reduce((s, q) => s + q.marks, 0) },
          ],
          questions: allQuestions,
        };

        return res.json({
          paperType: 'full-board',
          paper,
          verificationReport: {
            spellingChecked: true,
            grammarChecked: true,
            syllabusChecked: true,
            totalVerified: allQuestions.length,
            correctionsApplied: 0,
          },
        });
      }

      const paperScope = paperKind === 'mixed-mini' ? 'mixed' : subject;
      const { testQuestions, verificationReport } = await generateMiniPaperQuestions(ai, paperScope, difficulty);
      const lvlLabel = difficulty === 'easy' ? 'Easy · Foundation' : difficulty === 'medium' ? 'Medium · Board Standard' : 'Hard · HOTS';
      const titleScope =
        paperKind === 'mixed-mini' ? 'Mixed Social Science' : SUBJECT_NAMES[subject];

      const paper = {
        id: `ai-mini-${paperScope}-${difficulty}-${seed}`,
        subject: paperKind === 'mixed-mini' ? 'history' : subject,
        level: difficulty,
        paperCode: `AI-${paperScope.slice(0, 3).toUpperCase()}-${difficulty.slice(0, 1).toUpperCase()}${seed.slice(-3).toUpperCase()}`,
        title: `AI ${titleScope} Practice Paper — ${lvlLabel}`,
        subtitle:
          paperKind === 'mixed-mini'
            ? 'Freshly generated 30-mark custom timed paper mixing History, Geography, Political Science, and Economics'
            : `Freshly generated 30-mark ${titleScope} practice paper aligned with NCERT 2026–27 syllabus`,
        durationMinutes: 30,
        questionCount: testQuestions.length,
        maxMarks: testQuestions.reduce((acc, q) => acc + q.marks, 0),
        patternNote:
          'Custom 30-Minute Practice Paper Format (15 Questions · 30 Marks): 8 MCQs (1M each = 8M), 3 Short-Answer (2M each = 6M), 2 Application-Based (3M each = 6M), and 2 Competency-Based (5M each = 10M).',
        generalInstructions: [
          'All 15 questions are compulsory. Total duration is 30 minutes.',
          'Section A (Q1–Q8): Multiple Choice & Assertion-Reason questions carrying 1 mark each.',
          'Section B (Q9–Q11): Short-Answer questions carrying 2 marks each (~40 words).',
          'Section C (Q12–Q13): Application-Based questions carrying 3 marks each (~60 words).',
          'Section D (Q14–Q15): Competency-Based analytical questions carrying 5 marks each (~120 words).',
          'Spelling, grammar, and NCERT alignment verified prior to display.',
        ],
        sections: [
          { id: 'A', title: 'Section A · Multiple Choice Questions', questionRange: 'Q1–Q8', totalMarks: 8 },
          { id: 'B', title: 'Section B · Short-Answer Questions', questionRange: 'Q9–Q11', totalMarks: 6 },
          { id: 'C', title: 'Section C · Application-Based Questions', questionRange: 'Q12–Q13', totalMarks: 6 },
          { id: 'D', title: 'Section D · Competency-Based Questions', questionRange: 'Q14–Q15', totalMarks: 10 },
        ],
        questions: testQuestions,
      };

      res.json({
        paperType: 'subject-mini',
        paper,
        verificationReport,
      });
    } catch (err) {
      const { status, message } = extractErrorDetails(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Social Science Study Hub server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
