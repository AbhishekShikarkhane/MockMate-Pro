import { evaluationEngine } from "../src/data/generators/evaluationEngine";
import { getOrBuildQuestionRubric, clearRubricCache } from "../src/data/generators/questionRubricEngine";
import { interviewService } from "../src/lib/services/interviewService";
import { questionService } from "../src/lib/services/questionService";
import { storage } from "../src/lib/storage";
import { InterviewQuestion, User } from "../src/types";

let passed = 0;
let failed = 0;

function assert(id: string, desc: string, cond: boolean, details?: any) {
  if (cond) {
    console.log(`\x1b[32m[PASS]\x1b[0m ${id}: ${desc}`);
    passed++;
  } else {
    console.error(`\x1b[31m[FAIL]\x1b[0m ${id}: ${desc}`, details !== undefined ? details : "");
    failed++;
  }
}

async function runSupplementaryEvaluationTests() {
  console.log("\n================================================================================");
  console.log("   MOCKMATE PROTOTYPE — ANSWER EVALUATION SUPPLEMENTARY & PHASE 8 SUITE         ");
  console.log("================================================================================\n");

  const polyQuestion: InterviewQuestion = {
    id: "q_poly_01",
    text: "What is polymorphism in Java?",
    category: "technical",
    difficulty: "easy",
    tags: ["Java", "OOP", "Polymorphism"],
    expectedAnswer:
      "Polymorphism allows one interface or superclass reference to take multiple forms so method behavior depends on the actual runtime object type via method overriding (dynamic dispatch) and compile-time method overloading.",
  };

  const binarySearchQ: InterviewQuestion = {
    id: "q_bs_01",
    text: "What is the time complexity of binary search?",
    category: "coding",
    difficulty: "easy",
    tags: ["Algorithms", "Binary Search"],
    expectedAnswer: "Binary search runs in O(log n) worst-case and average-case time complexity by halving the sorted search space.",
  };

  const hashMapQ: InterviewQuestion = {
    id: "q_hm_supp_01",
    text: "Explain how Java HashMap works internally and how collisions are resolved.",
    category: "technical",
    difficulty: "medium",
    tags: ["Java", "HashMap"],
    expectedConcepts: ["Hashing and buckets", "Separate chaining", "Red-Black Tree Java 8", "O(1) average vs O(log N) worst case"],
    expectedAnswer: "HashMap stores entries in an array of buckets using hashCode, resolving collisions with linked lists converting to Red-Black Trees after threshold 8.",
  };

  // ===========================================================================
  // PHASE 8 TABLE: "What is polymorphism in Java?"
  // ===========================================================================
  const r1 = evaluationEngine.evaluateAnswer(polyQuestion, "One interface, multiple implementations");
  assert(
    "SUP-EVAL-01",
    `Polymorphism 'One interface, multiple implementations' receives partial/good credit (${r1.score}%, ${r1.scoreOutOf10}/10)`,
    r1.isRelevant === true && r1.score >= 35 && r1.score <= 85,
    { score: r1.score, outOf10: r1.scoreOutOf10, rel: r1.relevance }
  );

  const r2 = evaluationEngine.evaluateAnswer(polyQuestion, "Ability to take multiple forms");
  assert(
    "SUP-EVAL-02",
    `Polymorphism 'Ability to take multiple forms' receives partial credit (${r2.score}%, ${r2.scoreOutOf10}/10)`,
    r2.isRelevant === true && r2.score >= 30 && r2.score <= 65,
    { score: r2.score, outOf10: r2.scoreOutOf10 }
  );

  const r3 = evaluationEngine.evaluateAnswer(polyQuestion, "Method behavior depends on object type");
  assert(
    "SUP-EVAL-03",
    `Polymorphism 'Method behavior depends on object type' receives strong credit (${r3.score}%, ${r3.scoreOutOf10}/10)`,
    r3.isRelevant === true && r3.score >= 65,
    { score: r3.score, outOf10: r3.scoreOutOf10 }
  );

  const r4 = evaluationEngine.evaluateAnswer(polyQuestion, "Java is an object-oriented language");
  assert(
    "SUP-EVAL-04",
    `Context-only trap 'Java is an object-oriented language' receives strictly 0 (${r4.score}%, isRelevant=${r4.isRelevant})`,
    r4.score === 0 && r4.scoreOutOf10 === 0 && r4.isRelevant === false,
    { score: r4.score, outOf10: r4.scoreOutOf10, why: r4.whyIncorrect }
  );

  const r5 = evaluationEngine.evaluateAnswer(polyQuestion, "MySQL is used for databases");
  assert(
    "SUP-EVAL-05",
    `Off-topic 'MySQL is used for databases' receives strictly 0 (${r5.score}%, isRelevant=${r5.isRelevant})`,
    r5.score === 0 && r5.scoreOutOf10 === 0 && r5.isRelevant === false,
    { score: r5.score }
  );

  const r6 = evaluationEngine.evaluateAnswer(polyQuestion, "I like programming");
  assert(
    "SUP-EVAL-06",
    `Non-explanatory 'I like programming' receives strictly 0 (${r6.score}%, isRelevant=${r6.isRelevant})`,
    r6.score === 0 && r6.scoreOutOf10 === 0 && r6.isRelevant === false,
    { score: r6.score }
  );

  const r7 = evaluationEngine.evaluateAnswer(polyQuestion, "asdfghjkl");
  assert(
    "SUP-EVAL-07",
    `Gibberish 'asdfghjkl' receives strictly 0 (${r7.score}%, isValid=${r7.isValid})`,
    r7.score === 0 && r7.scoreOutOf10 === 0 && r7.isValid === false,
    { score: r7.score }
  );

  const r8 = evaluationEngine.evaluateAnswer(polyQuestion, "Polymorphism is a database");
  assert(
    "SUP-EVAL-08",
    `Category falsification 'Polymorphism is a database' receives strictly 0 (${r8.score}%, isTechnicallyCorrect=${r8.isTechnicallyCorrect})`,
    r8.score === 0 && r8.scoreOutOf10 === 0 && r8.isTechnicallyCorrect === false,
    { score: r8.score, incorrect: r8.incorrectStatements }
  );

  const completePoly = `Polymorphism in Java means one interface with multiple implementations, allowing objects of different subclasses to respond differently to the same method call.
First, runtime polymorphism works via method overriding and dynamic method dispatch (vtable): when a parent reference points to a child instance, the overridden method invoked depends on the runtime object type.
Second, compile-time polymorphism works via method overloading with distinct parameter signatures.
For example:
\`\`\`java
Animal pet = new Dog();
pet.speak(); // Calls Dog's overridden speak() dynamically at runtime
\`\`\`
The tradeoff is minor virtual dispatch indirection compared to static binding, with substantial extensibility benefits.`;
  const r9 = evaluationEngine.evaluateAnswer(polyQuestion, completePoly);
  assert(
    "SUP-EVAL-09",
    `Complete explanation with code example receives high/full credit (${r9.score}%, ${r9.scoreOutOf10}/10, ${r9.qualityClassification})`,
    r9.score >= 82 && r9.scoreOutOf10 !== undefined && r9.scoreOutOf10 >= 8.2,
    { score: r9.score, outOf10: r9.scoreOutOf10, class: r9.qualityClassification }
  );

  // ===========================================================================
  // ADDITIONAL PHASE 8 CASES: TYPOS, GRAMMAR, PREAMBLE, CONCISE, MIXED, CONTRADICTION
  // ===========================================================================
  const typoAnswer =
    "Polymorfism in Java lets one interfac have multipel implementatons through method overiding where method behavor depends on runtime objct type.";
  const rTypo = evaluationEngine.evaluateAnswer(polyQuestion, typoAnswer);
  assert(
    "SUP-EVAL-10",
    `Answer with spelling mistakes still evaluated accurately (${rTypo.score}%, isRelevant=${rTypo.isRelevant})`,
    rTypo.isRelevant === true && rTypo.score >= 55,
    { score: rTypo.score, covered: rTypo.keyPointsCovered }
  );

  const badGrammar =
    "polymorphism mean same method name behave different depend runtime object type method overriding subclass parent reference child object overloading too";
  const rGrammar = evaluationEngine.evaluateAnswer(polyQuestion, badGrammar);
  assert(
    "SUP-EVAL-11",
    `Grammatically broken but technically correct answer receives credit (${rGrammar.score}%)`,
    rGrammar.isRelevant === true && rGrammar.score >= 58,
    { score: rGrammar.score }
  );

  const altTerminology =
    "Subtype behavioral dispatch resolves virtual functions dynamically via vtable indirection based on the concrete instance rather than the declared static reference type.";
  const rAlt = evaluationEngine.evaluateAnswer(polyQuestion, altTerminology);
  assert(
    "SUP-EVAL-12",
    `Alternative technical terminology without textbook wording recognized (${rAlt.score}%, isRelevant=${rAlt.isRelevant})`,
    rAlt.isRelevant === true && rAlt.score >= 50,
    { score: rAlt.score }
  );

  const conciseSimple = evaluationEngine.evaluateAnswer(binarySearchQ, "O(log n)");
  assert(
    "SUP-EVAL-13",
    `Valid ultra-concise answer 'O(log n)' to simple question is NOT rejected (${conciseSimple.score}%, isValid=${conciseSimple.isValid})`,
    conciseSimple.isValid === true && conciseSimple.isRelevant === true && conciseSimple.score >= 70,
    { score: conciseSimple.score }
  );

  const questionEcho = evaluationEngine.evaluateAnswer(polyQuestion, "What is polymorphism in Java?");
  assert(
    "SUP-EVAL-14",
    `Pure question echo receives strictly 0 (${questionEcho.score}%)`,
    questionEcho.score === 0 && questionEcho.isRelevant === false,
    { score: questionEcho.score }
  );

  const mixedAnswer =
    "HashMap stores keys into Node buckets using hashCode and handles collisions via separate chaining. Furthermore, Java HashMap is completely synchronized and thread-safe by default for all writers.";
  const rMixed = evaluationEngine.evaluateAnswer(hashMapQ, mixedAnswer);
  assert(
    "SUP-EVAL-15",
    `Mixed correct + incorrect statement detects misconception and caps score (${rMixed.score}%, incorrect=${rMixed.incorrectStatements?.length})`,
    rMixed.score <= 45 &&
      rMixed.isTechnicallyCorrect === false &&
      (rMixed.incorrectStatements?.length || 0) >= 1,
    { score: rMixed.score, incorrect: rMixed.incorrectStatements }
  );

  const contradictoryAnswer =
    "Java HashMap uses bucket chaining and hashCode for lookups. HashMap is not synchronized or thread-safe. However, HashMap is completely synchronized across threads.";
  const rContra = evaluationEngine.evaluateAnswer(hashMapQ, contradictoryAnswer);
  assert(
    "SUP-EVAL-16",
    `Self-contradictory answer detected and penalized (${rContra.score}%, incorrect=${rContra.incorrectStatements?.length})`,
    rContra.score <= 55 &&
      rContra.isTechnicallyCorrect === false &&
      (rContra.incorrectStatements?.some((s) => s.toLowerCase().includes("contradiction")) ?? false),
    { score: rContra.score, incorrect: rContra.incorrectStatements }
  );

  const preambleAnswer =
    "Hello, I really enjoy working in software engineering and Java was originally released by Sun Microsystems back in the nineties. Today servers have lots of RAM. Polymorphism in Java allows one interface to have multiple implementations through method overriding, where runtime method behavior depends on the actual object type.";
  const rPreamble = evaluationEngine.evaluateAnswer(polyQuestion, preambleAnswer);
  assert(
    "SUP-EVAL-17",
    `Answer with unnecessary preamble before valid explanation preserves technical score (${rPreamble.score}%)`,
    rPreamble.isRelevant === true && rPreamble.score >= 60,
    { score: rPreamble.score }
  );

  // ===========================================================================
  // PHASE 2 & 10: RUBRIC BUILDER & CACHE VERIFICATION
  // ===========================================================================
  clearRubricCache();
  const rub1 = getOrBuildQuestionRubric(polyQuestion);
  const rub2 = getOrBuildQuestionRubric(polyQuestion);
  const behRub = getOrBuildQuestionRubric({
    id: "q_beh_rub_01",
    text: "Tell me about a time you resolved conflict.",
    category: "behavioral",
    difficulty: "medium",
    tags: ["Behavioral"],
  });
  assert(
    "SUP-EVAL-18",
    `Rubric builder caches instance (ref equality) and configures weights per category (Tech Ex=1 vs Behavioral Ex=2)`,
    rub1 === rub2 &&
      rub1.maxScore === 10 &&
      rub1.weights.explanationAndExamples === 1 &&
      behRub.weights.explanationAndExamples === 2,
    { sameRef: rub1 === rub2, techW: rub1.weights, behW: behRub.weights }
  );

  // ===========================================================================
  // PHASE 7 & 10: GEMINI PRE-CHECK SKIP, VALIDATION, 0-SCORE PRESERVATION, FALLBACK & ISOLATION
  // ===========================================================================
  const originalFetch = globalThis.fetch;
  const userAId = "user_eval_supp_a";
  const userBId = "user_eval_supp_b";

  try {
    storage.set("auth_current_user", { id: userAId, email: "a@test.com", name: "User A", isOnboarded: true } as User);
    interviewService.evaluateAnswerWithGeminiCachedServerState = true;

    const session = interviewService.createSession({
      company: "Google",
      jobRole: "SDE",
      interviewType: "technical",
      interactionMode: "text",
      difficulty: "medium",
      questions: [polyQuestion],
    });

    // 19. Pre-validation skips Gemini API call on gibberish
    let fetchCount = 0;
    globalThis.fetch = (async () => {
      fetchCount++;
      return new Response("{}", { status: 200 });
    }) as any;

    const gibSubmitted = await interviewService.submitAnswer(session.id, 0, "asdfghjkl qwertyuiop", 15);
    assert(
      "SUP-EVAL-19",
      `Pre-validation skips Gemini API call on gibberish (fetchCount=${fetchCount}, score=${gibSubmitted.score})`,
      fetchCount === 0 && gibSubmitted.score === 0 && gibSubmitted.aiEvaluation?.evaluationMethod === "local-validation",
      { fetchCount, score: gibSubmitted.score, method: gibSubmitted.aiEvaluation?.evaluationMethod }
    );

    // 20. Gemini returns 0/10 irrelevant -> 0% preserved (no old Math.max(40, score || 80) bug!)
    globalThis.fetch = (async () => {
      return new Response(
        JSON.stringify({
          success: true,
          evaluation: {
            isValid: true,
            isRelevant: false,
            isTechnicallyCorrect: true,
            score: 0,
            maxScore: 10,
            matchedConcepts: [],
            missingConcepts: ["Method overriding"],
            incorrectStatements: ["Does not answer polymorphism"],
            feedback: "Does not address polymorphism.",
            improvementSuggestions: ["Define polymorphism"],
            confidence: 0.96,
            evaluationMethod: "gemini",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as any;
    const gemZeroRes = await interviewService.evaluateAnswerWithGemini(
      polyQuestion,
      "One interface multiple implementations",
      "AIzaSyDummyVerifiedKeyForEvalEngine123456"
    );
    assert(
      "SUP-EVAL-20",
      `Gemini score=0 preserved without clamping to 40 or 80 (score=${gemZeroRes?.score})`,
      gemZeroRes !== null && gemZeroRes.score === 0 && gemZeroRes.scoreOutOf10 === 0,
      gemZeroRes
    );

    // 21. Gemini hallucinates 9/10 on "Java is an object-oriented language" -> local gate overrides / rejects
    globalThis.fetch = (async () => {
      return new Response(
        JSON.stringify({
          success: true,
          evaluation: {
            isValid: true,
            isRelevant: true,
            isTechnicallyCorrect: true,
            score: 9,
            maxScore: 10,
            matchedConcepts: ["Java"],
            missingConcepts: [],
            incorrectStatements: [],
            feedback: "Great.",
            improvementSuggestions: [],
            confidence: 0.9,
            evaluationMethod: "gemini",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as any;
    const halluSubmitted = await interviewService.submitAnswer(session.id, 0, "Java is an object-oriented language", 25);
    assert(
      "SUP-EVAL-21",
      `Mandatory relevance gate prevents hallucinated Gemini 9/10 on context-only trap (score=${halluSubmitted.score})`,
      halluSubmitted.score === 0 && halluSubmitted.aiEvaluation?.isRelevant === false,
      { score: halluSubmitted.score, method: halluSubmitted.aiEvaluation?.evaluationMethod }
    );

    // 22. Gemini malformed JSON triggers local fallback cleanly (never fabricates AI attribution)
    globalThis.fetch = (async () => {
      return new Response(JSON.stringify({ success: false, error: "Malformed JSON" }), { status: 502 });
    }) as any;
    const fallbackSubmitted = await interviewService.submitAnswer(
      session.id,
      0,
      "Polymorphism lets method behavior depend on the runtime object type via overriding.",
      60
    );
    assert(
      "SUP-EVAL-22",
      `Gemini 502/malformed response falls back cleanly to local-semantic (score=${fallbackSubmitted.score}, method=${fallbackSubmitted.aiEvaluation?.evaluationMethod})`,
      typeof fallbackSubmitted.score === "number" &&
        fallbackSubmitted.score >= 55 &&
        fallbackSubmitted.aiEvaluation?.evaluatedBy === "simulated" &&
        fallbackSubmitted.aiEvaluation?.evaluationMethod === "local-semantic",
      { score: fallbackSubmitted.score, by: fallbackSubmitted.aiEvaluation?.evaluatedBy }
    );

    // 23. Evaluation record deduplication + User Isolation
    const rSave1 = questionService.saveEvaluationRecord({
      questionId: polyQuestion.id,
      questionText: polyQuestion.text,
      category: polyQuestion.category,
      difficulty: polyQuestion.difficulty,
      company: "Google",
      jobRole: "SDE",
      answerText: "Method behavior depends on object type",
      evaluation: r3,
      evaluatorSource: "simulated",
    });
    const rSave2 = questionService.saveEvaluationRecord({
      questionId: polyQuestion.id,
      questionText: polyQuestion.text,
      category: polyQuestion.category,
      difficulty: polyQuestion.difficulty,
      company: "Google",
      jobRole: "SDE",
      answerText: "Method behavior depends on object type",
      evaluation: r3,
      evaluatorSource: "simulated",
    });
    const recordsUserA = questionService.getEvaluationRecords();

    storage.set("auth_current_user", { id: userBId, email: "b@test.com", name: "User B", isOnboarded: true } as User);
    const recordsUserB = questionService.getEvaluationRecords();
    const sessionsUserB = interviewService.getSessions();

    assert(
      "SUP-EVAL-23",
      `Duplicate consecutive evaluation record prevented (count=${recordsUserA.length}) and User B sees 0 records/sessions`,
      rSave1.id === rSave2.id &&
        recordsUserA.length === 1 &&
        recordsUserB.length === 0 &&
        sessionsUserB.length === 0,
      { id1: rSave1.id, id2: rSave2.id, aCount: recordsUserA.length, bRecords: recordsUserB.length, bSess: sessionsUserB.length }
    );

    const behavioralQ: InterviewQuestion = {
      id: "q_behav_reflection_test",
      text: "Describe a production incident where you owned the resolution and what you learned.",
      category: "behavioral",
      difficulty: "medium",
      tags: ["Behavioral", "STAR", "Ownership", "Reflection"],
      expectedConcepts: ["Situation", "Task", "Action", "Result", "Reflection"],
      expectedAnswer: "Candidate explains the Situation, personal Action, measurable Result, and retrospective lessons learned.",
    };
    const rBehav = evaluationEngine.evaluateAnswer(
      behavioralQ,
      "In Q3 our checkout queue stalled (Situation). My Task was restoring throughput. I isolated the deadlocking consumer, deployed backpressure limits (Action), cutting p99 latency by 65% (Result). In retrospective, my key takeaway was adding automated load-shedding alerts (Reflection)."
    );
    const critNames = (rBehav.rubricBreakdown || []).map((c) => c.criterion);
    assert(
      "SUP-EVAL-24",
      `Behavioral rubric applies STAR & Reflection criteria instead of technical criteria (${critNames.join(", ")})`,
      rBehav.score >= 75 &&
        critNames.includes("Situation & Task") &&
        critNames.includes("Action & Result") &&
        critNames.includes("Reflection & Ownership") &&
        !critNames.includes("Technical Accuracy"),
      { score: rBehav.score, criteria: critNames }
    );
  } finally {
    globalThis.fetch = originalFetch;
    questionService.clearApiKey();
    storage.remove(`user_sessions_${userAId}`);
    storage.remove(`user_question_evaluations_${userAId}`);
    storage.remove(`user_sessions_${userBId}`);
    storage.remove(`user_question_evaluations_${userBId}`);
    storage.remove("auth_current_user");
  }

  console.log("\n================================================================================");
  console.log(`SUPPLEMENTARY EVALUATION SUITE: ${passed} PASSED | ${failed} FAILED (TOTAL: ${passed + failed})`);
  console.log("================================================================================\n");

  if (failed > 0) process.exit(1);
}

runSupplementaryEvaluationTests();
