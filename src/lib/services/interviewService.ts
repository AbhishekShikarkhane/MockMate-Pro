import { storage } from "@/lib/storage";
import { SEED_SESSIONS, SEED_QUESTIONS } from "@/lib/mock-data";
import { questionService } from "./questionService";
import { notificationService } from "./notificationService";
import { preparationPlanService } from "./preparationPlanService";
import { authService } from "./authService";
import { questionEngine } from "@/data/generators/questionEngine";
import { evaluationEngine } from "@/data/generators/evaluationEngine";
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
      const list = storage.get<InterviewSession[]>(key, SEED_SESSIONS);
      if (!list || list.length <= 1) {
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
    interviewType: 'technical' | 'hr' | 'behavioral' | 'mock' | 'coding' | 'system-design';
    interactionMode: 'video' | 'voice' | 'text';
    difficulty: 'easy' | 'medium' | 'hard';
    questions?: InterviewQuestion[];
    planId?: string;
    activityId?: string;
  }): InterviewSession {
    const user = authService.getCurrentUser();
    const userId = user?.id || "user_demo_01";
    const sessions = this.getSessions();
    const key = getSessionsKey(userId);

    let questionsToUse = params.questions && params.questions.length > 0 ? params.questions : [];

    if (questionsToUse.length === 0) {
      // Generate authentic context-aware questions for this exact company and role
      const generated = questionEngine.generateContextualQuestions({
        company: params.company,
        jobRole: params.jobRole,
        technicalSkill: "Core Engineering",
        interviewType: params.interviewType === "mock" ? "technical" : params.interviewType,
        difficulty: params.difficulty,
        experienceLevel: "Entry to Mid Level",
        count: 3,
      });

      questionsToUse = generated.length > 0 ? generated : SEED_QUESTIONS.slice(0, 3);
    }

    const newSession: InterviewSession = {
      id: `session_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId,
      title: `${params.company} ${params.jobRole} AI Mock (${params.interactionMode.toUpperCase()})`,
      company: params.company,
      jobRole: params.jobRole,
      interviewType: params.interviewType,
      interactionMode: params.interactionMode,
      difficulty: params.difficulty,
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

  async evaluateAnswerWithGemini(
    question: InterviewQuestion,
    answerText: string,
    apiKey: string
  ): Promise<AIAnswerEvaluation | null> {
    try {
      const prompt = `You are a Principal Technical Interviewer evaluating a candidate answer.
Question: "${question.text}"
Category: ${question.category}
Difficulty: ${question.difficulty}
Expected core points: "${question.expectedAnswer || "General industry standards"}"

Candidate Answer:
"${answerText}"

Evaluate the answer rigorously. Return ONLY a valid JSON object with this exact structure:
{
  "score": 85,
  "relevance": 90,
  "accuracy": 88,
  "clarity": 82,
  "communication": 84,
  "structure": 86,
  "strengths": ["Clear explanation of core mechanism", "Acknowledged concurrency edge case"],
  "weaknesses": ["Did not quantify scale or throughput", "Could structure opening more directly"],
  "feedback": "Comprehensive response with solid technical depth.",
  "keyPointsCovered": ["State management", "Complexity analysis"],
  "keyPointsMissed": ["Distributed retry backoff"],
  "suggestedImprovement": "Lead with the high-level principle before diving into implementation details.",
  "suggestedAnswer": "High impact ideal response text here"
}`;

      const res = await fetch("/api/gemini/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey, prompt }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const rawText = data.text || "";
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          return {
            score: Math.min(100, Math.max(40, parsed.score || 80)),
            relevance: Math.min(100, Math.max(40, parsed.relevance || 80)),
            accuracy: Math.min(100, Math.max(40, parsed.accuracy || 80)),
            clarity: Math.min(100, Math.max(40, parsed.clarity || 80)),
            communication: Math.min(100, Math.max(40, parsed.communication || 80)),
            structure: Math.min(100, Math.max(40, parsed.structure || 80)),
            strengths: parsed.strengths || ["Addressed key elements of the prompt."],
            weaknesses: parsed.weaknesses || ["Could provide more quantified examples."],
            feedback: parsed.feedback || "Evaluated by Gemini AI.",
            keyPointsCovered: parsed.keyPointsCovered || ["Primary algorithmic thesis"],
            keyPointsMissed: parsed.keyPointsMissed || ["Edge-case boundary testing"],
            suggestedImprovement: parsed.suggestedImprovement || "Always state tradeoffs clearly.",
            suggestedAnswer: parsed.suggestedAnswer || question.expectedAnswer || "Structured model answer.",
            evaluatedAt: new Date().toISOString(),
            evaluatedBy: "gemini",
          };
        }
      }
    } catch (e) {
      console.warn("Gemini evaluation call failed, falling back to rubric evaluation:", e);
    }
    return null;
  },

  evaluateAnswerLocally(question: InterviewQuestion, answerText: string, timeSpentSeconds: number = 60): AIAnswerEvaluation {
    return evaluationEngine.evaluateAnswer(question, answerText, timeSpentSeconds);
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
    const isSkipped = !answerText || !answerText.trim();

    // Check if Gemini API key is configured
    const apiKey = questionService.getSavedApiKey();
    let aiEvaluation: AIAnswerEvaluation | null = null;

    if (!isSkipped && apiKey && apiKey.length > 15) {
      aiEvaluation = await this.evaluateAnswerWithGemini(question, answerText, apiKey);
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
      skipped: isSkipped,
      timeSpentSeconds,
      score: aiEvaluation.score,
      aiEvaluation,
      submittedAt: new Date().toISOString(),
    };

    // Replace or push answer
    const existingIdx = session.answers.findIndex((a) => a.questionId === question.id);
    if (existingIdx >= 0) {
      session.answers[existingIdx] = answer;
    } else {
      session.answers.push(answer);
    }

    session.durationSeconds += timeSpentSeconds;
    storage.set(key, sessions);
    return answer;
  },

  finishSession(sessionId: string): InterviewSession {
    const user = authService.getCurrentUser();
    const sessions = this.getSessions();
    const key = getSessionsKey(user?.id);
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) throw new Error("Session not found");

    const validAnswers = session.answers.filter((a) => !a.skipped && a.score);
    const avgScore = validAnswers.length > 0
      ? Math.round(validAnswers.reduce((acc, a) => acc + (a.score || 0), 0) / validAnswers.length)
      : 0;

    session.status = "completed";
    session.overallScore = avgScore;
    session.completedAt = new Date().toISOString();
    if (validAnswers.length === 0) {
      session.summaryFeedback = "Session completed with all questions skipped or unattempted. Final score is 0/100. Practice again under timed conditions to establish your baseline competency score.";
    } else {
      session.summaryFeedback = `Comprehensive evaluation complete. Candidate achieved an overall score of ${avgScore}/100 across ${validAnswers.length} answered prompt(s).`;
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
