/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useEffect, useState } from 'react';
import { FormalExamResults } from './components/FormalExamResults';
import { FormalExamRunner } from './components/FormalExamRunner';
import { FormalExamSolutions } from './components/FormalExamSolutions';
import { Header } from './components/Header';
import { MapAttemptCommitPayload } from './components/MapCategoryWorkspace';
import { QuizResults } from './components/QuizResults';
import { QuizRunner } from './components/QuizRunner';
import { DashboardPage } from './dashboard/DashboardPage';
import { CHAPTERS, SUBJECT_METAS } from './data/syllabus';
import { getAllBoardPapers } from './mock-tests/fullBoardPapers';
import { getSubjectMiniPaper } from './mock-tests/subjectMiniPapers';
import { AiGeneratorPage } from './pages/AiGeneratorPage';
import { DailyPracticePage } from './pages/DailyPracticePage';
import { FullMockPage } from './pages/FullMockPage';
import { HomePage } from './pages/HomePage';
import { ImportantRevisionPage } from './pages/ImportantRevisionPage';
import { MapPracticePage } from './pages/MapPracticePage';
import { OswaalBankPage } from './pages/OswaalBankPage';
import { QuestionBankPage } from './pages/QuestionBankPage';
import { SubjectsPage } from './pages/SubjectsPage';
import { SubjectTestsPage } from './pages/SubjectTestsPage';
import { SyllabusVerificationPage } from './pages/SyllabusVerificationPage';
import {
  AppRoute,
  DifficultyLevel,
  FormalTestAttempt,
  FullBoardPaper,
  MapCategoryStats,
  QuestionItem,
  QuizAttemptRecord,
  QuizConfig,
  StudentProgress,
  SubjectId,
  SubjectMiniPaper,
} from './types';
import { generateNewQuestions } from './utils/aiGenerator';
import { getAllQuestions, getDailyQuizQuestions, getObjectiveQuestions, shuffleQuestions } from './utils/questionBank';
import { buildChapterQuizSet } from './utils/chapterQuizStats';
import {
  computeStreak,
  createInitialProgress,
  getTodayKey,
  loadProgress,
  saveProgress,
} from './utils/storage';

export default function App() {
  const [progress, setProgress] = useState<StudentProgress>(() => loadProgress());
  const [route, setRoute] = useState<AppRoute>('home');

  // Navigation & Subject Selection State
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('history');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('hist-1');
  const [, setBankRefreshTick] = useState(0);

  // Formal Test / Board Mock Active Session State
  const [activeMiniPaper, setActiveMiniPaper] = useState<SubjectMiniPaper | null>(null);
  const [activeBoardPaper, setActiveBoardPaper] = useState<FullBoardPaper | null>(null);
  const [activeFormalAttempt, setActiveFormalAttempt] = useState<FormalTestAttempt | null>(null);
  const [forceFreshPaper, setForceFreshPaper] = useState(false);
  const [solutionsMode, setSolutionsMode] = useState<'paper' | 'answer-key' | 'marking-scheme'>('answer-key');

  // Quiz Runner Active Session State
  const [activeQuizConfig, setActiveQuizConfig] = useState<QuizConfig | null>(null);
  const [activeQuizQuestions, setActiveQuizQuestions] = useState<QuestionItem[]>([]);
  const [activeQuizAttempt, setActiveQuizAttempt] = useState<QuizAttemptRecord | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', progress.theme === 'dark');
    saveProgress(progress);
  }, [progress]);

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleTheme = () => {
    setProgress((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }));
  };

  const toggleBookmark = (qId: string) => {
    setProgress((p) => {
      const exists = p.bookmarks.includes(qId);
      const bookmarks = exists ? p.bookmarks.filter((id) => id !== qId) : [qId, ...p.bookmarks];
      return { ...p, bookmarks };
    });
  };

  const toggleMasteredFlashcard = (cardId: string) => {
    setProgress((p) => {
      const exists = p.masteredFlashcards.includes(cardId);
      const masteredFlashcards = exists
        ? p.masteredFlashcards.filter((id) => id !== cardId)
        : [...p.masteredFlashcards, cardId];
      return { ...p, masteredFlashcards };
    });
  };

  const launchQuiz = (config: QuizConfig, questions: QuestionItem[]) => {
    setActiveQuizConfig(config);
    setActiveQuizQuestions(questions);
    setActiveQuizAttempt(null);
    navigate('active-quiz');
  };

  const startDailyQuiz = () => {
    const qs = getDailyQuizQuestions(10);
    launchQuiz(
      {
        id: `daily-${getTodayKey()}`,
        title: `Daily Social Science Quiz (${getTodayKey()})`,
        source: 'daily',
        mode: 'timed',
        subject: 'all',
        difficulty: 'all',
        questionCount: qs.length,
        durationSeconds: 600,
      },
      qs
    );
  };

  const startSubjectMiniTest = (subject: SubjectId, level: DifficultyLevel, forceFresh = true) => {
    const paper = getSubjectMiniPaper(subject, level);
    setActiveMiniPaper(paper);
    setForceFreshPaper(forceFresh);
    navigate('subject-exam');
  };

  const openMiniSolutions = (
    subject: SubjectId,
    level: DifficultyLevel,
    mode: 'paper' | 'answer-key' | 'marking-scheme'
  ) => {
    setActiveMiniPaper(getSubjectMiniPaper(subject, level));
    setSolutionsMode(mode);
    navigate('subject-solutions');
  };

  const startBoardPaper = (paper: FullBoardPaper, forceFresh = true) => {
    setActiveBoardPaper(paper);
    setForceFreshPaper(forceFresh);
    navigate('board-exam');
  };

  const openBoardSolutions = (
    paper: FullBoardPaper,
    mode: 'paper' | 'answer-key' | 'marking-scheme'
  ) => {
    setActiveBoardPaper(paper);
    setSolutionsMode(mode);
    navigate('board-solutions');
  };

  const handleQuizComplete = (attempt: QuizAttemptRecord, finalQuestions?: QuestionItem[]) => {
    if (finalQuestions && finalQuestions.length > 0) {
      setActiveQuizQuestions(finalQuestions);
    }
    setActiveQuizAttempt(attempt);

    setProgress((prev) => {
      const wrongSet = new Set(prev.incorrectBank);
      for (const id of attempt.incorrectQuestionIds) {
        wrongSet.add(id);
      }
      // Remove questions answered correctly in this attempt from incorrectBank
      const incorrectSetNow = new Set(attempt.incorrectQuestionIds);
      for (const id of attempt.questionIds) {
        if (!incorrectSetNow.has(id)) {
          wrongSet.delete(id);
        }
      }

      let completedDates = prev.dailyStreak.completedDates;
      let currentStreak = prev.dailyStreak.currentStreak;
      if (attempt.source === 'daily') {
        const today = getTodayKey();
        if (!completedDates.includes(today)) {
          completedDates = [...completedDates, today];
          currentStreak = computeStreak(completedDates);
        }
      }

      return {
        ...prev,
        incorrectBank: Array.from(wrongSet),
        dailyStreak: { completedDates, currentStreak },
        quizAttempts: [attempt, ...prev.quizAttempts].slice(0, 60),
      };
    });

    navigate('quiz-results');
  };

  const handleToggleQuizSubjectivePoint = (
    qId: string,
    pointIndex: number,
    pointMarks: number,
    totalQMarks: number
  ) => {
    if (!activeQuizAttempt) return;
    const key = `${qId}-mp-${pointIndex}`;
    const prevMap = activeQuizAttempt.checkedSubjectivePoints ?? {};
    const prevChecked = Boolean(prevMap[key]);
    const nextChecked = !prevChecked;
    const nextMap = { ...prevMap, [key]: nextChecked };
    const delta = nextChecked ? pointMarks : -pointMarks;
    const nextScore = Math.max(0, Math.min(activeQuizAttempt.maxScore, activeQuizAttempt.scoreObtained + delta));

    // Recompute if all points or >= half of marks for this question are now checked
    const qObj = activeQuizQuestions.find((item) => item.id === qId);
    let nextIncorrectIds = [...activeQuizAttempt.incorrectQuestionIds];
    if (qObj && qObj.markingPoints) {
      const checkedCountForQ = qObj.markingPoints.filter((_, idx) => Boolean(nextMap[`${qId}-mp-${idx}`])).length;
      if (checkedCountForQ >= Math.ceil(totalQMarks / 2)) {
        nextIncorrectIds = nextIncorrectIds.filter((id) => id !== qId);
      } else if (!nextIncorrectIds.includes(qId)) {
        nextIncorrectIds.push(qId);
      }
    }

    const updated: QuizAttemptRecord = {
      ...activeQuizAttempt,
      checkedSubjectivePoints: nextMap,
      scoreObtained: nextScore,
      percentage: activeQuizAttempt.maxScore > 0 ? Math.round((nextScore / activeQuizAttempt.maxScore) * 100) : 0,
      incorrectQuestionIds: nextIncorrectIds,
    };

    setActiveQuizAttempt(updated);
    setProgress((prev) => ({
      ...prev,
      quizAttempts: prev.quizAttempts.map((a) => (a.attemptId === updated.attemptId ? updated : a)),
    }));
  };

  const handleFormalComplete = (attempt: FormalTestAttempt) => {
    setActiveFormalAttempt(attempt);
    setProgress((prev) => ({
      ...prev,
      formalAttempts: [...prev.formalAttempts.filter((a) => a.attemptId !== attempt.attemptId), attempt],
    }));
    navigate(attempt.paperType === 'full-board' ? 'board-results' : 'subject-results');
  };

  const handleToggleMarkingPoint = (pointId: string, marksValue: number) => {
    if (!activeFormalAttempt) return;
    const prevChecked = Boolean(activeFormalAttempt.checkedMarkingPoints[pointId]);
    const nextChecked = !prevChecked;
    const nextMap = { ...activeFormalAttempt.checkedMarkingPoints, [pointId]: nextChecked };
    const delta = nextChecked ? marksValue : -marksValue;
    const nextSubjMarks = Math.max(0, activeFormalAttempt.subjectiveSelfMarks + delta);
    const nextTotal = Math.min(activeFormalAttempt.maxMarks, activeFormalAttempt.objectiveMarks + nextSubjMarks);
    const updated: FormalTestAttempt = {
      ...activeFormalAttempt,
      checkedMarkingPoints: nextMap,
      subjectiveSelfMarks: nextSubjMarks,
      totalMarks: nextTotal,
      percentage: activeFormalAttempt.maxMarks > 0 ? Math.round((nextTotal / activeFormalAttempt.maxMarks) * 100) : 0,
    };
    setActiveFormalAttempt(updated);
    setProgress((prev) => ({
      ...prev,
      formalAttempts: prev.formalAttempts.map((a) => (a.attemptId === updated.attemptId ? updated : a)),
    }));
  };

  const handleInspectFormalAttempt = (attempt: FormalTestAttempt) => {
    setActiveFormalAttempt(attempt);
    if (attempt.paperType === 'full-board') {
      const found = getAllBoardPapers().find((p) => p.id === attempt.paperId) ?? getAllBoardPapers()[0];
      setActiveBoardPaper(found);
      navigate('board-results');
    } else if (attempt.subject) {
      setActiveMiniPaper(getSubjectMiniPaper(attempt.subject, attempt.level));
      navigate('subject-results');
    }
  };

  const handleInspectQuizAttempt = (attempt: QuizAttemptRecord) => {
    const allMap = new Map(getAllQuestions().map((q) => [q.id, q]));
    const qs = attempt.questionIds.map((id) => allMap.get(id)).filter((q): q is QuestionItem => Boolean(q));
    setActiveQuizQuestions(qs);
    setActiveQuizAttempt(attempt);
    navigate('quiz-results');
  };

  const handleCommitMapAttempt = (payload: MapAttemptCommitPayload) => {
    const pct = payload.total > 0 ? Math.round((payload.score / payload.total) * 100) : 0;
    const wrongCount = Math.max(0, payload.total - payload.score);

    setProgress((p) => {
      const prevMap = p.mapCategoryStats ?? {};
      const existing: MapCategoryStats = prevMap[payload.categoryKey] ?? {
        categoryKey: payload.categoryKey,
        subject: payload.subject,
        questionsAttempted: 0,
        correctAnswers: 0,
        incorrectAnswers: 0,
        bestScorePct: 0,
        masteredLocationIds: [],
        revisionLocationIds: [],
        attempts: [],
      };

      const masteredSet = new Set(existing.masteredLocationIds);
      const revisionSet = new Set(existing.revisionLocationIds);

      for (const id of payload.correctLocationIds) {
        masteredSet.add(id);
        revisionSet.delete(id);
      }
      for (const id of payload.incorrectLocationIds) {
        revisionSet.add(id);
        masteredSet.delete(id);
      }

      const updatedCategoryStats: MapCategoryStats = {
        ...existing,
        questionsAttempted: existing.questionsAttempted + payload.total,
        correctAnswers: existing.correctAnswers + payload.score,
        incorrectAnswers: existing.incorrectAnswers + wrongCount,
        bestScorePct: Math.max(existing.bestScorePct, pct),
        masteredLocationIds: Array.from(masteredSet),
        revisionLocationIds: Array.from(revisionSet),
        attempts: [
          {
            timestamp: Date.now(),
            mode: payload.mode,
            score: payload.score,
            total: payload.total,
            percentage: pct,
            correctLocationIds: payload.correctLocationIds,
            incorrectLocationIds: payload.incorrectLocationIds,
            durationSeconds: payload.durationSeconds,
          },
          ...existing.attempts,
        ].slice(0, 30),
      };

      return {
        ...p,
        mapAttempts: [
          {
            timestamp: Date.now(),
            mode: payload.subject,
            score: payload.score,
            total: payload.total,
            chapterId: payload.chapterId,
            difficulty: payload.difficulty,
          },
          ...p.mapAttempts,
        ].slice(0, 60),
        mapCategoryStats: {
          ...prevMap,
          [payload.categoryKey]: updatedCategoryStats,
        },
      };
    });
  };

  const activeBoardPaperResolved = activeBoardPaper ?? getAllBoardPapers()[0];

  return (
    <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#141210] text-[#1C1A17] dark:text-[#F5F2EB] transition-colors">
      <Header
        currentRoute={route}
        theme={progress.theme}
        streakDays={progress.dailyStreak.currentStreak}
        onNavigate={navigate}
        onToggleTheme={toggleTheme}
        onStartDailyQuiz={startDailyQuiz}
      />

      <main>
        {route === 'home' && (
          <HomePage
            progress={progress}
            onNavigate={navigate}
            onOpenSubjectChapter={(subj, chapId) => {
              setSelectedSubject(subj);
              if (chapId) {
                setSelectedChapterId(chapId);
              } else {
                const first = CHAPTERS.find((c) => c.subject === subj);
                if (first) setSelectedChapterId(first.id);
              }
              navigate('subjects');
            }}
            onStartSubjectTest={(subj, lvl) => startSubjectMiniTest(subj, lvl, true)}
            onStartDailyQuiz={startDailyQuiz}
          />
        )}

        {route === 'subjects' && (
          <SubjectsPage
            selectedSubject={selectedSubject}
            selectedChapterId={selectedChapterId}
            progress={progress}
            onSelectSubject={(s) => {
              setSelectedSubject(s);
              const first = CHAPTERS.find((c) => c.subject === s);
              if (first) setSelectedChapterId(first.id);
            }}
            onSelectChapter={setSelectedChapterId}
            onToggleMasteredFlashcard={toggleMasteredFlashcard}
            onToggleBookmark={toggleBookmark}
            onUpdateCompletionTarget={(targetPct) =>
              setProgress((p) => ({ ...p, chapterCompletionTarget: targetPct }))
            }
            onLaunchQuiz={launchQuiz}
            onQuestionsUpdated={() => setBankRefreshTick((t) => t + 1)}
            onOpenSubjectTests={(s) => {
              setSelectedSubject(s);
              navigate('subject-tests');
            }}
            onOpenSyllabusAudit={() => navigate('syllabus-audit')}
          />
        )}

        {route === 'subject-tests' && (
          <SubjectTestsPage
            selectedSubject={selectedSubject}
            formalAttempts={progress.formalAttempts}
            onSelectSubject={setSelectedSubject}
            onStartTest={startSubjectMiniTest}
            onViewAttempt={handleInspectFormalAttempt}
            onOpenSolutions={openMiniSolutions}
            onOpenAiGenerator={() => navigate('ai-generator')}
          />
        )}

        {route === 'subject-exam' && activeMiniPaper && (
          <FormalExamRunner
            paperId={activeMiniPaper.id}
            paperType="subject-mini"
            subject={activeMiniPaper.subject}
            level={activeMiniPaper.level}
            title={activeMiniPaper.title}
            subtitle={activeMiniPaper.subtitle}
            durationMinutes={activeMiniPaper.durationMinutes}
            maxMarks={activeMiniPaper.maxMarks}
            questions={activeMiniPaper.questions}
            sections={activeMiniPaper.sections}
            forceFresh={forceFreshPaper}
            onComplete={handleFormalComplete}
            onExit={() => navigate('subject-tests')}
          />
        )}

        {route === 'subject-results' && activeFormalAttempt && activeMiniPaper && (
          <FormalExamResults
            title={activeMiniPaper.title}
            attempt={activeFormalAttempt}
            questions={activeMiniPaper.questions}
            onToggleMarkingPoint={handleToggleMarkingPoint}
            onRetake={() => startSubjectMiniTest(activeMiniPaper.subject, activeMiniPaper.level, true)}
            onOpenSolutions={(mode) => {
              setSolutionsMode(mode);
              navigate('subject-solutions');
            }}
            onBack={() => navigate('subject-tests')}
          />
        )}

        {route === 'subject-solutions' && activeMiniPaper && (
          <FormalExamSolutions
            paperCode={activeMiniPaper.paperCode}
            title={activeMiniPaper.title}
            subtitle={activeMiniPaper.subtitle}
            durationMinutes={activeMiniPaper.durationMinutes}
            maxMarks={activeMiniPaper.maxMarks}
            patternNote={activeMiniPaper.patternNote}
            generalInstructions={activeMiniPaper.generalInstructions}
            sections={activeMiniPaper.sections}
            questions={activeMiniPaper.questions}
            initialMode={solutionsMode}
            onStartExam={() => {
              setForceFreshPaper(true);
              navigate('subject-exam');
            }}
            onBack={() => navigate('subject-tests')}
          />
        )}

        {route === 'full-mock' && (
          <FullMockPage
            formalAttempts={progress.formalAttempts}
            onStartBoardPaper={startBoardPaper}
            onViewAttempt={handleInspectFormalAttempt}
            onOpenSolutions={openBoardSolutions}
            onOpenAiGenerator={() => navigate('ai-generator')}
          />
        )}

        {route === 'board-exam' && (
          <FormalExamRunner
            paperId={activeBoardPaperResolved.id}
            paperType="full-board"
            level={activeBoardPaperResolved.level}
            title={activeBoardPaperResolved.title}
            subtitle={activeBoardPaperResolved.subtitle}
            durationMinutes={activeBoardPaperResolved.durationMinutes}
            maxMarks={activeBoardPaperResolved.maxMarks}
            questions={activeBoardPaperResolved.questions}
            sections={activeBoardPaperResolved.sections}
            forceFresh={forceFreshPaper}
            onComplete={handleFormalComplete}
            onExit={() => navigate('full-mock')}
          />
        )}

        {route === 'board-results' && activeFormalAttempt && (
          <FormalExamResults
            title={activeBoardPaperResolved.title}
            attempt={activeFormalAttempt}
            questions={activeBoardPaperResolved.questions}
            onToggleMarkingPoint={handleToggleMarkingPoint}
            onRetake={() => startBoardPaper(activeBoardPaperResolved, true)}
            onOpenSolutions={(mode) => {
              setSolutionsMode(mode);
              navigate('board-solutions');
            }}
            onBack={() => navigate('full-mock')}
          />
        )}

        {route === 'board-solutions' && (
          <FormalExamSolutions
            paperCode={activeBoardPaperResolved.paperCode}
            title={activeBoardPaperResolved.title}
            subtitle={activeBoardPaperResolved.subtitle}
            durationMinutes={activeBoardPaperResolved.durationMinutes}
            maxMarks={activeBoardPaperResolved.maxMarks}
            generalInstructions={activeBoardPaperResolved.generalInstructions}
            sections={activeBoardPaperResolved.sections}
            questions={activeBoardPaperResolved.questions}
            initialMode={solutionsMode}
            onStartExam={() => {
              setForceFreshPaper(true);
              navigate('board-exam');
            }}
            onBack={() => navigate('full-mock')}
          />
        )}

        {route === 'question-bank' && (
          <QuestionBankPage
            bookmarks={progress.bookmarks}
            onToggleBookmark={toggleBookmark}
            onOpenAiGenerator={() => navigate('ai-generator')}
            onPracticeFiltered={(title, qs, mode) =>
              launchQuiz(
                {
                  id: `qb-${Date.now()}`,
                  title,
                  source: 'custom',
                  mode,
                  questionCount: qs.length,
                  durationSeconds: Math.max(10, qs.length) * 60,
                },
                qs
              )
            }
          />
        )}

        {route === 'oswaal' && (
          <OswaalBankPage
            bookmarks={progress.bookmarks}
            onToggleBookmark={toggleBookmark}
            onQuestionsChanged={() => setBankRefreshTick((t) => t + 1)}
            onLaunchQuiz={(title, qs, mode) =>
              launchQuiz(
                {
                  id: `osw-${Date.now()}`,
                  title,
                  source: 'oswaal',
                  mode,
                  questionCount: qs.length,
                  durationSeconds: Math.max(10, qs.length) * 60,
                },
                qs
              )
            }
          />
        )}

        {route === 'important' && (
          <ImportantRevisionPage
            onStartPresetQuiz={(title, qs, mode) =>
              launchQuiz(
                {
                  id: `imp-${Date.now()}`,
                  title,
                  source: 'quick-revision',
                  mode,
                  questionCount: qs.length,
                  durationSeconds: Math.max(10, qs.length) * 60,
                },
                qs
              )
            }
            onOpenMaps={() => navigate('maps')}
          />
        )}

        {route === 'maps' && (
          <MapPracticePage
            progress={progress}
            onCommitMapAttempt={handleCommitMapAttempt}
          />
        )}

        {route === 'daily-practice' && (
          <DailyPracticePage
            progress={progress}
            onLaunchQuiz={launchQuiz}
            onOpenAiGenerator={() => navigate('ai-generator')}
          />
        )}

        {route === 'ai-generator' && (
          <AiGeneratorPage
            progress={progress}
            bookmarks={progress.bookmarks}
            onToggleBookmark={toggleBookmark}
            onQuestionsUpdated={() => setBankRefreshTick((t) => t + 1)}
            onLaunchQuiz={launchQuiz}
            onStartGeneratedMiniPaper={(paper) => {
              setActiveMiniPaper(paper);
              setForceFreshPaper(true);
              navigate('subject-exam');
            }}
            onStartGeneratedBoardPaper={(paper) => {
              setActiveBoardPaper(paper);
              setForceFreshPaper(true);
              navigate('board-exam');
            }}
            onViewMiniSolutions={(paper, mode) => {
              setActiveMiniPaper(paper);
              setSolutionsMode(mode);
              navigate('subject-solutions');
            }}
            onViewBoardSolutions={(paper, mode) => {
              setActiveBoardPaper(paper);
              setSolutionsMode(mode);
              navigate('board-solutions');
            }}
            onOpenSyllabusAudit={() => navigate('syllabus-audit')}
          />
        )}

        {route === 'syllabus-audit' && (
          <SyllabusVerificationPage
            onOpenChapter={(subj, chapId) => {
              setSelectedSubject(subj);
              setSelectedChapterId(chapId);
              navigate('subjects');
            }}
            onOpenMapLab={() => navigate('maps')}
          />
        )}

        {route === 'active-quiz' && activeQuizConfig && (
          <QuizRunner
            config={activeQuizConfig}
            questions={activeQuizQuestions}
            bookmarks={progress.bookmarks}
            onToggleBookmark={toggleBookmark}
            onQuestionsUpdated={() => setBankRefreshTick((t) => t + 1)}
            onComplete={handleQuizComplete}
            onCancel={() => navigate('daily-practice')}
          />
        )}

        {route === 'quiz-results' && activeQuizAttempt && (
          <QuizResults
            attempt={activeQuizAttempt}
            questions={activeQuizQuestions}
            bookmarks={progress.bookmarks}
            onToggleBookmark={toggleBookmark}
            onToggleSubjectivePoint={handleToggleQuizSubjectivePoint}
            onPracticeIncorrect={(wrongList) =>
              launchQuiz(
                {
                  id: `repair-${Date.now()}`,
                  title: `Mistake Repair (${wrongList.length} Qs)`,
                  source: 'incorrect',
                  mode: 'practice',
                  questionCount: wrongList.length,
                  durationSeconds: Math.max(5, wrongList.length) * 60,
                },
                wrongList
              )
            }
            onGenerateNewQuiz={() => {
              if (activeQuizConfig?.chapterId && activeQuizConfig.chapterId !== 'all') {
                const excludeIds = new Set(activeQuizQuestions.map((q) => q.id));
                const nextQs = buildChapterQuizSet({
                  chapterId: activeQuizConfig.chapterId,
                  difficulty: activeQuizConfig.difficulty ?? 'all',
                  questionType: activeQuizConfig.questionType ?? 'mixed',
                  count: activeQuizConfig.questionCount || 10,
                  excludeIds,
                });
                launchQuiz(
                  {
                    ...activeQuizConfig,
                    id: `ch-next-${Date.now()}`,
                    questionCount: nextQs.length,
                  },
                  nextQs
                );
              } else {
                navigate('subjects');
              }
            }}
            onGenerateAiSet={async () => {
              const cfg = activeQuizConfig;
              const subj = cfg?.subject && cfg.subject !== 'all' ? cfg.subject : 'mixed';
              const diff = cfg?.difficulty && cfg.difficulty !== 'all' ? cfg.difficulty : 'medium';
              const res = await generateNewQuestions({
                subject: subj,
                chapterId: cfg?.chapterId || 'all',
                topic: cfg?.topic || '',
                difficulty: diff,
                questionType: 'mcq',
                count: Math.min(10, Math.max(5, activeQuizQuestions.length)),
                excludePrompts: activeQuizQuestions.map((q) => q.prompt),
              });
              setBankRefreshTick((t) => t + 1);
              launchQuiz(
                {
                  id: `ai-next-${Date.now()}`,
                  title: `Fresh AI Set · ${subj === 'mixed' ? 'Mixed' : SUBJECT_METAS[subj].name}`,
                  source: 'ai-unlimited',
                  mode: 'practice',
                  subject: cfg?.subject ?? 'all',
                  chapterId: cfg?.chapterId,
                  difficulty: cfg?.difficulty ?? 'medium',
                  topic: cfg?.topic,
                  questionCount: res.questions.length,
                  durationSeconds: Math.max(10, res.questions.length) * 60,
                },
                res.questions
              );
            }}
            onRetrySameQuiz={() => {
              if (activeQuizConfig) {
                launchQuiz({ ...activeQuizConfig, id: `retry-${Date.now()}` }, activeQuizQuestions);
              } else {
                navigate('subjects');
              }
            }}
            onBackHome={() => navigate('subjects')}
          />
        )}

        {route === 'dashboard' && (
          <DashboardPage
            progress={progress}
            onInspectFormalAttempt={handleInspectFormalAttempt}
            onInspectQuizAttempt={handleInspectQuizAttempt}
            onDrillWeakChapter={(chId) => {
              const ch = CHAPTERS.find((c) => c.id === chId)!;
              const pool = shuffleQuestions(getObjectiveQuestions().filter((q) => q.chapterId === chId)).slice(0, 15);
              launchQuiz(
                {
                  id: `weak-${chId}-${Date.now()}`,
                  title: `Weak Chapter Drill: ${ch.title}`,
                  source: 'weak-topics',
                  mode: 'practice',
                  subject: ch.subject,
                  chapterId: chId,
                  questionCount: pool.length,
                  durationSeconds: Math.max(10, pool.length) * 60,
                },
                pool
              );
            }}
            onStartMock={() => navigate('full-mock')}
            onOpenMapCentre={() => navigate('maps')}
            onResetProgress={() => {
              const fresh = createInitialProgress();
              setProgress(fresh);
            }}
          />
        )}
      </main>
    </div>
  );
}
