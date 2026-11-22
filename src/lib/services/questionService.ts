import { storage } from "@/lib/storage";
import { SEED_QUESTIONS } from "@/lib/mock-data";
import { questionEngine } from "@/data/generators/questionEngine";
import { InterviewQuestion } from "@/types";

const QUESTIONS_KEY = "questions_bank";
const GEMINI_API_KEY_STORAGE = "mockmate_gemini_api_key";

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
  error?: string;
}

export const questionService = {
  getSavedApiKey(): string {
    return storage.get<string>(GEMINI_API_KEY_STORAGE, "");
  },

  saveApiKey(key: string): void {
    storage.set(GEMINI_API_KEY_STORAGE, key.trim());
  },

  async testGeminiApiKey(key: string): Promise<{ valid: boolean; message: string }> {
    const trimmed = (key || "").trim();
    if (!trimmed || trimmed.length < 15) {
      return { valid: false, message: "API key is too short or empty." };
    }
    if (trimmed.startsWith("AQ.")) {
      return {
        valid: false,
        message: "Invalid Key Format: The token you entered starts with 'AQ.', which appears to be an OAuth/CLI credential token rather than an API Key. Google Gemini API keys start with 'AIzaSy...' and can be created for free at https://aistudio.google.com/app/apikey",
      };
    }
    try {
      const res = await fetch("/api/gemini/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: trimmed }),
      });
      const data = await res.json();
      return {
        valid: !!data.valid,
        message: data.message || (data.valid ? "Key verified successfully!" : "Verification failed."),
      };
    } catch (e: any) {
      return { valid: false, message: `Error connecting to verification service: ${e.message || "Offline"}` };
    }
  },

  getQuestions(): InterviewQuestion[] {
    const list = storage.get<InterviewQuestion[]>(QUESTIONS_KEY, SEED_QUESTIONS);
    // Upgrade if legacy seed (12 or fewer) was stored
    if (!list || list.length <= 12) {
      storage.set(QUESTIONS_KEY, SEED_QUESTIONS);
      return SEED_QUESTIONS;
    }
    return list;
  },

  saveCustomQuestion(q: Omit<InterviewQuestion, "id">): InterviewQuestion {
    const list = this.getQuestions();
    const newQuestion: InterviewQuestion = {
      ...q,
      id: `q_saved_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    list.unshift(newQuestion);
    storage.set(QUESTIONS_KEY, list);
    return newQuestion;
  },

  deleteQuestion(id: string): void {
    const list = this.getQuestions().filter((q) => q.id !== id);
    storage.set(QUESTIONS_KEY, list);
  },

  async generateQuestions(options: GenerateOptions): Promise<GenerateResult> {
    // Mode A: Real Gemini API Mode
    if (options.mode === "gemini") {
      const apiKey = (options.geminiApiKey || this.getSavedApiKey()).trim();
      if (!apiKey) {
        return {
          questions: [],
          isGeminiLive: false,
          error: "No Gemini API key provided. Please enter a valid Google Gemini API Key or switch to Curated Demo Mode.",
        };
      }

      try {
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
        const res = await fetch("/api/gemini/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ apiKey, prompt }),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          return {
            questions: [],
            isGeminiLive: false,
            error: data.error || `Gemini API Error: Status ${res.status}. Please verify your key or quota.`,
          };
        }

        const rawText = data.text || "";
        const jsonMatch = rawText.match(/\[[\s\S]*\]/);
        if (!jsonMatch) {
          return {
            questions: [],
            isGeminiLive: false,
            error: "Gemini API responded, but output did not contain valid structured question JSON. Please retry.",
          };
        }

        const parsed = JSON.parse(jsonMatch[0]);
        const formatted: InterviewQuestion[] = parsed.map((item: any, idx: number) => ({
          id: `q_gemini_${Date.now()}_${idx}`,
          text: item.text,
          category: item.category || options.interviewType,
          company: options.company,
          jobRole: options.jobRole,
          expectedAnswer: item.expectedAnswer || "Candidates should structure approach, discuss tradeoffs, and quantify performance.",
          difficulty: options.difficulty,
          tags: item.tags || [options.technicalSkill, options.company],
          timeEstimate: item.timeEstimate || (options.difficulty === "hard" ? 240 : 180),
          source: 'gemini-live' as const,
        }));

        return { questions: formatted, isGeminiLive: true };
      } catch (err: any) {
        return {
          questions: [],
          isGeminiLive: false,
          error: `Network error reaching Gemini API: ${err.message || "Failed to fetch"}. Check your internet connection.`,
        };
      }
    }

    // Mode B: Curated Intelligent Demo Mode using the Context-Aware Question Engine
    await new Promise((r) => setTimeout(r, 600)); // Natural UX pause

    const generated = questionEngine.generateContextualQuestions({
      company: options.company,
      jobRole: options.jobRole,
      technicalSkill: options.technicalSkill,
      interviewType: options.interviewType,
      difficulty: options.difficulty,
      experienceLevel: options.experienceLevel,
      count: options.count,
    });

    return { questions: generated, isGeminiLive: false };
  },
};
