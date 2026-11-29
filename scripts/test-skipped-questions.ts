// Mock localStorage for Node.js test environment
const memStore = new Map<string, string>();
if (typeof window === "undefined") {
  (global as any).window = {
    localStorage: {
      getItem: (k: string) => memStore.get(k) ?? null,
      setItem: (k: string, v: string) => memStore.set(k, v),
      removeItem: (k: string) => memStore.delete(k),
      clear: () => memStore.clear(),
      key: (i: number) => Array.from(memStore.keys())[i],
      get length() {
        return memStore.size;
      },
    },
  };
}

import { authService } from "../src/lib/services/authService";
import { interviewService } from "../src/lib/services/interviewService";
import { analyticsService } from "../src/lib/services/analyticsService";
import { evaluationEngine } from "../src/data/generators/evaluationEngine";
import { storage } from "../src/lib/storage";
import { InterviewQuestion, InterviewSession } from "../src/types";

console.log("================================================================================");
console.log("   MOCKMATE SKIPPED QUESTION SCORING & ANALYTICS TEST SUITE (SKIP-001..012)");
console.log("================================================================================");

const results: { id: string; title: string; pass: boolean; details: string }[] = [];

function record(id: string, title: string, pass: boolean, details: string) {
  results.push({ id, title, pass, details });
  const icon = pass ? "✓ [PASS]" : "✗ [FAIL]";
  console.log(`${icon} ${id}: ${title} — ${details}`);
}

const sampleQuestions: InterviewQuestion[] = [
  {
    id: "q_sql_idx",
    text: "Explain how database indexing improves read performance and its tradeoffs on writes.",
    category: "technical",
    difficulty: "medium",
    tags: ["SQL", "DBMS"],
    expectedConcepts: ["B-Tree", "O(log n)", "write overhead", "storage"],
  },
  {
    id: "q_dp_skip",
    text: "Explain memoization vs tabulation in Dynamic Programming.",
    category: "coding",
    difficulty: "medium",
    tags: ["Algorithms"],
    expectedConcepts: ["top-down", "bottom-up", "overlapping subproblems"],
  },
  {
    id: "q_beh_skip",
    text: "Tell me about a time you resolved a team conflict.",
    category: "behavioral",
    difficulty: "easy",
    tags: ["Leadership"],
    expectedConcepts: ["STAR", "situation", "action", "result"],
  },
  {
    id: "q_net_ans",
    text: "Explain how TCP differs from UDP in reliability and latency.",
    category: "technical",
    difficulty: "medium",
    tags: ["Networking"],
    expectedConcepts: ["handshake", "packet loss", "latency", "reliable"],
  },
];

async function runTests() {
  // Isolate fresh test user
  authService.register({
    name: "Skip Audit Candidate",
    email: `skip_audit_${Date.now()}@college.edu`,
    password: "Password123!",
    college: "IIT Bombay",
    education: "B.Tech CS",
    branch: "Computer Science",
  });
  const user = authService.getCurrentUser()!;

  // Track fetch + local evaluation invocations
  let fetchCalls = 0;
  let localEvalCalls = 0;
  let engineCalls = 0;

  const originalFetch = global.fetch;
  const originalLocalEval = interviewService.evaluateAnswerLocally.bind(interviewService);
  const originalEngineEval = evaluationEngine.evaluateAnswer.bind(evaluationEngine);
  const originalPreCheck = evaluationEngine.validateAnswerPreCheck.bind(evaluationEngine);

  let preCheckCalls = 0;

  (global as any).fetch = async (...args: any[]) => {
    fetchCalls++;
    return originalFetch(...(args as [RequestInfo, RequestInit?]));
  };
  interviewService.evaluateAnswerLocally = (q: InterviewQuestion, ans: string, t: number = 60) => {
    localEvalCalls++;
    return originalLocalEval(q, ans, t);
  };
  evaluationEngine.evaluateAnswer = (q: InterviewQuestion, ans: string, t?: number) => {
    engineCalls++;
    return originalEngineEval(q, ans, t);
  };
  evaluationEngine.validateAnswerPreCheck = (q: InterviewQuestion, ans: string) => {
    preCheckCalls++;
    return originalPreCheck(q, ans);
  };

  // Prevent real network wait during submitAnswer for non-skipped answers in unit tests
  (interviewService as any).evaluateAnswerWithGeminiCachedServerState = false;

  const strongSqlAnswer =
    "Database indexing uses structures like B-Trees to locate rows in O(log n) time instead of O(n) full table scans. " +
    "The main tradeoff is write overhead on INSERT, UPDATE, and DELETE operations plus extra disk storage.";
  const strongNetAnswer =
    "TCP is connection-oriented with a three-way handshake, reliable ordered delivery, acknowledgments, and retransmission, " +
    "whereas UDP is connectionless with lower latency and no delivery guarantees.";

  // ---------------------------------------------------------------------------
  // SKIP-001: skipQuestion triggers 0 Gemini fetches and 0 evaluationEngine calls
  // ---------------------------------------------------------------------------
  fetchCalls = 0;
  localEvalCalls = 0;
  engineCalls = 0;
  preCheckCalls = 0;

  const s1 = interviewService.createSession({
    company: "Google",
    jobRole: "Software Engineer",
    interviewType: "technical",
    interactionMode: "text",
    difficulty: "medium",
    durationMinutes: 20,
    questions: sampleQuestions,
  });

  const skipRes1 = interviewService.skipQuestion(s1.id, 0);
  record(
    "SKIP-001",
    "skipQuestion never calls Gemini or evaluation engine",
    fetchCalls === 0 &&
      localEvalCalls === 0 &&
      engineCalls === 0 &&
      preCheckCalls === 0 &&
      skipRes1.status === "SKIPPED" &&
      skipRes1.skipped === true &&
      skipRes1.score === null &&
      skipRes1.aiEvaluation === undefined,
    `fetch=${fetchCalls}, localEval=${localEvalCalls}, engine=${engineCalls}, status=${skipRes1.status}, score=${skipRes1.score}`
  );

  // ---------------------------------------------------------------------------
  // SKIP-002: submitAnswer with empty/whitespace string bypasses Gemini & evaluation engine
  // ---------------------------------------------------------------------------
  fetchCalls = 0;
  localEvalCalls = 0;
  engineCalls = 0;
  preCheckCalls = 0;

  const skipRes2 = await interviewService.submitAnswer(s1.id, 1, "   ", 42);
  record(
    "SKIP-002",
    "submitAnswer with empty/whitespace sets SKIPPED and score=null without evaluating",
    fetchCalls === 0 &&
      localEvalCalls === 0 &&
      engineCalls === 0 &&
      preCheckCalls === 0 &&
      skipRes2.status === "SKIPPED" &&
      skipRes2.skipped === true &&
      skipRes2.answer === "" &&
      skipRes2.score === null &&
      skipRes2.aiEvaluation === undefined &&
      skipRes2.timeSpentSeconds === 0,
    `status=${skipRes2.status}, score=${skipRes2.score}, evalCalls=${engineCalls}, time=${skipRes2.timeSpentSeconds}`
  );

  // ---------------------------------------------------------------------------
  // SKIP-003: Session duration unchanged & state persisted cleanly across reload lookup
  // ---------------------------------------------------------------------------
  const reloadedS1 = interviewService.getSessionById(s1.id)!;
  const persistedQ0 = reloadedS1.answers.find((a) => a.questionId === "q_sql_idx");
  const persistedQ1 = reloadedS1.answers.find((a) => a.questionId === "q_dp_skip");
  record(
    "SKIP-003",
    "Skipped question state persists across reload without inflating duration",
    reloadedS1.durationSeconds === 0 &&
      persistedQ0?.status === "SKIPPED" &&
      persistedQ0?.score === null &&
      persistedQ1?.status === "SKIPPED" &&
      persistedQ1?.score === null,
    `duration=${reloadedS1.durationSeconds}, q0Score=${persistedQ0?.score}, q1Score=${persistedQ1?.score}`
  );

  // ---------------------------------------------------------------------------
  // SKIP-004 & SKIP-007: Mixed session (Q1 answered strong ~88%, Q2 & Q3 skipped, Q4 answered)
  // Verify skipped questions never inherit Q1's score or dilute average
  // ---------------------------------------------------------------------------
  const sMixed = interviewService.createSession({
    company: "Amazon",
    jobRole: "SDE-1",
    interviewType: "mixed",
    interactionMode: "text",
    difficulty: "medium",
    durationMinutes: 25,
    questions: sampleQuestions,
  });

  const a1 = await interviewService.submitAnswer(sMixed.id, 0, strongSqlAnswer, 45);
  fetchCalls = 0;
  localEvalCalls = 0;
  engineCalls = 0;
  const a2Skip = interviewService.skipQuestion(sMixed.id, 1);
  const a3Skip = interviewService.skipQuestion(sMixed.id, 2);
  const skipZeroApi = fetchCalls === 0 && localEvalCalls === 0 && engineCalls === 0;
  const a4 = await interviewService.submitAnswer(sMixed.id, 3, strongNetAnswer, 40);

  const finishedMixed = interviewService.finishSession(sMixed.id);
  const expectedMixedAvg = Math.round(((a1.score as number) + (a4.score as number)) / 2);
  const storedSkip2 = finishedMixed.answers.find((a) => a.questionId === "q_dp_skip");
  const storedSkip3 = finishedMixed.answers.find((a) => a.questionId === "q_beh_skip");

  record(
    "SKIP-004",
    "Mixed session overallScore averages ONLY evaluated answers",
    skipZeroApi &&
      finishedMixed.answeredCount === 2 &&
      finishedMixed.skippedCount === 2 &&
      finishedMixed.overallScore === expectedMixedAvg,
    `a1=${a1.score}, a4=${a4.score}, expected=${expectedMixedAvg}, actual=${finishedMixed.overallScore}, answered=${finishedMixed.answeredCount}, skipped=${finishedMixed.skippedCount}`
  );

  record(
    "SKIP-007",
    "Skipped Q2 & Q3 never inherit Q1's evaluated score",
    a2Skip.score === null &&
      a3Skip.score === null &&
      storedSkip2?.score === null &&
      storedSkip3?.score === null &&
      storedSkip2?.status === "SKIPPED" &&
      storedSkip3?.status === "SKIPPED" &&
      storedSkip2?.aiEvaluation === undefined &&
      storedSkip3?.aiEvaluation === undefined,
    `a1Score=${a1.score}, skip2Score=${storedSkip2?.score}, skip3Score=${storedSkip3?.score}`
  );

  // ---------------------------------------------------------------------------
  // SKIP-005: Answering a question AFTER previously skipping it clears SKIPPED and scores cleanly
  // ---------------------------------------------------------------------------
  const sRetry = interviewService.createSession({
    company: "Meta",
    jobRole: "Backend Engineer",
    interviewType: "technical",
    interactionMode: "text",
    difficulty: "medium",
    durationMinutes: 15,
    questions: [sampleQuestions[0], sampleQuestions[3]],
  });
  interviewService.skipQuestion(sRetry.id, 0);
  const retriedAns = await interviewService.submitAnswer(sRetry.id, 0, strongSqlAnswer, 35);
  const retriedSession = interviewService.getSessionById(sRetry.id)!;
  const storedRetried = retriedSession.answers.find((a) => a.questionId === sampleQuestions[0].id)!;
  record(
    "SKIP-005",
    "Answering after skipping updates status to ANSWERED with numeric score",
    retriedAns.skipped === false &&
      retriedAns.status === "ANSWERED" &&
      typeof retriedAns.score === "number" &&
      retriedAns.score > 0 &&
      storedRetried.status === "ANSWERED" &&
      storedRetried.score === retriedAns.score,
    `status=${storedRetried.status}, skipped=${storedRetried.skipped}, score=${storedRetried.score}`
  );

  // ---------------------------------------------------------------------------
  // SKIP-006: Skipping multiple consecutive questions records each cleanly by questionId
  // ---------------------------------------------------------------------------
  const sMultiSkip = interviewService.createSession({
    company: "Netflix",
    jobRole: "Systems Engineer",
    interviewType: "technical",
    interactionMode: "text",
    difficulty: "hard",
    durationMinutes: 20,
    questions: sampleQuestions,
  });
  interviewService.skipQuestion(sMultiSkip.id, 0);
  interviewService.skipQuestion(sMultiSkip.id, 1);
  interviewService.skipQuestion(sMultiSkip.id, 2);
  const fetchedMulti = interviewService.getSessionById(sMultiSkip.id)!;
  record(
    "SKIP-006",
    "Multiple consecutive skips recorded cleanly with distinct questionIds and score=null",
    fetchedMulti.answers.length === 3 &&
      fetchedMulti.answers.every((a) => a.skipped === true && a.status === "SKIPPED" && a.score === null),
    `count=${fetchedMulti.answers.length}, scores=${JSON.stringify(fetchedMulti.answers.map((a) => a.score))}`
  );

  // ---------------------------------------------------------------------------
  // SKIP-008: All-skipped session finishes with answeredCount=0, score=null per question
  // ---------------------------------------------------------------------------
  interviewService.skipQuestion(sMultiSkip.id, 3);
  const finishedAllSkip = interviewService.finishSession(sMultiSkip.id);
  record(
    "SKIP-008",
    "All-skipped session preserves score=null per question and answeredCount=0",
    finishedAllSkip.answeredCount === 0 &&
      finishedAllSkip.skippedCount === 4 &&
      finishedAllSkip.overallScore === 0 &&
      finishedAllSkip.answers.every((a) => a.score === null && a.status === "SKIPPED" && a.aiEvaluation === undefined),
    `answered=${finishedAllSkip.answeredCount}, skipped=${finishedAllSkip.skippedCount}, overall=${finishedAllSkip.overallScore}`
  );

  // ---------------------------------------------------------------------------
  // SKIP-009: Analytics separates evaluation metrics from skipped progress & excludes skipped skills/tracks
  // ---------------------------------------------------------------------------
  const analyticsUserKey = `user_sessions_${user.id}`;
  storage.set(analyticsUserKey, [finishedMixed]);
  const summaryMixed = analyticsService.getAnalyticsSummary();
  const hasSkippedAlgSkill = summaryMixed.skillBreakdown.some((sk) => sk.skill === "Data Structures and Algorithms");
  const hasSkippedBehSkill = summaryMixed.skillBreakdown.some((sk) => sk.skill === "Behavioral & STAR");
  const hasSqlSkill = summaryMixed.skillBreakdown.some((sk) => sk.skill === "SQL & Database Management");

  record(
    "SKIP-009",
    "Analytics excludes skipped Qs from score/track/skills while tracking skipped progress",
    summaryMixed.overallAverageScore === expectedMixedAvg &&
      summaryMixed.questionsAnswered === 2 &&
      summaryMixed.evaluatedQuestionsCount === 2 &&
      summaryMixed.skippedQuestionsCount === 2 &&
      summaryMixed.sessionProgressQuestions === 4 &&
      summaryMixed.sessionProgressRate === 100 &&
      summaryMixed.technicalAverage === expectedMixedAvg &&
      summaryMixed.behavioralAverage === 0 &&
      !hasSkippedAlgSkill &&
      !hasSkippedBehSkill &&
      hasSqlSkill,
    `avg=${summaryMixed.overallAverageScore}, ans=${summaryMixed.questionsAnswered}, skip=${summaryMixed.skippedQuestionsCount}, prog=${summaryMixed.sessionProgressQuestions}, behAvg=${summaryMixed.behavioralAverage}, skills=${JSON.stringify(summaryMixed.skillBreakdown.map((s) => s.skill))}`
  );

  // ---------------------------------------------------------------------------
  // SKIP-010: Index mismatch / sparse answers array NEVER bleeds Q2 score onto Q1 skill in Analytics
  // ---------------------------------------------------------------------------
  const sparseSession: InterviewSession = {
    id: "sess_sparse_idx",
    userId: user.id,
    title: "Sparse Index Check",
    company: "Stripe",
    jobRole: "Backend Engineer",
    interviewType: "technical",
    interactionMode: "text",
    difficulty: "medium",
    status: "completed",
    overallScore: 88,
    durationSeconds: 120,
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
    questions: [
      { id: "q_first_skipped", text: "SQL question skipped", category: "technical", difficulty: "medium", tags: ["SQL"] },
      { id: "q_second_answered", text: "Python question answered", category: "technical", difficulty: "medium", tags: ["Python"] },
    ],
    answers: [
      // Answers array ONLY has Q2 (e.g. legacy partial array at index 0!)
      {
        id: "ans_2",
        questionId: "q_second_answered",
        questionText: "Python question answered",
        category: "technical",
        answer: "Python uses GIL and reference counting plus cyclic GC.",
        skipped: false,
        status: "ANSWERED",
        timeSpentSeconds: 60,
        score: 88,
        submittedAt: new Date().toISOString(),
      },
    ],
    currentQuestionIndex: 1,
  };
  storage.set(analyticsUserKey, [sparseSession]);
  const summarySparse = analyticsService.getAnalyticsSummary();
  const hasBleedSql = summarySparse.skillBreakdown.some((s) => s.skill === "SQL & Database Management");
  const hasPython = summarySparse.skillBreakdown.some((s) => s.skill === "Python" && s.score === 88);
  record(
    "SKIP-010",
    "Analytics strictly matches by questionId (no answers[idx] cross-question inheritance)",
    !hasBleedSql && hasPython && summarySparse.overallAverageScore === 88,
    `skills=${JSON.stringify(summarySparse.skillBreakdown)}`
  );

  // ---------------------------------------------------------------------------
  // SKIP-011: Backward compatibility with legacy skipped entries stored with score: 0
  // ---------------------------------------------------------------------------
  const legacySession: InterviewSession = {
    id: "sess_legacy_skip",
    userId: user.id,
    title: "Legacy Stored Session",
    company: "Adobe",
    jobRole: "SDE-1",
    interviewType: "technical",
    interactionMode: "text",
    difficulty: "easy",
    status: "completed",
    overallScore: 88,
    durationSeconds: 90,
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
    questions: [sampleQuestions[0], sampleQuestions[2]],
    answers: [
      {
        id: "ans_l1",
        questionId: sampleQuestions[0].id,
        questionText: sampleQuestions[0].text,
        category: "technical",
        answer: strongSqlAnswer,
        skipped: false,
        timeSpentSeconds: 90,
        score: 88,
        submittedAt: new Date().toISOString(),
      },
      {
        id: "ans_l2",
        questionId: sampleQuestions[2].id,
        questionText: sampleQuestions[2].text,
        category: "behavioral",
        answer: "",
        skipped: true, // Legacy format without status and with score: 0
        timeSpentSeconds: 10,
        score: 0,
        submittedAt: new Date().toISOString(),
      },
    ],
    currentQuestionIndex: 1,
  };
  storage.set(analyticsUserKey, [legacySession]);
  const summaryLegacy = analyticsService.getAnalyticsSummary();
  record(
    "SKIP-011",
    "Legacy skipped record with score=0 still excluded from averages, counts & skills",
    summaryLegacy.overallAverageScore === 88 &&
      summaryLegacy.questionsAnswered === 1 &&
      summaryLegacy.skippedQuestionsCount === 1 &&
      summaryLegacy.behavioralAverage === 0 &&
      !summaryLegacy.skillBreakdown.some((s) => s.skill === "Behavioral & STAR"),
    `avg=${summaryLegacy.overallAverageScore}, ans=${summaryLegacy.questionsAnswered}, skip=${summaryLegacy.skippedQuestionsCount}, behAvg=${summaryLegacy.behavioralAverage}`
  );

  // ---------------------------------------------------------------------------
  // SKIP-012: Genuine evaluated 0% answer remains numeric 0 (distinct from skipped score=null)
  // ---------------------------------------------------------------------------
  const sZeroEval = interviewService.createSession({
    company: "Uber",
    jobRole: "SDE-1",
    interviewType: "technical",
    interactionMode: "text",
    difficulty: "easy",
    durationMinutes: 10,
    questions: [sampleQuestions[0], sampleQuestions[1]],
  });
  const badAns = await interviewService.submitAnswer(
    sZeroEval.id,
    0,
    "I enjoy eating pizza and watching football matches on weekends.",
    15
  );
  const skipOther = interviewService.skipQuestion(sZeroEval.id, 1);
  const finZero = interviewService.finishSession(sZeroEval.id);
  record(
    "SKIP-012",
    "Evaluated irrelevant answer is numeric 0% while skipped peer question stays score=null",
    badAns.status === "ANSWERED" &&
      badAns.skipped === false &&
      badAns.score === 0 &&
      skipOther.status === "SKIPPED" &&
      skipOther.skipped === true &&
      skipOther.score === null &&
      finZero.overallScore === 0 &&
      finZero.answeredCount === 1 &&
      finZero.skippedCount === 1,
    `badScore=${badAns.score} (${badAns.status}), skipScore=${skipOther.score} (${skipOther.status}), overall=${finZero.overallScore}`
  );

  // Restore globals
  (global as any).fetch = originalFetch;
  interviewService.evaluateAnswerLocally = originalLocalEval;
  evaluationEngine.evaluateAnswer = originalEngineEval;
  evaluationEngine.validateAnswerPreCheck = originalPreCheck;

  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;
  console.log("\n================================================================================");
  console.log(`SUMMARY: ${passed}/${results.length} PASSED, ${failed} FAILED`);
  console.log("================================================================================");
  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error("Test execution error:", err);
  process.exit(1);
});
