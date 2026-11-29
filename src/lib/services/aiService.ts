import { evaluationEngine } from "@/data/generators/evaluationEngine";
import { getOrBuildQuestionRubric } from "@/data/generators/questionRubricEngine";
import { GeminiErrorCategory } from "@/lib/geminiErrors";
import { AIAnswerEvaluation, InterviewQuestion } from "@/types";

export interface AICapabilityStatus {
  loading: boolean;
  initialized: boolean;
  isServerConfigured: boolean;
  available: boolean;
  mode: "gemini" | "local";
  provider: string;
  message: string;
  lastCheckedAt: string | null;
  requestStatus: "idle" | "checking" | "generating" | "evaluating" | "error";
  lastError: string | null;
}

type StatusListener = (status: AICapabilityStatus) => void;

const INITIAL_STATUS: AICapabilityStatus = {
  loading: typeof window !== "undefined",
  initialized: false,
  isServerConfigured: false,
  available: false,
  mode: "local",
  provider: "Local Deterministic Engine",
  message: "Checking server-side AI availability...",
  lastCheckedAt: null,
  requestStatus: "idle",
  lastError: null,
};

let currentStatus: AICapabilityStatus = { ...INITIAL_STATUS };
let inFlightCheck: Promise<AICapabilityStatus> | null = null;
const listeners = new Set<StatusListener>();

function emitStatus(partial: Partial<AICapabilityStatus>): AICapabilityStatus {
  currentStatus = { ...currentStatus, ...partial };
  listeners.forEach((listener) => {
    try {
      listener(currentStatus);
    } catch {
      // Ignore subscriber render errors during unmount
    }
  });
  return currentStatus;
}

export const aiService = {
  getStatus(): AICapabilityStatus {
    return { ...currentStatus };
  },

  isAvailable(): boolean {
    return currentStatus.available;
  },

  subscribe(listener: StatusListener): () => void {
    listeners.add(listener);
    listener({ ...currentStatus });
    return () => {
      listeners.delete(listener);
    };
  },

  setServerAvailabilityForTest(isAvailable: boolean): void {
    emitStatus({
      loading: false,
      initialized: true,
      isServerConfigured: isAvailable,
      available: isAvailable,
      mode: isAvailable ? "gemini" : "local",
      provider: isAvailable ? "Google Gemini" : "Local Deterministic Engine",
      message: isAvailable
        ? "Server-side Gemini API Key configured and active."
        : "Using Local Deterministic Engine.",
      lastCheckedAt: new Date().toISOString(),
      requestStatus: "idle",
      lastError: null,
    });
  },

  resetState(): void {
    inFlightCheck = null;
    currentStatus = { ...INITIAL_STATUS };
    emitStatus({});
  },

  async ensureInitialized(forceRefresh: boolean = false): Promise<AICapabilityStatus> {
    if (!forceRefresh && currentStatus.initialized) {
      return currentStatus;
    }

    if (inFlightCheck && !forceRefresh) {
      return inFlightCheck;
    }

    emitStatus({ loading: true, requestStatus: "checking" });

    inFlightCheck = (async () => {
      try {
        const res = await fetch("/api/gemini/validate", { method: "GET" });
        const data = await res.json().catch(() => ({}));
        const available = Boolean(data.isServerConfigured && data.valid);
        return emitStatus({
          loading: false,
          initialized: true,
          isServerConfigured: Boolean(data.isServerConfigured),
          available,
          mode: available ? "gemini" : "local",
          provider: available ? "Google Gemini" : "Local Deterministic Engine",
          message:
            data.message ||
            (available
              ? "Server-side Gemini API Key configured and active."
              : "Using local deterministic evaluation engine."),
          lastCheckedAt: new Date().toISOString(),
          requestStatus: "idle",
          lastError: null,
        });
      } catch {
        return emitStatus({
          loading: false,
          initialized: true,
          isServerConfigured: false,
          available: false,
          mode: "local",
          provider: "Local Deterministic Engine",
          message: "Unable to reach validation endpoint; using Local Deterministic Engine.",
          lastCheckedAt: new Date().toISOString(),
          requestStatus: "idle",
          lastError: null,
        });
      } finally {
        inFlightCheck = null;
      }
    })();

    return inFlightCheck;
  },

  async checkServerCapability(): Promise<{
    isServerConfigured: boolean;
    valid: boolean;
    keyHint?: string;
    message: string;
  }> {
    const status = await this.ensureInitialized(false);
    return {
      isServerConfigured: status.isServerConfigured,
      valid: status.available,
      keyHint: status.available ? "Server Environment Configured" : undefined,
      message: status.message,
    };
  },

  async verifyServerConnection(): Promise<{
    valid: boolean;
    errorType?: GeminiErrorCategory;
    message: string;
  }> {
    emitStatus({ loading: true, requestStatus: "checking", lastError: null });
    try {
      const res = await fetch("/api/gemini/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      const valid = Boolean(data.valid);
      emitStatus({
        loading: false,
        initialized: true,
        isServerConfigured: valid || currentStatus.isServerConfigured,
        available: valid,
        mode: valid ? "gemini" : "local",
        provider: valid ? "Google Gemini" : "Local Deterministic Engine",
        message:
          data.message ||
          (valid
            ? "Gemini API Key successfully verified and connected!"
            : "Your Gemini API key could not be authenticated. Check your AI settings."),
        lastCheckedAt: new Date().toISOString(),
        requestStatus: valid ? "idle" : "error",
        lastError: valid ? null : data.message || null,
      });
      return {
        valid,
        errorType: data.errorType,
        message:
          data.message ||
          (valid
            ? "Gemini API Key successfully verified and connected!"
            : "Your Gemini API key could not be authenticated. Check your AI settings."),
      };
    } catch {
      const msg = "Unable to connect to Gemini. Check your internet connection.";
      emitStatus({
        loading: false,
        initialized: true,
        available: false,
        mode: "local",
        provider: "Local Deterministic Engine",
        message: msg,
        lastCheckedAt: new Date().toISOString(),
        requestStatus: "error",
        lastError: msg,
      });
      return {
        valid: false,
        errorType: "network_error",
        message: msg,
      };
    }
  },

  async generateContent(
    prompt: string,
    model?: string
  ): Promise<{
    success: boolean;
    text?: string;
    modelUsed?: string;
    errorType?: GeminiErrorCategory;
    error?: string;
  }> {
    const status = await this.ensureInitialized();
    if (!status.available) {
      return {
        success: false,
        errorType: "empty_key",
        error: "Your Gemini API key could not be authenticated. Check your AI settings.",
      };
    }

    emitStatus({ requestStatus: "generating", lastError: null });
    try {
      const res = await fetch("/api/gemini/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(model ? { prompt, model } : { prompt }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        const errMsg =
          data.error || "Your Gemini API key could not be authenticated. Check your AI settings.";
        emitStatus({ requestStatus: "error", lastError: errMsg });
        return {
          success: false,
          errorType: data.errorType || "unknown",
          error: errMsg,
        };
      }
      emitStatus({ requestStatus: "idle", lastError: null });
      return {
        success: true,
        text: data.text || "",
        modelUsed: data.modelUsed,
      };
    } catch {
      const errMsg = "Unable to connect to Gemini. Check your internet connection.";
      emitStatus({ requestStatus: "error", lastError: errMsg });
      return {
        success: false,
        errorType: "network_error",
        error: errMsg,
      };
    }
  },

  /**
   * Executes structured Gemini evaluation with mandatory local relevance/misconception safeguards,
   * automatically falling back to the deterministic local evaluation engine when Gemini is unavailable or errors.
   */
  async evaluateAnswer(
    question: InterviewQuestion,
    answerText: string,
    timeSpentSeconds: number = 60,
    options?: { skipRemote?: boolean }
  ): Promise<AIAnswerEvaluation> {
    const preCheck = evaluationEngine.validateAnswerPreCheck(question, answerText);
    const localCheck = evaluationEngine.evaluateAnswer(question, answerText, timeSpentSeconds);

    if (options?.skipRemote || !preCheck.isValid || !localCheck.isValid || !localCheck.isRelevant) {
      return localCheck;
    }

    const status = await this.ensureInitialized();
    if (!status.available) {
      return localCheck;
    }

    const remoteEval = await this.evaluateWithGeminiOnly(question, answerText, timeSpentSeconds, localCheck);
    return remoteEval || localCheck;
  },

  async evaluateWithGeminiOnly(
    question: InterviewQuestion,
    answerText: string,
    timeSpentSeconds: number = 60,
    precomputedLocal?: AIAnswerEvaluation
  ): Promise<AIAnswerEvaluation | null> {
    const preCheck = evaluationEngine.validateAnswerPreCheck(question, answerText);
    const localCheck = precomputedLocal || evaluationEngine.evaluateAnswer(question, answerText, timeSpentSeconds);

    if (!preCheck.isValid || !localCheck.isValid || !localCheck.isRelevant) {
      return null;
    }

    const rubric = getOrBuildQuestionRubric(question);
    emitStatus({ requestStatus: "evaluating", lastError: null });

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 25000);
      const res = await fetch("/api/gemini/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          answerText,
          rubric,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        let parsed = data.evaluation;
        if (!parsed && data.text) {
          const jsonMatch = String(data.text).match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            parsed = JSON.parse(jsonMatch[0]);
          }
        }

        if (
          !parsed ||
          typeof parsed !== "object" ||
          typeof parsed.score !== "number" ||
          isNaN(parsed.score)
        ) {
          emitStatus({ requestStatus: "idle" });
          return null;
        }

        const rawMax = typeof parsed.maxScore === "number" && parsed.maxScore > 0 ? parsed.maxScore : 10;
        let normalizedScore10 =
          rawMax === 10
            ? Math.max(0, Math.min(10, parsed.score))
            : Math.max(0, Math.min(10, parsed.score / 10));
        let pctScore = Math.round(normalizedScore10 * 10);

        const isValid = typeof parsed.isValid === "boolean" ? parsed.isValid : true;
        const isRelevant = typeof parsed.isRelevant === "boolean" ? parsed.isRelevant : true;
        const isTechnicallyCorrect =
          typeof parsed.isTechnicallyCorrect === "boolean" ? parsed.isTechnicallyCorrect : pctScore >= 50;

        // Mandatory safeguard gates
        if (!isValid || !isRelevant || !localCheck.isRelevant) {
          normalizedScore10 = 0;
          pctScore = 0;
        }

        const aiIncorrect: string[] = Array.isArray(parsed.incorrectStatements)
          ? parsed.incorrectStatements.map((s: any) => String(s)).filter(Boolean)
          : [];
        const localIncorrect = localCheck.incorrectStatements || [];
        const mergedIncorrect = Array.from(new Set([...aiIncorrect, ...localIncorrect]));

        if (localIncorrect.length > 0 && pctScore > 45) {
          pctScore = 40;
          normalizedScore10 = 4.0;
        }

        const matchedConcepts: string[] = Array.isArray(parsed.matchedConcepts)
          ? parsed.matchedConcepts.map((s: any) => String(s)).filter(Boolean)
          : localCheck.keyPointsCovered;
        const missingConcepts: string[] = Array.isArray(parsed.missingConcepts)
          ? parsed.missingConcepts.map((s: any) => String(s)).filter(Boolean)
          : localCheck.keyPointsMissed;
        const improvementSuggestions: string[] = Array.isArray(parsed.improvementSuggestions)
          ? parsed.improvementSuggestions.map((s: any) => String(s)).filter(Boolean)
          : [localCheck.suggestedImprovement];

        const qualityClassification: AIAnswerEvaluation["qualityClassification"] =
          pctScore === 0
            ? "IRRELEVANT"
            : pctScore >= 86
            ? "EXCELLENT"
            : pctScore >= 70
            ? "GOOD"
            : pctScore >= 45
            ? "PARTIALLY_CORRECT"
            : mergedIncorrect.length > 0
            ? "INCORRECT"
            : "INCOMPLETE";

        const relDim = !isRelevant ? 0 : Math.min(100, Math.max(pctScore, localCheck.relevance));
        const accDim = !isRelevant ? 0 : pctScore;

        emitStatus({ requestStatus: "idle", lastError: null });
        return {
          ...localCheck,
          score: pctScore,
          scoreOutOf10: Number(normalizedScore10.toFixed(1)),
          maxScore: 10,
          isValid,
          isRelevant,
          isTechnicallyCorrect: isTechnicallyCorrect && mergedIncorrect.length === 0,
          relevance: relDim,
          accuracy: accDim,
          technicalAccuracy: accDim,
          technicalCorrectness: accDim,
          topicRelevance: relDim,
          qualityClassification,
          confidenceScore:
            typeof parsed.confidence === "number" ? Math.max(0, Math.min(1, parsed.confidence)) : 0.9,
          strengths:
            matchedConcepts.length > 0
              ? [`Covered key concepts: ${matchedConcepts.slice(0, 3).join(", ")}.`]
              : localCheck.strengths,
          weaknesses:
            mergedIncorrect.length > 0
              ? mergedIncorrect.slice(0, 3)
              : missingConcepts.length > 0
              ? [`Missing concepts: ${missingConcepts.slice(0, 3).join(", ")}.`]
              : localCheck.weaknesses,
          incorrectStatements: mergedIncorrect,
          feedback:
            (typeof parsed.feedback === "string" && parsed.feedback.trim()) ||
            localCheck.feedback,
          whyIncorrect: mergedIncorrect.length > 0 ? mergedIncorrect[0] : undefined,
          keyPointsCovered: matchedConcepts,
          keyPointsMissed: missingConcepts,
          missingConcepts,
          improvementSuggestions,
          suggestedImprovement: improvementSuggestions.join(" ") || localCheck.suggestedImprovement,
          suggestedAnswer: rubric.expectedAnswer,
          evaluationMethod: "gemini",
          rubricId: rubric.questionId,
          evaluatedAt: new Date().toISOString(),
          evaluatedBy: "gemini",
        };
      }

      emitStatus({
        requestStatus: "error",
        lastError: data?.error || "Gemini evaluation failed; using local fallback.",
      });
    } catch (e: any) {
      console.warn("Gemini evaluation call failed, falling back to local semantic evaluation engine:", e);
      emitStatus({
        requestStatus: "error",
        lastError: e?.message || "Gemini evaluation call failed; using local fallback.",
      });
    }
    return null;
  },
};
