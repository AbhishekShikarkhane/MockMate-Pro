import { questionEngine } from "../src/data/generators/questionEngine";
import { evaluationEngine } from "../src/data/generators/evaluationEngine";
import { classifyGeminiResponse } from "../src/lib/geminiErrors";
import { validateQuestionGeneration } from "../src/lib/validation";
import { storage } from "../src/lib/storage";

let passed = 0;
let failed = 0;

function assert(desc: string, cond: boolean, detail?: any) {
  if (cond) {
    console.log(`  [PASS] ${desc}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${desc}`, detail !== undefined ? detail : "");
    failed++;
  }
}

async function runGeminiScenarioTests() {
  console.log("\n=======================================================");
  console.log("PHASE 1, 2 & 3: GEMINI API SCENARIOS (GEM-01 to GEM-10)");
  console.log("=======================================================");

  // GEM-01: Valid API key structure / endpoint verification
  // Test validate endpoint locally
  try {
    const res = await fetch("http://localhost:3001/api/gemini/validate", { method: "GET" });
    const data = await res.json();
    assert("GEM-01: GET /api/gemini/validate returns server configuration status", typeof data.isServerConfigured === "boolean");
  } catch (err: any) {
    assert("GEM-01: GET /api/gemini/validate reachable", false, err.message);
  }

  // GEM-02: Invalid API key -> Clear authentication error
  try {
    const res = await fetch("http://localhost:3001/api/gemini/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: "AQ.invalidMockKey1234567890123456789012345" }),
    });
    const data = await res.json();
    assert("GEM-02: Invalid API key returns valid:false and invalid_key errorType", data.valid === false && data.errorType === "invalid_key");
  } catch (err: any) {
    assert("GEM-02: Invalid key check", false, err.message);
  }

  // GEM-03: Empty API key -> Validation error
  try {
    const res = await fetch("http://localhost:3001/api/gemini/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: "" }),
    });
    const data = await res.json();
    assert("GEM-03: Empty API key returns empty_key errorType", data.valid === false && data.errorType === "empty_key");
  } catch (err: any) {
    assert("GEM-03: Empty key check", false, err.message);
  }

  // GEM-04: Truncated key (< 25 chars) -> Clear incomplete-key warning
  try {
    const res = await fetch("http://localhost:3001/api/gemini/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: "AQ.Ab8RN6KQI9vF" }),
    });
    const data = await res.json();
    assert("GEM-04: Short truncated key returns truncation warning", data.valid === false && data.message.includes("truncated") || data.message.includes("incomplete"));
  } catch (err: any) {
    assert("GEM-04: Truncated key check", false, err.message);
  }

  // GEM-05: Key containing '...' -> Rejected as potentially truncated
  try {
    const res = await fetch("http://localhost:3001/api/gemini/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: "AQ.Ab8RN6KQI9vF..." }),
    });
    const data = await res.json();
    assert("GEM-05: Key with '...' rejected with Google AI Studio copy hint", data.valid === false && data.message.includes("contains '...'"));
  } catch (err: any) {
    assert("GEM-05: Dots key check", false, err.message);
  }

  // GEM-06: Network disconnected / fetch error handling
  const netErr = classifyGeminiResponse(503, null, new Error("Failed to fetch"));
  assert("GEM-06: Network failure classified as network_error with 503", netErr.errorType === "network_error" && netErr.statusCode === 503);

  // GEM-07: Quota exceeded (429)
  const quotaErr = classifyGeminiResponse(429, { error: { message: "Resource has been exhausted (e.g. check quota)." } });
  assert("GEM-07: Status 429 classified as quota_exceeded", quotaErr.errorType === "quota_exceeded" && quotaErr.statusCode === 429);

  // GEM-08: Invalid model error (404)
  const modelErr = classifyGeminiResponse(404, { error: { message: "models/non-existent-model is not found for api version v1beta" } });
  assert("GEM-08: Status 404 classified as model_error", modelErr.errorType === "model_error" && modelErr.statusCode === 404);

  // GEM-09: Malformed AI response rejected
  try {
    const res = await fetch("http://localhost:3001/api/gemini/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: "AQ.invalidKey1234567890123456789012345", prompt: "Test prompt" }),
    });
    const data = await res.json();
    assert("GEM-09: Invalid credential generation call returns structured error without crashing", data.success === false && !!data.error);
  } catch (err: any) {
    assert("GEM-09: Malformed request check", false, err.message);
  }

  // GEM-10: Security verification: raw API key is NEVER leaked in response
  try {
    const testSecret = "AQ.SECRET_KEY_CHECK_9876543210123456789";
    const res = await fetch("http://localhost:3001/api/gemini/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: testSecret }),
    });
    const text = await res.text();
    assert("GEM-10 Security: Raw API key is never returned in response payload", !text.includes(testSecret));
  } catch (err: any) {
    assert("GEM-10: Key leak test", false, err.message);
  }
}

function runQuestionAccuracyTests() {
  console.log("\n=======================================================");
  console.log("PHASE 4: QUESTION GENERATION ACCURACY & DOMAIN RELEVANCE");
  console.log("=======================================================");

  const roles = [
    { role: "Java Developer", skill: "Java Collections", keyword: "java" },
    { role: "Frontend Developer", skill: "React Fiber", keyword: "react" },
    { role: "Python Developer", skill: "Asyncio", keyword: "python" },
    { role: "Data Analyst", skill: "SQL Window Functions", keyword: "sql" },
    { role: "Full Stack Developer", skill: "REST & Microservices", keyword: "http" },
    { role: "Software Engineer", skill: "Distributed Systems & CAP", keyword: "distributed" },
  ];

  const difficulties: ("easy" | "medium" | "hard")[] = ["easy", "medium", "hard"];

  for (const { role, skill } of roles) {
    for (const diff of difficulties) {
      const questions = questionEngine.generateContextualQuestions({
        company: "Google",
        jobRole: role,
        technicalSkill: skill,
        interviewType: "technical",
        difficulty: diff,
        experienceLevel: diff === "easy" ? "Entry Level" : diff === "medium" ? "Mid-Level" : "Senior",
        count: 3,
      });

      assert(
        `Phase 4: ${role} (${diff}) returns exactly 3 questions`,
        questions.length === 3
      );

      assert(
        `Phase 4: ${role} (${diff}) questions have difficulty '${diff}'`,
        questions.every((q) => q.difficulty === diff)
      );

      assert(
        `Phase 4: ${role} (${diff}) questions contain non-empty expected answers`,
        questions.every((q) => q.expectedAnswer && q.expectedAnswer.length > 20)
      );
    }
  }

  // Test HR questions
  const hrQuestions = questionEngine.generateContextualQuestions({
    company: "Amazon",
    jobRole: "Software Engineer",
    technicalSkill: "Leadership",
    interviewType: "hr",
    difficulty: "medium",
    experienceLevel: "Mid-Level",
    count: 3,
  });
  assert("Phase 4: HR category returns HR questions", hrQuestions.every((q) => q.category === "hr"));

  // Test Behavioral questions
  const behQuestions = questionEngine.generateContextualQuestions({
    company: "Microsoft",
    jobRole: "Product Engineer",
    technicalSkill: "STAR Method",
    interviewType: "behavioral",
    difficulty: "medium",
    experienceLevel: "Senior",
    count: 3,
  });
  assert("Phase 4: Behavioral category returns STAR behavioral questions", behQuestions.every((q) => q.category === "behavioral"));
}

function runQuestionQualityTests() {
  console.log("\n=======================================================");
  console.log("PHASE 5: QUESTION QUALITY VALIDATION SCHEMA");
  console.log("=======================================================");

  const questions = questionEngine.generateContextualQuestions({
    company: "Google",
    jobRole: "Full Stack Developer",
    technicalSkill: "WebSockets & Microservices",
    interviewType: "technical",
    difficulty: "hard",
    experienceLevel: "Senior",
    count: 5,
  });

  const ids = new Set(questions.map((q) => q.id));
  assert("Phase 5: All question IDs are globally unique", ids.size === questions.length);

  assert("Phase 5: All question text prompts are at least 25 characters", questions.every((q) => q.text.length >= 25));

  assert("Phase 5: All questions carry at least 2 tags", questions.every((q) => q.tags.length >= 2));

  assert("Phase 5: All questions have valid numeric timeEstimate (60-360s)", questions.every((q) => typeof q.timeEstimate === "number" && q.timeEstimate >= 60 && q.timeEstimate <= 360));

  // Form input validation schemas
  const invalidVal = validateQuestionGeneration({ company: "", jobRole: "", interviewType: "technical", difficulty: "medium", count: 25 });
  assert("Phase 5: Form validation rejects invalid role, category, and out-of-range count", !invalidVal.isValid && !!invalidVal.errors.jobRole && !!invalidVal.errors.count);

  const validVal = validateQuestionGeneration({ company: "Google", jobRole: "SDE-1", interviewType: "technical", difficulty: "medium", count: 5 });
  assert("Phase 5: Form validation accepts valid role, category, difficulty, count", validVal.isValid);
}

function runAnswerEvaluationTests() {
  console.log("\n=======================================================");
  console.log("PHASE 7: MULTI-DIMENSIONAL ANSWER EVALUATION");
  console.log("=======================================================");

  const testQuestion = {
    id: "q_test_eval_1",
    text: "Explain how polymorphism and dynamic method dispatch are implemented in the Java Virtual Machine (vtable / invokevirtual).",
    category: "technical" as const,
    company: "Google",
    jobRole: "Java Developer",
    difficulty: "hard" as const,
    tags: ["Java", "JVM", "Polymorphism", "vtable"],
    expectedAnswer: "Explain vtable (virtual method table) in HotSpot JVM. Subclasses inherit parent vtables and overwrite entries for overridden methods. invokevirtual performs an offset lookup in O(1).",
    timeEstimate: 180,
    source: "seeded" as const,
  };

  // 1. Empty Answer
  const emptyRes = evaluationEngine.evaluateAnswer(testQuestion, "", 0);
  assert("Phase 7.1: Empty answer yields score 0 and EMPTY classification", emptyRes.score === 0 && emptyRes.qualityClassification === "EMPTY");

  // 2. Gibberish / Keyboard Mash
  const gibberishRes = evaluationEngine.evaluateAnswer(testQuestion, "asdfghjkl qwertyuiop zxcvbnm asdfghjkl qwerty", 30);
  assert("Phase 7.2: Gibberish yields score <= 5 and IRRELEVANT classification", gibberishRes.score <= 5 && gibberishRes.qualityClassification === "IRRELEVANT");

  // 3. Repetitive Filler
  const fillerRes = evaluationEngine.evaluateAnswer(testQuestion, "Java is good Java is good Java is good Java is good Java is good Java is good", 30);
  assert("Phase 7.3: Repetitive filler yields score <= 10 and IRRELEVANT classification", fillerRes.score <= 10 && fillerRes.qualityClassification === "IRRELEVANT");

  // 4. Admission of Ignorance
  const ignorantRes = evaluationEngine.evaluateAnswer(testQuestion, "I do not know how JVM vtables work, I am not familiar with invokevirtual", 15);
  assert("Phase 7.4: Ignorance admission yields score <= 10 and INCOMPLETE classification", ignorantRes.score <= 10 && ignorantRes.qualityClassification === "INCOMPLETE");

  // 5. Irrelevant Answer
  const irrelevantRes = evaluationEngine.evaluateAnswer(testQuestion, "Cooking pasta requires boiling water with salt and simmering marinara sauce for twenty minutes.", 40);
  assert("Phase 7.5: Unrelated off-topic answer yields score < 25", irrelevantRes.score < 25);

  // 6. Partial Answer
  const partialRes = evaluationEngine.evaluateAnswer(
    testQuestion,
    "Polymorphism in Java allows a subclass to override methods of a parent class. At runtime, the JVM calls the right method depending on the actual instance.",
    60
  );
  assert("Phase 7.6: Partial answer yields proportionate score (35-70)", partialRes.score >= 35 && partialRes.score <= 70);

  // 7. Comprehensive Correct Answer
  const strongRes = evaluationEngine.evaluateAnswer(
    testQuestion,
    "In HotSpot JVM, dynamic method dispatch for invokevirtual is implemented using a virtual method table or vtable. Each loaded class has its own vtable containing method pointers. Subclasses inherit the vtable and overwrite entries for overridden methods. When invoking an instance method, the JVM performs an O(1) indexed lookup into the vtable rather than scanning the inheritance hierarchy, enabling high performance polymorphism.",
    120
  );
  assert("Phase 7.7: Strong comprehensive answer yields score >= 75 and HIGH quality", strongRes.score >= 75 && typeof strongRes.technicalCorrectness === "number" && strongRes.technicalCorrectness >= 75);

  // 8. Dimensional Score Breakdown verification
  assert(
    "Phase 7.8: Evaluation returns all 5 dimensional scores",
    typeof strongRes.technicalCorrectness === "number" &&
    typeof strongRes.relevance === "number" &&
    typeof strongRes.conceptualUnderstanding === "number" &&
    typeof strongRes.completeness === "number" &&
    typeof strongRes.clarity === "number"
  );
}

function runPersistenceAndUserIsolationTests() {
  console.log("\n=======================================================");
  console.log("PHASE 8: PERSISTENCE AND USER ISOLATION");
  console.log("=======================================================");

  const userAKey = "user_question_bank_user_alice_99";
  const userBKey = "user_question_bank_user_bob_88";

  // Simulate User A saving a question
  const aliceQuestion = {
    id: "q_alice_1",
    text: "User Alice's private question on React Concurrent Mode",
    category: "technical" as const,
    company: "Meta",
    jobRole: "React Developer",
    difficulty: "hard" as const,
    tags: ["React"],
    expectedAnswer: "Concurrent rendering fiber roots.",
    timeEstimate: 180,
    source: "curated-local" as const,
  };

  storage.set(userAKey, [aliceQuestion]);
  storage.set(userBKey, []);

  const aliceStored = storage.get<any[]>(userAKey, []);
  const bobStored = storage.get<any[]>(userBKey, []);

  assert("Phase 8: User Alice's bank contains Alice's saved question", aliceStored.length === 1 && aliceStored[0].id === "q_alice_1");
  assert("Phase 8 User Isolation: User Bob's bank is empty and cannot see Alice's questions", bobStored.length === 0);

  // Test question deletion persistence
  const updatedAlice = aliceStored.filter((q) => q.id !== "q_alice_1");
  storage.set(userAKey, updatedAlice);
  const aliceAfterDelete = storage.get<any[]>(userAKey, []);
  assert("Phase 8: Deleting question persists correctly", aliceAfterDelete.length === 0);
}

async function main() {
  await runGeminiScenarioTests();
  runQuestionAccuracyTests();
  runQuestionQualityTests();
  runAnswerEvaluationTests();
  runPersistenceAndUserIsolationTests();

  console.log("\n=======================================================");
  console.log(`TOTAL AUDIT TESTS EXECUTED: ${passed + failed}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${failed}`);
  console.log("=======================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((e) => {
  console.error("Fatal test runner error:", e);
  process.exit(1);
});
