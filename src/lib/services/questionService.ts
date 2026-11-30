import { storage } from "@/lib/storage";
import { SEED_QUESTIONS } from "@/lib/mock-data";
import { questionEngine } from "@/data/generators/questionEngine";
import { authService } from "./authService";
import { aiService } from "./aiService";
import { InterviewQuestion } from "@/types";
import { GeminiErrorCategory } from "@/lib/geminiErrors";

const DEFAULT_QUESTIONS_KEY = "questions_bank";
const LEGACY_GEMINI_API_KEY_STORAGE = "mockmate_gemini_api_key";
const LEGACY_GEMINI_API_KEY_VERIFIED = "mockmate_gemini_api_key_verified";

function purgeLegacyClientApiKeys(): void {
  storage.remove(LEGACY_GEMINI_API_KEY_STORAGE);
  storage.remove(LEGACY_GEMINI_API_KEY_VERIFIED);
  const legacyKeys = [
    LEGACY_GEMINI_API_KEY_STORAGE,
    LEGACY_GEMINI_API_KEY_VERIFIED,
    `mockmate_proto_${LEGACY_GEMINI_API_KEY_STORAGE}`,
    `mockmate_proto_${LEGACY_GEMINI_API_KEY_VERIFIED}`,
    "gemini_api_key",
  ];
  if (typeof window !== "undefined") {
    const stores = [window.localStorage, window.sessionStorage];
    for (const store of stores) {
      if (!store || typeof store.removeItem !== "function") continue;
      try {
        for (const k of legacyKeys) {
          store.removeItem(k);
        }
      } catch {
        // Ignore storage access failures in restricted environments
      }
    }
  }
}

function getActiveUserId(explicitId?: string): string {
  if (explicitId) return explicitId;
  const user = authService.getCurrentUser();
  return user?.id || "user_demo_01";
}

function getQuestionsKey(userId?: string): string {
  const uid = getActiveUserId(userId);
  return uid === "user_demo_01" ? DEFAULT_QUESTIONS_KEY : `user_question_bank_${uid}`;
}

function getHistoryKey(userId?: string): string {
  const uid = getActiveUserId(userId);
  return uid === "user_demo_01" ? "question_history_demo" : `user_question_history_${uid}`;
}

function getEvaluationsKey(userId?: string): string {
  const uid = getActiveUserId(userId);
  return uid === "user_demo_01" ? "question_evaluations_demo" : `user_question_evaluations_${uid}`;
}

export interface GenerateOptions {
  company: string;
  jobRole: string;
  interviewType: 'technical' | 'hr' | 'behavioral' | 'coding' | 'system-design';
  technicalSkill: string;
  difficulty: 'easy' | 'medium' | 'hard';
  count: number;
  experienceLevel: string;
  geminiApiKey?: string;
  mode: 'demo' | 'gemini';
}

export interface GenerateResult {
  questions: InterviewQuestion[];
  isGeminiLive: boolean;
  isDemoMode?: boolean;
  error?: string;
  errorType?: GeminiErrorCategory;
}

export interface QuestionEvaluationRecord {
  id: string;
  questionId: string;
  questionText: string;
  category: string;
  difficulty: string;
  company: string;
  jobRole: string;
  answerText: string;
  evaluation: any;
  score?: number;
  dimensions?: {
    accuracy: number;
    relevance: number;
    clarity: number;
    depth?: number;
    structure?: number;
    completeness?: number;
  };
  timestamp: string;
  evaluatorSource: 'simulated' | 'gemini-live';
}

/**
 * Validates, deduplicates, and sanitizes questions generated either via Gemini or Demo Engine.
 * Rejects malformed or incomplete records according to Phase 5 requirements.
 */
function validateAndSanitizeQuestions(
  rawList: any[],
  options: GenerateOptions,
  source: 'gemini-live' | 'curated-local'
): InterviewQuestion[] {
  if (!Array.isArray(rawList)) return [];

  const validQuestions: InterviewQuestion[] = [];
  const seenTexts = new Set<string>();

  const validCategories = new Set(['technical', 'hr', 'behavioral', 'coding', 'system-design']);
  const validDifficulties = new Set(['easy', 'medium', 'hard']);

  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i];
    if (!item || typeof item !== "object") continue;

    const rawPrompt = typeof item.text === "string" ? item.text.trim() : "";
    if (rawPrompt.length < 15) continue; // Reject empty or trivial prompts

    const normKey = rawPrompt.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (seenTexts.has(normKey)) continue; // Reject duplicate questions
    seenTexts.add(normKey);

    const category = validCategories.has(item.category)
      ? item.category
      : options.interviewType;

    const difficulty = validDifficulties.has(item.difficulty)
      ? item.difficulty
      : options.difficulty;

    const tags = Array.isArray(item.tags) && item.tags.length > 0
      ? item.tags.map((t: any) => String(t).trim()).filter(Boolean)
      : [options.technicalSkill, options.company, difficulty];

    const expectedAnswer = typeof item.expectedAnswer === "string" && item.expectedAnswer.trim().length >= 15
      ? item.expectedAnswer.trim()
      : "Candidates should structure approach, discuss tradeoffs, and quantify performance.";

    const timeEstimate = typeof item.timeEstimate === "number" && item.timeEstimate >= 60 && item.timeEstimate <= 360
      ? item.timeEstimate
      : difficulty === "hard" ? 240 : difficulty === "medium" ? 180 : 120;

    validQuestions.push({
      id: item.id && !item.id.includes("undefined")
        ? item.id
        : `q_${source === 'gemini-live' ? 'gemini' : 'ctx'}_${Date.now()}_${validQuestions.length}`,
      text: rawPrompt,
      category,
      company: item.company || options.company,
      jobRole: item.jobRole || options.jobRole,
      expectedAnswer,
      difficulty,
      tags,
      timeEstimate,
      source,
    });
  }

  return validQuestions;
}

export const questionService = {
  purgeLegacyKeys(): void {
    purgeLegacyClientApiKeys();
  },

  getSavedApiKey(): string {
    purgeLegacyClientApiKeys();
    return "";
  },

  isKeyVerified(): boolean {
    return aiService.isAvailable();
  },

  isApiKeyVerified(): boolean {
    return aiService.isAvailable();
  },

  saveApiKey(_key: string, _verified: boolean = false): void {
    // Client-side persistence of API keys in localStorage/sessionStorage is prohibited for security
    purgeLegacyClientApiKeys();
  },

  clearApiKey(): void {
    purgeLegacyClientApiKeys();
    aiService.resetState();
  },

  async checkServerApiKey(): Promise<{ isServerConfigured: boolean; valid: boolean; keyHint?: string; message: string }> {
    return aiService.checkServerCapability();
  },

  async testGeminiApiKey(key?: string): Promise<{ valid: boolean; errorType?: GeminiErrorCategory; message: string }> {
    if (typeof key === "string") {
      const trimmed = key.trim();
      if (!trimmed) {
        return {
          valid: false,
          errorType: "empty_key",
          message: "Your Gemini API key could not be authenticated. Check your AI settings.",
        };
      }
      if (trimmed.includes("...") || trimmed.endsWith("…") || trimmed.length < 25) {
        return {
          valid: false,
          errorType: "invalid_key",
          message: "The API key appears incomplete or truncated (contains '...'). In Google AI Studio, please click the Copy icon next to the key to copy the full string.",
        };
      }
    }

    return aiService.verifyServerConnection();
  },

  getQuestions(userId?: string): InterviewQuestion[] {
    const key = getQuestionsKey(userId);
    const uid = getActiveUserId(userId);
    const isDemo = uid === "user_demo_01";

    const stored = storage.get<InterviewQuestion[] | null>(key, null);
    if (stored === null) {
      const initial = [...SEED_QUESTIONS];
      storage.set(key, initial);
      return initial;
    }
    if (isDemo && stored.length <= 12) {
      const initial = [...SEED_QUESTIONS];
      storage.set(key, initial);
      return initial;
    }
    return stored;
  },

  saveCustomQuestion(q: Omit<InterviewQuestion, "id">, userId?: string): InterviewQuestion {
    const key = getQuestionsKey(userId);
    const list = this.getQuestions(userId);
    const newQuestion: InterviewQuestion = {
      ...q,
      id: `q_saved_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    list.unshift(newQuestion);
    storage.set(key, list);
    return newQuestion;
  },

  deleteQuestion(id: string, userId?: string): void {
    const key = getQuestionsKey(userId);
    const list = this.getQuestions(userId).filter((q) => q.id !== id);
    storage.set(key, list);
  },

  saveToHistory(questions: InterviewQuestion[], userId?: string): void {
    if (!questions || questions.length === 0) return;
    const key = getHistoryKey(userId);
    const history = storage.get<InterviewQuestion[]>(key, []);
    const updated = [...questions, ...history].slice(0, 50); // Keep latest 50
    storage.set(key, updated);
  },

  getHistory(userId?: string): InterviewQuestion[] {
    const key = getHistoryKey(userId);
    return storage.get<InterviewQuestion[]>(key, []);
  },

  saveEvaluationRecord(record: Omit<QuestionEvaluationRecord, "id" | "timestamp">, userId?: string): QuestionEvaluationRecord {
    const key = getEvaluationsKey(userId);
    const records = storage.get<QuestionEvaluationRecord[]>(key, []);
    const evalData = record.evaluation || {};
    const score = record.score !== undefined ? record.score : (evalData.score ?? 0);

    // Phase 10: Prevent duplicate evaluation records for identical repeated submissions
    const trimmedAns = (record.answerText || "").trim();
    const latest = records[0];
    if (
      latest &&
      latest.questionId === record.questionId &&
      (latest.answerText || "").trim() === trimmedAns &&
      latest.score === score
    ) {
      return latest;
    }

    const dimensions = record.dimensions || {
      accuracy: evalData.accuracy ?? evalData.technicalAccuracy ?? 0,
      relevance: evalData.relevance ?? evalData.topicRelevance ?? 0,
      clarity: evalData.clarity ?? 0,
      depth: evalData.depth ?? evalData.conceptualDepth ?? evalData.conceptualUnderstanding ?? 0,
      structure: evalData.structure ?? 0,
      completeness: evalData.completeness ?? 0,
    };
    const newRecord: QuestionEvaluationRecord = {
      ...record,
      score,
      dimensions,
      id: `q_eval_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    records.unshift(newRecord);
    storage.set(key, records.slice(0, 50));
    return newRecord;
  },

  getEvaluationRecords(userId?: string): QuestionEvaluationRecord[] {
    const key = getEvaluationsKey(userId);
    return storage.get<QuestionEvaluationRecord[]>(key, []);
  },

  async generateQuestions(options: GenerateOptions, userId?: string): Promise<GenerateResult> {
    // Mode A: Real Gemini API Mode via centralized aiService (strictly server-side GEMINI_API_KEY)
    if (options.mode === "gemini") {
      purgeLegacyClientApiKeys();
      const prompt = `You are a Principal Technical Interviewer and Hiring Bar Raiser at ${options.company}. Generate exactly ${options.count} realistic, challenging interview questions for the role "${options.jobRole}" focusing on "${options.technicalSkill}" with difficulty level "${options.difficulty}" for experience level "${options.experienceLevel}". The interview category is "${options.interviewType}".
Return ONLY a valid JSON array of objects with this exact structure:
[
  {
    "text": "Detailed question prompt text here",
    "category": "${options.interviewType}",
    "difficulty": "${options.difficulty}",
    "tags": ["Tag1", "Tag2"],
    "expectedAnswer": "Concise key points expected in the candidate answer",
    "timeEstimate": 180
  }
]`;
      const data = await aiService.generateContent(prompt);
      if (!data.success) {
        return {
          questions: [],
          isGeminiLive: false,
          errorType: data.errorType || "unknown",
          error: data.error || "Your Gemini API key could not be authenticated. Check your AI settings.",
        };
      }

      const rawText = data.text || "";
      const jsonMatch = rawText.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        return {
          questions: [],
          isGeminiLive: false,
          errorType: "unknown",
          error: "Gemini API responded, but output did not contain valid structured question JSON. Please retry or switch to Curated Demo Mode.",
        };
      }

      let parsed: any[] = [];
      try {
        parsed = JSON.parse(jsonMatch[0]);
      } catch {
        return {
          questions: [],
          isGeminiLive: false,
          errorType: "unknown",
          error: "Gemini API response contained invalid JSON syntax. Please retry.",
        };
      }

      const sanitized = validateAndSanitizeQuestions(parsed, options, "gemini-live");
      if (sanitized.length === 0) {
        return {
          questions: [],
          isGeminiLive: false,
          errorType: "unknown",
          error: "Generated questions from Gemini failed quality schema validation. Please retry.",
        };
      }

      this.saveToHistory(sanitized, userId);
      return { questions: sanitized, isGeminiLive: true };
    }

    // Mode B: Curated Intelligent Demo Mode using the Context-Aware Question Engine
    await new Promise((r) => setTimeout(r, 400)); // Natural UX pause

    const generated = questionEngine.generateContextualQuestions({
      company: options.company,
      jobRole: options.jobRole,
      technicalSkill: options.technicalSkill,
      interviewType: options.interviewType,
      difficulty: options.difficulty,
      experienceLevel: options.experienceLevel,
      count: options.count,
    });

    const sanitized = validateAndSanitizeQuestions(generated, options, 'curated-local');
    this.saveToHistory(sanitized, userId);

    return { questions: sanitized, isGeminiLive: false, isDemoMode: true };
  },
};
