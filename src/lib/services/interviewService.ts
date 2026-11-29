import { storage } from "@/lib/storage";
import { SEED_SESSIONS, SEED_QUESTIONS } from "@/lib/mock-data";
import { questionService } from "./questionService";
import { notificationService } from "./notificationService";
import { preparationPlanService } from "./preparationPlanService";
import { authService } from "./authService";
import { questionEngine } from "@/data/generators/questionEngine";
import { evaluationEngine } from "@/data/generators/evaluationEngine";
import { aiService } from "./aiService";
import { getOrBuildQuestionRubric } from "@/data/generators/questionRubricEngine";
import { InterviewSession, InterviewQuestion, InterviewAnswer, AIAnswerEvaluation } from "@/types";

function getSessionsKey(userId?: string): string {
  const user = authService.getCurrentUser();
  const uid = userId || user?.id || "user_demo_01";
  return uid === "user_demo_01" ? "interview_sessions_demo" : `user_sessions_${uid}`;
}

export const interviewService = {
  getSessions(): InterviewSession[] {
    const user = authService.getCurrentUser();
    const isDemo = !user || user.id === "user_demo_01" || user.email === "arjun.sharma@college.edu";
    const key = getSessionsKey(user?.id);

    if (isDemo) {
      const list = storage.get<InterviewSession[] | null>(key, null);
      if (list === null) {
        storage.set(key, SEED_SESSIONS);
        return SEED_SESSIONS;
      }
      return list;
    }

    // New/registered users start with an EMPTY sessions history (NO DEMO SESSIONS)
    return storage.get<InterviewSession[]>(key, []);
  },

  getSessionById(id: string): InterviewSession | undefined {
    // Look first in current user's sessions
    const found = this.getSessions().find((s) => s.id === id);
    if (found) return found;

    // Fallback search in demo sessions (e.g. for demo evaluations)
    const demoSessions = storage.get<InterviewSession[]>("interview_sessions_demo", SEED_SESSIONS);
    return demoSessions.find((s) => s.id === id);
  },

  getInProgressSession(company?: string, role?: string, mode?: string): InterviewSession | undefined {
    return this.getSessions().find((s) => {
      if (s.status !== "in-progress") return false;
      if (mode && s.interactionMode !== mode) return false;
      if (company && s.company.toLowerCase() !== company.toLowerCase()) return false;
      if (role && s.jobRole.toLowerCase() !== role.toLowerCase()) return false;
      return true;
    });
  },

  createSession(params: {
    company: string;
    jobRole: string;
    interviewType: 'technical' | 'hr' | 'behavioral' | 'mock' | 'coding' | 'system-design' | 'mixed';
    interactionMode: 'video' | 'voice' | 'text';
    difficulty: 'easy' | 'medium' | 'hard';
    durationMinutes?: number;
    count?: number;
    experienceLevel?: string;
    skillsOrTopics?: string;
    questions?: InterviewQuestion[];
    planId?: string;
    activityId?: string;
  }): InterviewSession {
    const user = authService.getCurrentUser();
    const userId = user?.id || "user_demo_01";
    const sessions = this.getSessions();
    const key = getSessionsKey(userId);

    const questionCount = params.count || 3;
    const durationMinutes = params.durationMinutes || 15;
    const durationLimitSeconds = durationMinutes * 60;

    let questionsToUse = params.questions && params.questions.length > 0 ? params.questions : [];

    if (questionsToUse.length === 0) {
      // Generate authentic context-aware questions for this exact company and role
      const generated = questionEngine.generateContextualQuestions({
        company: params.company,
        jobRole: params.jobRole,
        technicalSkill: params.skillsOrTopics || (params.interviewType === "hr" ? "Communication" : "Core Engineering"),
        interviewType: params.interviewType === "mock" || params.interviewType === "mixed" ? "technical" : params.interviewType,
        difficulty: params.difficulty,
        experienceLevel: params.experienceLevel || "Entry to Mid Level",
        count: questionCount,
      });

      questionsToUse = generated.length > 0 ? generated : SEED_QUESTIONS.slice(0, questionCount);
    }

    const newSession: InterviewSession = {
      id: `session_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId,
      title: `${params.company} ${params.jobRole} (${params.interviewType.toUpperCase()})`,
      company: params.company,
      jobRole: params.jobRole,
      interviewType: params.interviewType as any,
      interactionMode: params.interactionMode,
      difficulty: params.difficulty,
      configuredDurationMinutes: durationMinutes,
      durationLimitSeconds,
      experienceLevel: params.experienceLevel || "Entry to Mid Level",
      skillsOrTopics: params.skillsOrTopics,
      questions: questionsToUse,
      answers: [],
      currentQuestionIndex: 0,
      status: "in-progress",
      durationSeconds: 0,
      createdAt: new Date().toISOString(),
      planId: params.planId,
      activityId: params.activityId,
    };

    sessions.unshift(newSession);
    storage.set(key, sessions);
    return newSession;
  },

  getRemainingTimeSeconds(session: InterviewSession): number {
    const limit = session.durationLimitSeconds || (session.configuredDurationMinutes ? session.configuredDurationMinutes * 60 : 900);
    const startMs = new Date(session.createdAt).getTime();
    if (isNaN(startMs)) return limit;
    const elapsed = Math.floor((Date.now() - startMs) / 1000);
    return Math.max(0, limit - elapsed);
  },

  abandonSession(sessionId: string): InterviewSession {
    const user = authService.getCurrentUser();
    const sessions = this.getSessions();
    const key = getSessionsKey(user?.id);
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) throw new Error("Session not found");

    session.status = "abandoned";
    session.completedAt = new Date().toISOString();
    storage.set(key, sessions);
    return session;
  },

  setCurrentQuestionIndex(sessionId: string, index: number): void {
    const user = authService.getCurrentUser();
    const sessions = this.getSessions();
    const key = getSessionsKey(user?.id);
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) return;
    session.currentQuestionIndex = index;
    storage.set(key, sessions);
  },

  evaluateAnswerWithGeminiCachedServerState: undefined as boolean | undefined,
  inFlightEvaluations: new Map<string, Promise<InterviewAnswer>>(),

  async hasServerConfiguredGemini(): Promise<boolean> {
    if (this.evaluateAnswerWithGeminiCachedServerState !== undefined) {
      return this.evaluateAnswerWithGeminiCachedServerState;
    }
    const status = await aiService.ensureInitialized(false);
    return status.available;
  },

  async evaluateAnswerWithGemini(
    question: InterviewQuestion,
    answerText: string,
    _deprecatedClientKey: string = "",
    timeSpentSeconds: number = 60
  ): Promise<AIAnswerEvaluation | null> {
    return aiService.evaluateWithGeminiOnly(question, answerText, timeSpentSeconds);
  },

  evaluateAnswerLocally(question: InterviewQuestion, answerText: string, timeSpentSeconds: number = 60): AIAnswerEvaluation {
    return evaluationEngine.evaluateAnswer(question, answerText, timeSpentSeconds);
  },

  skipQuestion(sessionId: string, questionIndex: number): InterviewAnswer {
    const user = authService.getCurrentUser();
    const sessions = this.getSessions();
    const key = getSessionsKey(user?.id);
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) throw new Error("Session not found");

    const question = session.questions[questionIndex];
    if (!question) throw new Error("Question not found");

    const skippedAnswer: InterviewAnswer = {
      id: `ans_${Date.now()}_${questionIndex}`,
      questionId: question.id,
      questionText: question.text,
      category: question.category,
      answer: "",
      skipped: true,
      status: "SKIPPED",
      timeSpentSeconds: 0,
      score: null,
      aiEvaluation: undefined,
      submittedAt: new Date().toISOString(),
    };

    const existingIdx = session.answers.findIndex((a) => a.questionId === question.id);
    if (existingIdx >= 0) {
      session.answers[existingIdx] = skippedAnswer;
    } else {
      session.answers.push(skippedAnswer);
    }

    storage.set(key, sessions);
    return skippedAnswer;
  },

  async submitAnswer(
    sessionId: string,
    questionIndex: number,
    answerText: string,
    timeSpentSeconds: number
  ): Promise<InterviewAnswer> {
    const user = authService.getCurrentUser();
    const sessions = this.getSessions();
    const key = getSessionsKey(user?.id);
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) throw new Error("Session not found");

    const question = session.questions[questionIndex];
    if (!question) throw new Error("Question not found");
    const isSkipped = !answerText || !answerText.trim();

    // Skipped questions must NEVER invoke Gemini or the evaluation engine and must have score: null
    if (isSkipped) {
      return this.skipQuestion(sessionId, questionIndex);
    }

    // Prevent duplicate concurrent requests for the exact same session + question + answer
    const trimmedAns = answerText.trim();
    const requestDedupKey = `${sessionId}::${question.id}::${trimmedAns}`;
    const existingPending = this.inFlightEvaluations.get(requestDedupKey);
    if (existingPending) {
      return existingPending;
    }

    const workPromise = (async (): Promise<InterviewAnswer> => {
      const existingSameAnswer = session.answers.find(
        (a) =>
          a.questionId === question.id &&
          !a.skipped &&
          a.status !== "SKIPPED" &&
          (a.answer || "").trim() === trimmedAns &&
          a.aiEvaluation
      );
      if (existingSameAnswer) {
        return existingSameAnswer;
      }

      // Avoid unnecessary AI API calls on invalid/gibberish inputs via fast pre-check (Phase 10)
      const preCheck = evaluationEngine.validateAnswerPreCheck(question, answerText);

      // Check server-side GEMINI_API_KEY configuration without reading or transmitting browser-stored secrets
      const hasServerKey = preCheck.isValid ? await this.hasServerConfiguredGemini() : false;
      let aiEvaluation: AIAnswerEvaluation | null = null;

      if (preCheck.isValid && hasServerKey) {
        aiEvaluation = await this.evaluateAnswerWithGemini(
          question,
          answerText,
          "",
          timeSpentSeconds
        );
      }

      if (!aiEvaluation) {
        aiEvaluation = this.evaluateAnswerLocally(question, answerText, timeSpentSeconds);
      }

      const answer: InterviewAnswer = {
        id: `ans_${Date.now()}_${questionIndex}`,
        questionId: question.id,
        questionText: question.text,
        category: question.category,
        answer: answerText,
        skipped: false,
        status: "ANSWERED",
        timeSpentSeconds,
        score: aiEvaluation.score,
        aiEvaluation,
        submittedAt: new Date().toISOString(),
      };

      // Replace or push answer strictly by questionId
      const currentSessions = this.getSessions();
      const currentSession = currentSessions.find((s) => s.id === sessionId) || session;
      const existingIdx = currentSession.answers.findIndex((a) => a.questionId === question.id);
      if (existingIdx >= 0) {
        currentSession.answers[existingIdx] = answer;
      } else {
        currentSession.answers.push(answer);
      }

      currentSession.durationSeconds += timeSpentSeconds;
      storage.set(key, currentSessions);
      return answer;
    })();

    this.inFlightEvaluations.set(requestDedupKey, workPromise);
    try {
      return await workPromise;
    } finally {
      this.inFlightEvaluations.delete(requestDedupKey);
    }
  },

  finishSession(sessionId: string): InterviewSession {
    const user = authService.getCurrentUser();
    const sessions = this.getSessions();
    const key = getSessionsKey(user?.id);
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) throw new Error("Session not found");

    const isSkippedEntry = (a: InterviewAnswer) =>
      Boolean(a.skipped || a.status === "SKIPPED" || !a.answer || !a.answer.trim());

    // Normalize skipped records so they never carry stale numeric scores or AI evaluation payloads
    session.answers = session.answers.map((a) => {
      if (isSkippedEntry(a)) {
        return {
          ...a,
          answer: "",
          skipped: true,
          status: "SKIPPED" as const,
          score: null,
          aiEvaluation: undefined,
        };
      }
      return {
        ...a,
        skipped: false,
        status: a.status ?? ("ANSWERED" as const),
      };
    });

    const totalQuestions = session.questions.length;
    const answeredRecords = session.answers.filter(
      (a) => !a.skipped && a.status !== "SKIPPED" && typeof a.score === "number" && !isNaN(a.score) && Boolean(a.answer?.trim())
    );
    const validScores = answeredRecords
      .map((a) => a.score)
      .filter((s): s is number => typeof s === "number" && !isNaN(s));

    const answeredCount = answeredRecords.length;
    const skippedRecords = session.answers.filter((a) => a.skipped || a.status === "SKIPPED");
    const recordedQuestionIds = new Set(session.answers.map((a) => a.questionId));
    const unansweredCount = session.questions.filter((q) => !recordedQuestionIds.has(q.id)).length;
    const skippedCount = skippedRecords.length + unansweredCount;

    // Genuine 0% remains 0%, valid average otherwise; skipped questions excluded from numerator and denominator
    const avgScore = validScores.length > 0
      ? Math.round(validScores.reduce((acc, s) => acc + s, 0) / validScores.length)
      : 0;

    // Extract aggregated strengths & improvement areas
    const strengths = Array.from(new Set(answeredRecords.flatMap((a) => a.aiEvaluation?.strengths || []))).slice(0, 4);
    const improvements = Array.from(new Set(answeredRecords.flatMap((a) => a.aiEvaluation?.weaknesses || []))).slice(0, 4);
    const recommendedSkills = Array.from(new Set(answeredRecords.flatMap((a) => a.aiEvaluation?.keyPointsMissed || []))).slice(0, 4);

    session.status = "completed";
    session.overallScore = avgScore;
    session.answeredCount = answeredCount;
    session.skippedCount = skippedCount;
    session.unansweredCount = unansweredCount;
    session.strengths = strengths.length > 0 ? strengths : ["Attempted mock session under timed interview conditions."];
    session.improvements = improvements.length > 0 ? improvements : ["Practice elaborating on technical trade-offs and complexity analysis."];
    session.recommendedSkills = recommendedSkills.length > 0 ? recommendedSkills : session.questions.flatMap((q) => q.tags).slice(0, 4);
    session.nextRecommendations = [
      "Review the question model answers and practice restructuring your responses.",
      "Conduct another technical round focusing on weak conceptual areas.",
    ];
    session.completedAt = new Date().toISOString();

    if (answeredCount === 0) {
      session.summaryFeedback = "Session completed with all questions skipped or unattempted. Final score is 0/100. Practice again under timed conditions to establish your baseline competency score.";
    } else {
      session.summaryFeedback = `Comprehensive evaluation complete. Candidate achieved an overall score of ${avgScore}/100 across ${answeredCount} answered prompt(s).`;
    }

    storage.set(key, sessions);

    // Auto-advance preparation plan roadmap if session was linked to a plan activity (BUG-08)
    if (session.planId && session.activityId) {
      try {
        preparationPlanService.completeActivity(session.planId, session.activityId);
      } catch (e) {
        console.warn("Failed to auto-advance linked preparation plan activity:", e);
      }
    }

    // Trigger completion notification
    notificationService.addNotification({
      userId: session.userId,
      title: `${session.company} Mock Interview Evaluated (${avgScore}/100)`,
      message: `Your ${session.title} was completed and scored ${avgScore}%. View your comprehensive score breakdown now.`,
      type: "interview",
      read: false,
      actionUrl: `/evaluation/${session.id}`,
    });

    return session;
  },

  deleteSession(sessionId: string): InterviewSession[] {
    const user = authService.getCurrentUser();
    const key = getSessionsKey(user?.id);
    const list = this.getSessions().filter((s) => s.id !== sessionId);
    storage.set(key, list);
    return list;
  },
};
