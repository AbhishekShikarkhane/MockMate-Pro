/**
 * Live Gemini API End-to-End Verification (Real Server Endpoint Calls -> Live Google Gemini API)
 * Executes ONLY against http://localhost:3001/api/gemini/* (no mocked upstream responses).
 * Never prints or inspects process.env.GEMINI_API_KEY directly.
 */

import { interviewService } from "../src/lib/services/interviewService";
import { aiService } from "../src/lib/services/aiService";
import { InterviewQuestion } from "../src/types";

const BASE_URL = "http://localhost:3001";

let passed = 0;
let failed = 0;

function assert(cond: boolean, id: string, desc: string, info?: any) {
  if (cond) {
    passed++;
    console.log(`\x1b[32m[LIVE PASS]\x1b[0m ${id}: ${desc}`);
  } else {
    failed++;
    console.error(`\x1b[31m[LIVE FAIL]\x1b[0m ${id}: ${desc}`, info ?? "");
  }
}

const hashMapQuestion: InterviewQuestion = {
  id: "q_live_java_01",
  text: "Explain the internal working of Java HashMap in Java 8+. How are hash collisions resolved, and why did Java switch from linked lists to Red-Black Trees after TREEIFY_THRESHOLD (8)?",
  category: "technical",
  difficulty: "medium",
  company: "Google",
  jobRole: "Software Engineer",
  tags: ["Java", "HashMap", "Data Structures"],
  expectedConcepts: [
    "Hash code mapping to array of Node buckets",
    "Separate chaining with linked lists",
    "Java 8 Red-Black Tree conversion (TREEIFY_THRESHOLD 8)",
    "Time complexity O(1) average vs O(log N) worst-case",
    "Load factor and rehashing",
  ],
  expectedAnswer:
    "In Java 8+, HashMap uses an array of Node buckets. Hash code is computed with key.hashCode() XORed with its high bits. Collisions chain in singly linked lists and convert to balanced Red-Black Trees when TREEIFY_THRESHOLD (8) and capacity >= 64 are reached, improving worst-case lookup from O(n) to O(log n) while maintaining load-factor resizing.",
};

const sampleRubric = {
  expectedAnswer: hashMapQuestion.expectedAnswer,
  criticalConcepts: hashMapQuestion.expectedConcepts,
  requiredConcepts: [],
  optionalConcepts: [],
  commonMisconceptions: ["HashMap is synchronized", "Lookup is guaranteed O(1) worst-case"],
  maxScore: 10,
};

async function runLiveApiTests() {
  console.log("\n================================================================================");
  console.log("   LIVE GEMINI API END-TO-END VERIFICATION (REAL GOOGLE GEMINI REQUESTS)        ");
  console.log("================================================================================\n");

  // Setup minimal relative-URL fetch bridge pointing /api/* -> http://localhost:3001/api/*
  const origFetch = globalThis.fetch;
  const localMem = new Map<string, string>();
  (globalThis as any).window = {
    localStorage: {
      getItem: (k: string) => (localMem.has(k) ? localMem.get(k)! : null),
      setItem: (k: string, v: string) => { localMem.set(k, String(v)); },
      removeItem: (k: string) => { localMem.delete(k); },
      clear: () => { localMem.clear(); },
      key: (i: number) => Array.from(localMem.keys())[i] ?? null,
      get length() { return localMem.size; },
    },
  };
  (globalThis as any).localStorage = (globalThis as any).window.localStorage;

  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const u = typeof input === "string" ? input : input.toString();
    const fullUrl = u.startsWith("/") ? `${BASE_URL}${u}` : u;
    return origFetch(fullUrl, init);
  }) as any;

  try {
    // 1. Validate Server Env Availability
    const status = await aiService.ensureInitialized(true);
    assert(
      status.isServerConfigured && status.available && status.mode === "gemini",
      "LIVE-ENV-01",
      "Centralized aiService automatically detects active server GEMINI_API_KEY via GET /api/gemini/validate",
      status
    );
    if (!status.available) {
      console.error("Server GEMINI_API_KEY unavailable; aborting live evaluation checks.");
      process.exit(1);
    }

    const scenarios: {
      id: string;
      label: string;
      answer: string;
      verify: (res: any) => boolean;
    }[] = [
      {
        id: "LIVE-EVAL-01",
        label: "Fully correct technical answer",
        answer:
          "In Java 8+, HashMap stores entries inside an array of Node buckets determined by XOR-spreading key.hashCode(). Collisions at the same bucket initially form a linked list via separate chaining. When a bucket exceeds TREEIFY_THRESHOLD (8) and table capacity is at least 64, Java converts the linked list into a Red-Black Tree to guard against hash-collision degradation, improving worst-case lookup from O(n) to O(log n) while maintaining O(1) average lookup and resizing via load factor 0.75.",
        verify: (res) => res.score >= 70 && res.isRelevant === true && res.isTechnicallyCorrect === true && res.evaluationMethod === "gemini",
      },
      {
        id: "LIVE-EVAL-02",
        label: "Partially correct answer",
        answer:
          "Java HashMap computes a bucket index from the key's hashCode and handles collisions using a linked list in each bucket.",
        verify: (res) => res.score >= 25 && res.score < 85 && res.isRelevant === true && res.evaluationMethod === "gemini",
      },
      {
        id: "LIVE-EVAL-03",
        label: "Completely unrelated answer",
        answer:
          "To bake chocolate chip cookies, preheat the oven to 350 degrees and cream butter with brown sugar before folding in flour and chocolate chips.",
        verify: (res) => res.score === 0 && res.isRelevant === false && res.evaluationMethod === "local-semantic",
      },
      {
        id: "LIVE-EVAL-04",
        label: "Gibberish answer",
        answer: "asdfghjkl qwertyuiop zxcvbnm 123456 !!! ???",
        verify: (res) => res.score === 0 && res.isValid === false && res.evaluationMethod === "local-validation",
      },
      {
        id: "LIVE-EVAL-05",
        label: "Fundamentally incorrect technical answer",
        answer:
          "Java HashMap is synchronized and completely thread-safe out of the box, and guarantees strict O(1) worst-case lookup even when all keys collide into the same bucket without trees.",
        verify: (res) => res.score <= 45 && res.isTechnicallyCorrect === false,
      },
      {
        id: "LIVE-EVAL-06",
        label: "Alternative wording of correct answer",
        answer:
          "Each entry maps its key hash code into an internal table slot. Identical slot hashes chain together as singly-linked nodes. After 8 colliding elements in one slot (and capacity 64+), JDK 8 reorganizes that chain into a self-balancing binary tree (Red-Black) so pathological collisions take logarithmic rather than linear lookup time.",
        verify: (res) => res.score >= 65 && res.isRelevant === true && res.evaluationMethod === "gemini",
      },
    ];

    const session = interviewService.createSession({
      company: "Google",
      jobRole: "Software Engineer",
      interviewType: "technical",
      interactionMode: "text",
      difficulty: "medium",
      questions: [hashMapQuestion],
    });

    for (const sc of scenarios) {
      const t0 = performance.now();
      const submitted = await interviewService.submitAnswer(session.id, 0, sc.answer, 45);
      const latencyMs = Math.round(performance.now() - t0);
      const ev = submitted.aiEvaluation!;
      console.log(
        `  [RECORD] ${sc.id} (${sc.label}) => method=${ev.evaluationMethod} score=${ev.score}% (${ev.scoreOutOf10}/10) relevant=${ev.isRelevant} correct=${ev.isTechnicallyCorrect} matched=${ev.keyPointsCovered?.length ?? 0} missing=${ev.missingConcepts?.length ?? 0} latency=${latencyMs}ms`
      );
      assert(sc.verify(ev), sc.id, `${sc.label} evaluated accurately`, {
        score: ev.score,
        method: ev.evaluationMethod,
        isRelevant: ev.isRelevant,
        isTechnicallyCorrect: ev.isTechnicallyCorrect,
        incorrect: ev.incorrectStatements,
      });
    }

    // Direct /api/gemini/evaluate check for unrelated answer -> confirm server route & Gemini prompt ALSO enforce 0 & isRelevant=false
    const tDirect0 = performance.now();
    const directRes = await origFetch(`${BASE_URL}/api/gemini/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: hashMapQuestion,
        answerText: "I prefer PostgreSQL relational joins over MongoDB document schemas for ACID transactions.",
        rubric: sampleRubric,
      }),
    });
    const directLatency = Math.round(performance.now() - tDirect0);
    const directBody = await directRes.json();
    console.log(
      `  [DIRECT LIVE ROUTE] HTTP=${directRes.status} model=${directBody.modelUsed} latency=${directLatency}ms score=${directBody.evaluation?.score} isRelevant=${directBody.evaluation?.isRelevant}`
    );
    assert(
      directRes.status === 200 &&
        directBody.success === true &&
        directBody.evaluation?.isRelevant === false &&
        directBody.evaluation?.score === 0,
      "LIVE-ROUTE-GATE",
      "Direct live /api/gemini/evaluate enforces score=0 & isRelevant=false on unrelated database answer",
      { status: directRes.status, modelUsed: directBody.modelUsed, evaluation: directBody.evaluation }
    );
  } finally {
    globalThis.fetch = origFetch;
    aiService.resetState();
    delete (globalThis as any).window;
    delete (globalThis as any).localStorage;
  }

  console.log("\n================================================================================");
  console.log(`   LIVE API SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("================================================================================\n");
  process.exit(failed > 0 ? 1 : 0);
}

runLiveApiTests().catch((err) => {
  console.error("Fatal live API test error:", err);
  process.exit(1);
});
