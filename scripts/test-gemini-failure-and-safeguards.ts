/**
 * Phase 3, 4 & 6 Verification Suite: Server-Only Gemini Security, Failure Simulation, Safeguards, Deduplication & Latency
 * Tests mocked upstream Gemini API responses + real Next.js API route handlers + interviewService fallback.
 * NOTE: Uses fake test tokens purely inside mocked fetch assertions; does NOT claim live Gemini verification when GEMINI_API_KEY is unconfigured.
 */

import { NextRequest } from "next/server";
import { POST as evaluatePOST } from "../src/app/api/gemini/evaluate/route";
import { GET as validateGET, POST as validatePOST } from "../src/app/api/gemini/validate/route";
import { interviewService } from "../src/lib/services/interviewService";
import { questionService } from "../src/lib/services/questionService";
import { storage } from "../src/lib/storage";
import { InterviewQuestion } from "../src/types";

let passed = 0;
let failed = 0;

function assert(cond: boolean, id: string, desc: string, info?: any) {
  if (cond) {
    passed++;
    console.log(`\x1b[32m[PASS]\x1b[0m ${id}: ${desc}`);
  } else {
    failed++;
    console.error(`\x1b[31m[FAIL]\x1b[0m ${id}: ${desc}`, info ?? "");
  }
}

function setupBrowserShim() {
  const localMem = new Map<string, string>();
  const sessionMem = new Map<string, string>();
  const makeStorage = (mem: Map<string, string>) => ({
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k: string, v: string) => { mem.set(k, String(v)); },
    removeItem: (k: string) => { mem.delete(k); },
    clear: () => { mem.clear(); },
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    get length() { return mem.size; },
  });
  (globalThis as any).window = {
    localStorage: makeStorage(localMem),
    sessionStorage: makeStorage(sessionMem),
  };
  (globalThis as any).localStorage = (globalThis as any).window.localStorage;
  (globalThis as any).sessionStorage = (globalThis as any).window.sessionStorage;
  return { localMem, sessionMem };
}

function makeEvalReq(body: Record<string, any>) {
  return new NextRequest("http://localhost:3001/api/gemini/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function makeValidateReq(body: Record<string, any>) {
  return new NextRequest("http://localhost:3001/api/gemini/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const sampleQuestion: InterviewQuestion = {
  id: "q_gemini_audit_01",
  text: "Explain how Java's HashMap handles collisions internally and what happens after Java 8 when buckets grow large.",
  category: "technical",
  difficulty: "medium",
  company: "Google",
  jobRole: "Software Engineer",
  tags: ["Java", "HashMap", "Data Structures"],
  expectedConcepts: [
    "HashMap computes key hashCode to select a bucket index",
    "Separate chaining with linked list handles collisions",
    "Java 8 converts bucket linked list to balanced Red-Black Tree when threshold reaches 8",
    "Lookup complexity is O(1) average and O(log N) worst case in treeified bins",
  ],
  expectedAnswer:
    "HashMap computes hashCode to map keys to array buckets. Collisions form a linked list, and in Java 8 once a bin reaches 8 nodes (TREEIFY_THRESHOLD) it converts to a Red-Black Tree giving O(log N) worst-case lookups.",
};

const sampleRubric = {
  expectedAnswer: sampleQuestion.expectedAnswer,
  criticalConcepts: sampleQuestion.expectedConcepts,
  requiredConcepts: [],
  optionalConcepts: [],
  commonMisconceptions: ["HashMap guarantees insertion order", "Worst case is always O(1) without trees"],
  maxScore: 10,
};

const strongCandidateAnswer =
  "Java HashMap computes a spread hash from the key's hashCode to choose an array bucket. When multiple keys map to the same bucket, they are stored via separate chaining in a linked list. Starting in Java 8, once a bucket reaches TREEIFY_THRESHOLD (8 nodes) and table capacity is at least 64, the linked list is converted into a Red-Black Tree, improving worst-case lookup from O(n) to O(log n) while maintaining O(1) average complexity.";

async function runSuite() {
  console.log("\n================================================================================");
  console.log("   GEMINI SECURITY, FAILURE SIMULATION, SAFEGUARDS & LATENCY TEST SUITE         ");
  console.log("================================================================================\n");

  const origFetch = globalThis.fetch;
  const origEnvKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    // -------------------------------------------------------------------------
    // Phase 1 & 2: Server-Only Configuration & Validation Endpoint Security
    // -------------------------------------------------------------------------
    {
      const res = await validateGET();
      const data = await res.json();
      assert(
        res.status === 200 && data.isServerConfigured === false && data.valid === false,
        "CFG-01",
        "GET /api/gemini/validate reports isServerConfigured=false when GEMINI_API_KEY is absent",
        data
      );
    }

    {
      process.env.GEMINI_API_KEY = "AIzaSyFake...truncated";
      const res = await validatePOST();
      const data = await res.json();
      delete process.env.GEMINI_API_KEY;
      assert(
        data.valid === false &&
          data.errorType === "invalid_key" &&
          !JSON.stringify(data).includes("AIzaSyFake"),
        "CFG-02",
        "POST /api/gemini/validate rejects truncated server env key without key leakage",
        { status: res.status, data }
      );
    }

    {
      const { localMem, sessionMem } = setupBrowserShim();
      localMem.set("mockmate_gemini_api_key", "AIzaLegacyStoredSecret1234567890123456");
      sessionMem.set("mockmate_gemini_api_key", "AIzaLegacySessionSecret123456789012345");
      questionService.saveApiKey("AIzaNewClientAttempt1234567890123456", true);
      const readBack = questionService.getSavedApiKey();
      assert(
        readBack === "" &&
          localMem.get("mockmate_gemini_api_key") === undefined &&
          sessionMem.get("mockmate_gemini_api_key") === undefined,
        "SEC-01",
        "Client-side localStorage & sessionStorage never store Gemini keys and purge legacy keys",
        { readBack, localSize: localMem.size, sessionSize: sessionMem.size }
      );
    }

    const FAKE_SERVER_KEY = "AIzaSyFAKE_SERVER_KEY_SHOULD_NEVER_LEAK_987654";

    // Case 2 early check: client-supplied apiKey in body is ignored when server env is absent
    {
      delete process.env.GEMINI_API_KEY;
      let upstreamCalls = 0;
      globalThis.fetch = async () => {
        upstreamCalls++;
        return new Response("{}", { status: 200 });
      };
      const res = await evaluatePOST(
        makeEvalReq({
          apiKey: FAKE_SERVER_KEY,
          question: sampleQuestion,
          answerText: strongCandidateAnswer,
          rubric: sampleRubric,
        })
      );
      const data = await res.json();
      assert(
        res.status === 400 && data.success === false && data.errorType === "empty_key" && upstreamCalls === 0,
        "FAIL-02",
        "Route ignores client body apiKey when server GEMINI_API_KEY is unset and issues 0 upstream calls",
        { status: res.status, upstreamCalls, data }
      );
    }

    // Enable synthetic server env key for server route simulation cases
    process.env.GEMINI_API_KEY = FAKE_SERVER_KEY;

    // Case 1: Invalid server API key (400 / 401 from Google upstream) -> clean error, no key leakage
    {
      let keyPassedInUrl = false;
      let keyPassedInHeader = false;
      globalThis.fetch = async (url: any, init: any) => {
        const urlStr = String(url);
        if (urlStr.includes(FAKE_SERVER_KEY)) keyPassedInUrl = true;
        const headers = (init?.headers || {}) as Record<string, string>;
        if (headers["x-goog-api-key"] === FAKE_SERVER_KEY) keyPassedInHeader = true;
        return new Response(
          JSON.stringify({ error: { message: `API key not valid: ${FAKE_SERVER_KEY}` } }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      };

      const res = await evaluatePOST(
        makeEvalReq({
          question: sampleQuestion,
          answerText: strongCandidateAnswer,
          rubric: sampleRubric,
        })
      );
      const data = await res.json();
      assert(
        res.status === 400 &&
          data.success === false &&
          data.errorType === "invalid_key" &&
          !keyPassedInUrl &&
          keyPassedInHeader &&
          !JSON.stringify(data).includes(FAKE_SERVER_KEY),
        "FAIL-01",
        "Invalid server key uses x-goog-api-key header (never URL), returns 400 invalid_key, and never leaks key",
        { status: res.status, keyPassedInUrl, keyPassedInHeader, data }
      );
    }

    // Case 3: API Timeout / AbortError -> 503 network_error + local fallback in submitAnswer
    {
      const { localMem } = setupBrowserShim();
      localMem.clear();
      interviewService.evaluateAnswerWithGeminiCachedServerState = true;
      interviewService.inFlightEvaluations.clear();

      let sawClientSecretInPayload = false;
      globalThis.fetch = async (_url: any, init: any) => {
        if (String(init?.body || "").includes("apiKey")) {
          sawClientSecretInPayload = true;
        }
        const err = new Error("The operation was aborted due to timeout");
        err.name = "AbortError";
        throw err;
      };

      const res = await evaluatePOST(
        makeEvalReq({
          question: sampleQuestion,
          answerText: strongCandidateAnswer,
          rubric: sampleRubric,
        })
      );
      const data = await res.json();

      const session = interviewService.createSession({
        company: "Google",
        jobRole: "SDE",
        interviewType: "technical",
        interactionMode: "text",
        difficulty: "medium",
        questions: [sampleQuestion],
      });
      const ans = await interviewService.submitAnswer(session.id, 0, strongCandidateAnswer, 45);
      const scoreNum = ans.score ?? 0;
      assert(
        !sawClientSecretInPayload &&
          res.status === 503 &&
          data.errorType === "network_error" &&
          ans.aiEvaluation?.evaluatedBy === "simulated" &&
          ans.aiEvaluation?.evaluationMethod === "local-semantic" &&
          scoreNum > 50,
        "FAIL-03",
        "API timeout triggers 503 network_error, sends zero client keys, and falls back to local-semantic engine",
        {
          sawClientSecretInPayload,
          routeStatus: res.status,
          evalBy: ans.aiEvaluation?.evaluatedBy,
          method: ans.aiEvaluation?.evaluationMethod,
          score: scoreNum,
        }
      );
    }

    // Case 4: Rate limit exceeded (429 quota_exceeded) -> stops retries & falls back locally
    {
      const { localMem } = setupBrowserShim();
      localMem.clear();
      interviewService.evaluateAnswerWithGeminiCachedServerState = true;
      interviewService.inFlightEvaluations.clear();

      let fetchCalls = 0;
      globalThis.fetch = async (url: any, init: any) => {
        fetchCalls++;
        const urlStr = String(url);
        if (urlStr.startsWith("https://generativelanguage.googleapis.com")) {
          return new Response(JSON.stringify({ error: { message: "Quota exceeded" } }), { status: 429 });
        }
        const body = JSON.parse(String(init?.body || "{}"));
        return evaluatePOST(makeEvalReq(body));
      };

      const session = interviewService.createSession({
        company: "Google",
        jobRole: "SDE",
        interviewType: "technical",
        interactionMode: "text",
        difficulty: "medium",
        questions: [sampleQuestion],
      });
      const ans = await interviewService.submitAnswer(session.id, 0, strongCandidateAnswer, 45);
      const scoreNum = ans.score ?? 0;
      assert(
        ans.aiEvaluation?.evaluatedBy === "simulated" &&
          ans.aiEvaluation?.evaluationMethod === "local-semantic" &&
          scoreNum >= 70 &&
          fetchCalls <= 2,
        "FAIL-04",
        "429 rate-limit exits model loop immediately without retries and falls back via local-semantic evaluator",
        { fetchCalls, evalBy: ans.aiEvaluation?.evaluatedBy, method: ans.aiEvaluation?.evaluationMethod, score: scoreNum }
      );
    }

    // Case 5: Network interruption (ECONNRESET / TypeError) -> graceful local fallback
    {
      const { localMem } = setupBrowserShim();
      localMem.clear();
      interviewService.evaluateAnswerWithGeminiCachedServerState = true;

      globalThis.fetch = async () => {
        throw new TypeError("fetch failed: ECONNRESET");
      };

      const session = interviewService.createSession({
        company: "Google",
        jobRole: "SDE",
        interviewType: "technical",
        interactionMode: "text",
        difficulty: "medium",
        questions: [sampleQuestion],
      });
      const ans = await interviewService.submitAnswer(session.id, 0, strongCandidateAnswer, 40);
      const scoreNum = ans.score ?? 0;
      assert(
        ans.aiEvaluation?.evaluatedBy === "simulated" &&
          ans.aiEvaluation?.evaluationMethod === "local-semantic" &&
          scoreNum >= 70,
        "FAIL-05",
        "Network interruption falls back deterministically without throwing",
        { score: scoreNum, method: ans.aiEvaluation?.evaluationMethod }
      );
    }

    // Case 6: Malformed non-JSON upstream response -> HTTP 502 (never fabricated default 80)
    {
      globalThis.fetch = async () =>
        new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: "Sure! Here is my thoughts: not valid JSON {{{" }] } }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );

      const res = await evaluatePOST(
        makeEvalReq({
          question: sampleQuestion,
          answerText: strongCandidateAnswer,
          rubric: sampleRubric,
        })
      );
      const data = await res.json();
      assert(
        res.status === 502 && data.success === false && data.errorType === "malformed_response",
        "FAIL-06",
        "Malformed non-JSON Gemini response rejected with 502 malformed_response instead of defaulting to 80",
        data
      );
    }

    // Case 7: Unexpected JSON structure missing required fields -> HTTP 502
    {
      globalThis.fetch = async () =>
        new Response(
          JSON.stringify({
            candidates: [
              { content: { parts: [{ text: JSON.stringify({ unexpected: true, summary: "no score or flags" }) }] } },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );

      const res = await evaluatePOST(
        makeEvalReq({
          question: sampleQuestion,
          answerText: strongCandidateAnswer,
          rubric: sampleRubric,
        })
      );
      const data = await res.json();
      assert(
        res.status === 502 && data.success === false && data.errorType === "malformed_response",
        "FAIL-07",
        "Unexpected JSON payload missing required rubric fields rejected with 502 (never defaults score to 80)",
        data
      );
    }

    // Case 8: Partial JSON missing score field -> HTTP 502 (no fabricated 80)
    {
      globalThis.fetch = async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        isValid: true,
                        isRelevant: true,
                        isTechnicallyCorrect: true,
                        feedback: "Missing overall score field",
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );

      const res = await evaluatePOST(
        makeEvalReq({
          question: sampleQuestion,
          answerText: strongCandidateAnswer,
          rubric: sampleRubric,
        })
      );
      const data = await res.json();
      assert(
        res.status === 502 && data.success === false && data.errorType === "malformed_response",
        "FAIL-08",
        "Structured JSON missing score rejected with 502 instead of fabricating default score",
        data
      );
    }

    // Case 9: Transient upstream 500 on primary model continues loop to fallback model -> 200
    {
      let attemptCount = 0;
      globalThis.fetch = async () => {
        attemptCount++;
        if (attemptCount === 1) {
          return new Response(
            JSON.stringify({ error: { message: "Internal error encountered on primary model." } }),
            { status: 500, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        score: 8.5,
                        maxScore: 10,
                        isValid: true,
                        isRelevant: true,
                        isTechnicallyCorrect: true,
                        confidence: 0.92,
                        matchedConcepts: ["Hashing", "Buckets", "Red-Black Tree"],
                        missingConcepts: [],
                        incorrectStatements: [],
                        feedback: "Succeeded via fallback model cleanly.",
                        improvementSuggestions: [],
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      };

      const res = await evaluatePOST(
        makeEvalReq({
          question: sampleQuestion,
          answerText: strongCandidateAnswer,
          rubric: sampleRubric,
        })
      );
      const data = await res.json();
      assert(
        res.status === 200 &&
          data.success === true &&
          attemptCount === 2 &&
          data.evaluation?.score === 8.5 &&
          data.modelUsed !== "gemini-3.5-flash-lite",
        "FAIL-09",
        "Upstream 500 on primary model falls through cleanly to fallback model without leaking error",
        { status: res.status, attemptCount, modelUsed: data.modelUsed, score: data.evaluation?.score }
      );
    }

    // -------------------------------------------------------------------------
    // Phase 4: Score Boundary & Anti-Inflation Safeguards
    // -------------------------------------------------------------------------
    {
      globalThis.fetch = async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        score: -5,
                        maxScore: 10,
                        isValid: true,
                        isRelevant: true,
                        isTechnicallyCorrect: false,
                        confidence: -1,
                        matchedConcepts: [],
                        missingConcepts: sampleQuestion.expectedConcepts,
                        incorrectStatements: [],
                        feedback: "Clamped negative bounds check",
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );

      const res = await evaluatePOST(
        makeEvalReq({
          question: sampleQuestion,
          answerText: strongCandidateAnswer,
          rubric: sampleRubric,
        })
      );
      const body = await res.json();
      assert(
        res.status === 200 && body.evaluation.score === 0 && body.evaluation.confidence === 0,
        "SAFE-01",
        "Out-of-range negative score (-5) and confidence (-1) are safely clamped to 0",
        body.evaluation
      );
    }

    {
      globalThis.fetch = async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        score: 95,
                        maxScore: 10,
                        isValid: true,
                        isRelevant: true,
                        isTechnicallyCorrect: true,
                        confidence: 5,
                        matchedConcepts: ["Hashing", "Red-Black Tree"],
                        missingConcepts: [],
                        incorrectStatements: [],
                        feedback: "Strong technical response",
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );

      const res = await evaluatePOST(
        makeEvalReq({
          question: sampleQuestion,
          answerText: strongCandidateAnswer,
          rubric: sampleRubric,
        })
      );
      const body = await res.json();
      assert(
        res.status === 200 &&
          body.evaluation.score === 9.5 &&
          body.evaluation.maxScore === 10 &&
          body.evaluation.confidence === 1,
        "SAFE-02",
        "Score 95 with maxScore 10 normalized cleanly to 9.5/10 and confidence 5 clamped to 1",
        body.evaluation
      );
    }

    {
      setupBrowserShim();
      interviewService.evaluateAnswerWithGeminiCachedServerState = true;
      globalThis.fetch = async () =>
        new Response(
          JSON.stringify({
            success: true,
            evaluation: {
              score: 9,
              maxScore: 10,
              isValid: true,
              isRelevant: true,
              isTechnicallyCorrect: true,
              matchedConcepts: [],
              missingConcepts: [],
              incorrectStatements: [],
              feedback: "Hallucinated high score on irrelevant answer",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );

      const offTopicAnswer =
        "In Django, ORM migrations track database schema changes using makemigrations and migrate CLI commands.";
      const evalRes = await interviewService.evaluateAnswerWithGemini(sampleQuestion, offTopicAnswer, "", 25);
      const session = interviewService.createSession({
        company: "Google",
        jobRole: "SDE",
        interviewType: "technical",
        interactionMode: "text",
        difficulty: "medium",
        questions: [sampleQuestion],
      });
      const submitted = await interviewService.submitAnswer(session.id, 0, offTopicAnswer, 25);
      assert(
        evalRes === null && submitted.score === 0 && submitted.aiEvaluation?.isRelevant === false,
        "SAFE-03",
        "Irrelevant answer short-circuits before Gemini and receives strict 0 score",
        { evalResNull: evalRes === null, score: submitted.score, isRelevant: submitted.aiEvaluation?.isRelevant }
      );
    }

    {
      setupBrowserShim();
      interviewService.evaluateAnswerWithGeminiCachedServerState = true;
      globalThis.fetch = async () =>
        new Response(
          JSON.stringify({
            success: true,
            evaluation: {
              score: 9,
              maxScore: 10,
              isValid: true,
              isRelevant: true,
              isTechnicallyCorrect: true,
              matchedConcepts: ["HashMap buckets"],
              missingConcepts: [],
              incorrectStatements: [],
              feedback: "Over-generous AI score",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );

      const wrongHashMapAnswer =
        "Java HashMap is synchronized and completely thread-safe out of the box when storing keys in buckets and resolving hashCode collisions.";
      const res = await interviewService.evaluateAnswerWithGemini(sampleQuestion, wrongHashMapAnswer, "", 40);
      assert(
        res !== null && res.score <= 45 && res.evaluationMethod === "gemini" && res.isTechnicallyCorrect === false,
        "SAFE-04",
        "Contradictory technical answer capped <= 45% even when mocked Gemini returns 9/10",
        { score: res?.score, isTechnicallyCorrect: res?.isTechnicallyCorrect, incorrect: res?.incorrectStatements }
      );
    }

    {
      globalThis.fetch = async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        score: 8,
                        maxScore: 10,
                        isValid: true,
                        isRelevant: false,
                        isTechnicallyCorrect: false,
                        matchedConcepts: [],
                        missingConcepts: sampleQuestion.expectedConcepts,
                        incorrectStatements: ["Irrelevant answer"],
                        feedback: "Did not address HashMap.",
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );

      const res = await evaluatePOST(
        makeEvalReq({
          question: sampleQuestion,
          answerText: "Off-topic test",
          rubric: sampleRubric,
        })
      );
      const body = await res.json();
      assert(
        res.status === 200 && body.evaluation.score === 0 && body.evaluation.isRelevant === false,
        "SAFE-05",
        "Server-side route enforces score=0 whenever Gemini returns isRelevant=false",
        body.evaluation
      );
    }

    // -------------------------------------------------------------------------
    // Phase 6: Efficiency, Short-Circuit, Deduplication & Latency Measurements
    // -------------------------------------------------------------------------
    {
      const { localMem } = setupBrowserShim();
      localMem.clear();
      interviewService.evaluateAnswerWithGeminiCachedServerState = true;
      interviewService.inFlightEvaluations.clear();

      let apiCalls = 0;
      let leakedKeyInRequest = false;
      globalThis.fetch = async (_url: any, init: any) => {
        apiCalls++;
        if (String(init?.body || "").includes("apiKey")) {
          leakedKeyInRequest = true;
        }
        await new Promise((r) => setTimeout(r, 25));
        return new Response(
          JSON.stringify({
            success: true,
            evaluation: {
              score: 8.5,
              maxScore: 10,
              isValid: true,
              isRelevant: true,
              isTechnicallyCorrect: true,
              matchedConcepts: ["hashCode", "Red-Black Tree", "O(log n)"],
              missingConcepts: [],
              incorrectStatements: [],
              feedback: "Accurate and well structured.",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      };

      const s1 = interviewService.createSession({
        company: "Google",
        jobRole: "SDE",
        interviewType: "technical",
        interactionMode: "text",
        difficulty: "medium",
        questions: [sampleQuestion],
      });
      await interviewService.submitAnswer(s1.id, 0, "", 5);
      await interviewService.submitAnswer(s1.id, 0, "asdfghjkl qwertyuiop zxcvbnm", 5);
      const callsAfterInvalid = apiCalls;

      const s2 = interviewService.createSession({
        company: "Google",
        jobRole: "SDE",
        interviewType: "technical",
        interactionMode: "text",
        difficulty: "medium",
        questions: [sampleQuestion],
      });
      const [dup1, dup2] = await Promise.all([
        interviewService.submitAnswer(s2.id, 0, strongCandidateAnswer, 40),
        interviewService.submitAnswer(s2.id, 0, strongCandidateAnswer, 40),
      ]);
      const callsAfterConcurrent = apiCalls;

      const dup3 = await interviewService.submitAnswer(s2.id, 0, strongCandidateAnswer, 40);
      const callsAfterSequential = apiCalls;

      interviewService.evaluateAnswerWithGeminiCachedServerState = false;
      const s3 = interviewService.createSession({
        company: "Google",
        jobRole: "SDE",
        interviewType: "technical",
        interactionMode: "text",
        difficulty: "medium",
        questions: [sampleQuestion],
      });
      const t0 = performance.now();
      const localAns = await interviewService.submitAnswer(s3.id, 0, strongCandidateAnswer, 40);
      const fallbackLatencyMs = Number((performance.now() - t0).toFixed(2));
      const callsWithoutKey = apiCalls - callsAfterSequential;

      console.log(
        `  [METRICS] Pre-check API calls: ${callsAfterInvalid}, Valid calls (concurrent+dup): ${callsAfterConcurrent}, Sequential dup extra calls: ${callsAfterSequential - callsAfterConcurrent}, No-key API calls: ${callsWithoutKey}, Local fallback latency: ${fallbackLatencyMs}ms`
      );

      assert(
        !leakedKeyInRequest &&
          callsAfterInvalid === 0 &&
          callsAfterConcurrent === 1 &&
          callsAfterSequential === 1 &&
          callsWithoutKey === 0 &&
          dup1.score === dup2.score &&
          dup2.score === dup3.score &&
          localAns.aiEvaluation?.evaluationMethod === "local-semantic" &&
          fallbackLatencyMs < 500,
        "PERF-01",
        "Zero browser apiKey fields, short-circuit pre-check, in-flight & sequential deduplication, and low latency verified",
        {
          leakedKeyInRequest,
          callsAfterInvalid,
          callsAfterConcurrent,
          callsAfterSequential,
          callsWithoutKey,
          fallbackLatencyMs,
        }
      );
    }
  } finally {
    globalThis.fetch = origFetch;
    if (origEnvKey !== undefined) {
      process.env.GEMINI_API_KEY = origEnvKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
    delete (globalThis as any).window;
    delete (globalThis as any).localStorage;
    delete (globalThis as any).sessionStorage;
  }

  console.log("\n================================================================================");
  console.log(`   SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("================================================================================\n");
  process.exit(failed > 0 ? 1 : 0);
}

runSuite().catch((err) => {
  console.error("Fatal suite error:", err);
  process.exit(1);
});
