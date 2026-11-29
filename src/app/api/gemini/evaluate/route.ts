import { NextResponse } from "next/server";
import { classifyGeminiResponse } from "@/lib/geminiErrors";

export interface StructuredGeminiEvalPayload {
  isValid: boolean;
  isRelevant: boolean;
  isTechnicallyCorrect: boolean;
  score: number; // 0..10
  maxScore: number; // 10
  matchedConcepts: string[];
  missingConcepts: string[];
  incorrectStatements: string[];
  feedback: string;
  improvementSuggestions: string[];
  confidence: number;
  evaluationMethod: "gemini";
}

function validateAndSanitizeGeminiEvaluation(raw: any): StructuredGeminiEvalPayload | null {
  if (!raw || typeof raw !== "object") return null;

  if (
    typeof raw.score !== "number" ||
    isNaN(raw.score) ||
    typeof raw.isValid !== "boolean" ||
    typeof raw.isRelevant !== "boolean" ||
    typeof raw.isTechnicallyCorrect !== "boolean"
  ) {
    return null;
  }

  const rawMax = typeof raw.maxScore === "number" && raw.maxScore > 0 ? raw.maxScore : 10;
  let score = Number(raw.score);

  // Normalize if Gemini accidentally scored out of 100 while declaring maxScore 10 (or used 100 scale)
  if (rawMax === 10 && score > 10 && score <= 100) {
    score = Number((score / 10).toFixed(1));
  } else if (rawMax === 100) {
    score = Number((Math.max(0, Math.min(100, score)) / 10).toFixed(1));
  }

  score = Math.max(0, Math.min(10, score));

  // Mandatory relevance/validity gate enforcement server-side
  if (!raw.isValid || !raw.isRelevant) {
    score = 0;
  }

  const cleanArray = (arr: any): string[] =>
    Array.isArray(arr) ? arr.map((x) => String(x || "").trim()).filter(Boolean) : [];

  const confidence =
    typeof raw.confidence === "number" && !isNaN(raw.confidence)
      ? Math.max(0, Math.min(1, raw.confidence))
      : 0.85;

  return {
    isValid: raw.isValid,
    isRelevant: raw.isRelevant,
    isTechnicallyCorrect: raw.isTechnicallyCorrect,
    score,
    maxScore: 10,
    matchedConcepts: cleanArray(raw.matchedConcepts),
    missingConcepts: cleanArray(raw.missingConcepts),
    incorrectStatements: cleanArray(raw.incorrectStatements),
    feedback: typeof raw.feedback === "string" ? raw.feedback.trim() : "",
    improvementSuggestions: cleanArray(raw.improvementSuggestions),
    confidence,
    evaluationMethod: "gemini",
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { prompt, question, answerText, rubric, model = "gemini-3.5-flash-lite" } = body;

    // Strictly use server-only GEMINI_API_KEY so credentials never transit browser requests or bundles
    const key = (process.env.GEMINI_API_KEY || "").trim();

    if (!key) {
      return NextResponse.json(
        {
          success: false,
          errorType: "empty_key",
          error: "Your Gemini API key could not be authenticated. Check your AI settings.",
        },
        { status: 400 }
      );
    }

    if (key.includes("...") || key.endsWith("…") || key.length < 25) {
      return NextResponse.json(
        {
          success: false,
          errorType: "invalid_key",
          error:
            "The API key appears incomplete or truncated (contains '...'). In Google AI Studio, please click the Copy icon next to the key to copy the full string.",
        },
        { status: 400 }
      );
    }

    let finalPrompt = prompt;
    const isStructuredRequest = Boolean(question && typeof answerText === "string" && rubric);

    if (isStructuredRequest) {
      const isBehavioralPrompt = question.category === "behavioral" || question.category === "hr";
      const behavioralGuidance = isBehavioralPrompt
        ? `BEHAVIORAL EVALUATION FOCUS:
- Evaluate Relevance, Situation, Task, personal Action & Ownership, quantifiable Result, Clarity, and Reflection / Lessons Learned (STAR framework).
- Penalize blame-shifting or avoiding ownership and list those issues in incorrectStatements.`
        : `TECHNICAL EVALUATION FOCUS:
- Award 5.5 to 7.5 out of 10 (half-point precision allowed, e.g. 5.5, 6.0, 6.5) when a concise, technically accurate response directly explains multiple core mechanisms requested (e.g., collision chaining, treeification threshold, complexity bounds), deducting only for omitted secondary details rather than brevity alone.
- Recognize valid technical shorthand (such as "O(log n)", "after 8 nodes", or alternative valid wording) when populating matchedConcepts; do NOT list clearly stated mechanisms in missingConcepts.`;

      finalPrompt = `You are a Principal Technical Interviewer and Assessment Architect evaluating a candidate answer strictly against a question-specific rubric.

MANDATORY SCORING RULES:
1. Evaluate ONLY whether the candidate actually answers the specific question asked.
2. Do NOT award marks merely for keyword overlap, length, or general statements about a broad language (e.g., stating "Java is an object-oriented language" when asked "What is polymorphism in Java?" MUST receive score = 0 and isRelevant = false).
3. A technically true statement about an unrelated topic MUST receive score = 0 and isRelevant = false.
4. Invalid, gibberish, repeated spam, or definitional category errors (e.g., "Polymorphism is a database") MUST receive score = 0.
5. Award fair partial credit (1.0 to 7.5 out of 10, using 0.5 increments when appropriate) for partially correct or concise accurate answers, and reward alternative valid explanations or different variable names.
6. Penalize misconceptions and internal self-contradictions and list them in incorrectStatements.
${behavioralGuidance}

QUESTION METADATA:
- Original Question: ${JSON.stringify(question.text)}
- Category: ${question.category}
- Difficulty: ${rubric.difficultyLevel || question.difficulty}
- Expected Answer: ${JSON.stringify(rubric.expectedAnswer)}
- Critical Concepts: ${JSON.stringify(rubric.criticalConcepts || [])}
- Required Concepts: ${JSON.stringify(rubric.requiredConcepts || [])}
- Optional Concepts: ${JSON.stringify(rubric.optionalConcepts || [])}
- Common Misconceptions: ${JSON.stringify(rubric.commonMisconceptions || [])}
- Evaluation Rubric Weights (Total = ${rubric.maxScore || 10} marks): ${JSON.stringify(rubric.weights || { relevance: 2, conceptualCorrectness: 3, completeness: 2, technicalAccuracy: 2, explanationAndExamples: 1 })}

CANDIDATE ANSWER:
${JSON.stringify(answerText)}

Return ONLY valid JSON matching this exact schema (no markdown code fences):
{
  "isValid": boolean,
  "isRelevant": boolean,
  "isTechnicallyCorrect": boolean,
  "score": number (0 to 10, 0.5 step allowed),
  "maxScore": 10,
  "matchedConcepts": string[],
  "missingConcepts": string[],
  "incorrectStatements": string[],
  "feedback": string,
  "improvementSuggestions": string[],
  "confidence": number (0 to 1),
  "evaluationMethod": "gemini"
}`;
    }

    if (!finalPrompt) {
      return NextResponse.json(
        { success: false, errorType: "bad_request", error: "Prompt or structured question payload is required." },
        { status: 400 }
      );
    }

    const modelsToTry = Array.from(
      new Set([
        model,
        "gemini-3.5-flash-lite",
        "gemini-2.5-flash-lite",
        "gemini-2.0-flash",
        "gemini-3.6-flash",
      ])
    );

    let lastError: any = null;
    let lastStatus = 502;

    for (const targetModel of modelsToTry) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8500);
      try {
        const isGemini3 = targetModel.startsWith("gemini-3");
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": key,
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: finalPrompt }] }],
              ...(isStructuredRequest
                ? {
                  generationConfig: {
                    responseMimeType: "application/json",
                    ...(isGemini3 ? {} : { temperature: 0.1 }),
                  },
                }
                : {}),
            }),
            signal: controller.signal,
          }
        );
        clearTimeout(timeout);

        if (res.ok) {
          const data = await res.json();
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

          if (isStructuredRequest) {
            try {
              const jsonMatch = rawText.match(/\{[\s\S]*\}/);
              if (!jsonMatch) {
                return NextResponse.json(
                  { success: false, errorType: "malformed_response", error: "Gemini returned non-JSON evaluation output." },
                  { status: 502 }
                );
              }
              const parsed = JSON.parse(jsonMatch[0]);
              const validated = validateAndSanitizeGeminiEvaluation(parsed);
              if (!validated) {
                return NextResponse.json(
                  { success: false, errorType: "malformed_response", error: "Gemini JSON failed rubric schema validation." },
                  { status: 502 }
                );
              }
              return NextResponse.json({
                success: true,
                text: rawText,
                evaluation: validated,
                modelUsed: targetModel,
              });
            } catch {
              return NextResponse.json(
                { success: false, errorType: "malformed_response", error: "Failed to parse Gemini evaluation JSON." },
                { status: 502 }
              );
            }
          }

          return NextResponse.json({ success: true, text: rawText, modelUsed: targetModel });
        }

        const errJson = await res.json().catch(() => ({}));
        const classified = classifyGeminiResponse(res.status, errJson);
        lastStatus = res.status >= 400 && res.status < 500 ? res.status : classified.statusCode || 502;
        lastError = classified;

        // Retry next fallback model on 404 model_error or transient upstream 5xx (500/502/503/504);
        // exit immediately on 429 quota_exceeded or 400/401/403 credential errors.
        const isRetriableUpstream5xx = res.status >= 500;
        if (classified.errorType !== "model_error" && !isRetriableUpstream5xx) {
          return NextResponse.json(
            {
              success: false,
              errorType: classified.errorType,
              error: classified.message,
            },
            { status: lastStatus }
          );
        }
      } catch (fetchErr: any) {
        clearTimeout(timeout);
        const classified = classifyGeminiResponse(503, null, fetchErr);
        lastStatus = 503;
        lastError = classified;
        continue;
      }
    }

    return NextResponse.json(
      {
        success: false,
        errorType: lastError?.errorType || "model_error",
        error: lastError?.message || "Requested Gemini model is not available or unsupported.",
      },
      { status: lastStatus }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        errorType: "unknown",
        error: "Your Gemini API key could not be authenticated. Check your AI settings.",
      },
      { status: 500 }
    );
  }
}
