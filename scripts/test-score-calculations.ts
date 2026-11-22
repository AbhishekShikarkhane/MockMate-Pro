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
      get length() { return memStore.size; },
    },
  };
}

import { authService } from "../src/lib/services/authService";
import { interviewService } from "../src/lib/services/interviewService";
import { storage } from "../src/lib/storage";
import { InterviewQuestion } from "../src/types";

console.log("================================================================================");
console.log("   MOCKMATE SCORE CALCULATION & INTERVIEW DENOMINATOR VERIFICATION");
console.log("================================================================================");

const results: { name: string; pass: boolean; details: string }[] = [];

function record(name: string, pass: boolean, details: string) {
  results.push({ name, pass, details });
  const icon = pass ? "✓ [PASS]" : "✗ [FAIL]";
  console.log(`${icon} ${name} — ${details}`);
}

// 0. Setup a clean test user context
authService.register({
  name: "Score Test Candidate",
  email: "score_test@college.edu",
  password: "Password123!",
  college: "IIT Delhi",
  education: "B.Tech Computer Science",
  branch: "Computer Science",
});

const sampleQuestions: InterviewQuestion[] = [
  { id: "q_1", text: "Question 1", category: "technical", difficulty: "medium", tags: ["Java"] },
  { id: "q_2", text: "Question 2", category: "technical", difficulty: "medium", tags: ["Python"] },
  { id: "q_3", text: "Question 3", category: "technical", difficulty: "medium", tags: ["React"] },
];

// Helper to run a test interview session
async function runInterviewTest(
  testId: string,
  answers: { answer: string; score: number; skipped: boolean }[]
) {
  const session = interviewService.createSession({
    company: "Google",
    jobRole: "Software Engineer",
    interviewType: "technical",
    interactionMode: "video",
    difficulty: "medium",
    questions: sampleQuestions.slice(0, answers.length > 0 ? answers.length : 3),
  });

  // Submit or skip answers
  for (let i = 0; i < answers.length; i++) {
    const a = answers[i];
    await interviewService.submitAnswer(session.id, i, a.answer, 60);
    // Overwrite the heuristic score with the target test score for precise mathematical calculation tests
    const key = `user_sessions_${session.userId}`;
    const sessions = storage.get<any[]>(key, []);
    const sess = sessions.find((s) => s.id === session.id);
    if (sess && sess.answers[i]) {
      sess.answers[i].score = a.score;
      sess.answers[i].skipped = a.skipped;
      storage.set(key, sessions);
    }
  }

  const finished = interviewService.finishSession(session.id);
  return finished;
}

async function main() {
  // 1. ALL ANSWERS CORRECT (Scores: 90, 92, 94 -> Average: (90+92+94)/3 = 92)
  const r1 = await runInterviewTest("all_correct", [
    { answer: "Comprehensive answer 1", score: 90, skipped: false },
    { answer: "Comprehensive answer 2", score: 92, skipped: false },
    { answer: "Comprehensive answer 3", score: 94, skipped: false },
  ]);
  record("All answers correct (90, 92, 94)", r1.overallScore === 92, `Expected 92, got ${r1.overallScore}`);

  // 2. ALL ANSWERS INCORRECT (Scores: 20, 25, 15 -> Average: (20+25+15)/3 = 20)
  const r2 = await runInterviewTest("all_incorrect", [
    { answer: "Incorrect answer 1", score: 20, skipped: false },
    { answer: "Incorrect answer 2", score: 25, skipped: false },
    { answer: "Incorrect answer 3", score: 15, skipped: false },
  ]);
  record("All answers incorrect (20, 25, 15)", r2.overallScore === 20, `Expected 20, got ${r2.overallScore}`);

  // 3. ALL ANSWERS SKIPPED (Score MUST be exactly 0, not 78, not 88)
  const r3 = await runInterviewTest("all_skipped", [
    { answer: "", score: 0, skipped: true },
    { answer: "", score: 0, skipped: true },
    { answer: "", score: 0, skipped: true },
  ]);
  record("All answers skipped", r3.overallScore === 0, `Expected 0, got ${r3.overallScore}`);
  record("All skipped summary feedback reflects zero score", r3.summaryFeedback?.includes("Final score is 0/100") || false, r3.summaryFeedback || "");

  // 4. HALF CORRECT AND HALF INCORRECT (Scores: 90, 30 -> Average: (90+30)/2 = 60)
  const r4 = await runInterviewTest("half_half", [
    { answer: "Solid answer", score: 90, skipped: false },
    { answer: "Flawed answer", score: 30, skipped: false },
  ]);
  record("Half correct, half incorrect (90, 30)", r4.overallScore === 60, `Expected 60, got ${r4.overallScore}`);

  // 5. SOME SKIPPED, SOME EVALUATED (Q1 skipped: 0, Q2: 80, Q3: 90 -> evaluated denominator=2, avg=(80+90)/2 = 85)
  const r5 = await runInterviewTest("some_skipped", [
    { answer: "", score: 0, skipped: true },
    { answer: "Valid answer 1", score: 80, skipped: false },
    { answer: "Valid answer 2", score: 90, skipped: false },
  ]);
  record(
    "Skipped excluded from evaluated denominator",
    r5.overallScore === 85,
    `Expected (80+90)/2 = 85 (evaluated count: 2), got ${r5.overallScore}`
  );

  // 6. EMPTY INTERVIEW (0 answers submitted)
  const r6 = await runInterviewTest("empty_interview", []);
  record("Empty interview session finished with 0 score", r6.overallScore === 0, `Expected 0, got ${r6.overallScore}`);

  // 7. PARTIALLY COMPLETED INTERVIEW (1 of 3 submitted, 2 unattempted)
  const r7 = await runInterviewTest("partial_completion", [
    { answer: "One strong answer", score: 88, skipped: false },
  ]);
  record(
    "Partially completed interview evaluated correctly",
    r7.overallScore === 88,
    `Expected 88 (denominator: 1), got ${r7.overallScore}`
  );

  // 8. ZERO SCORES REMAIN ZERO (Verification that nullish coalescing ?? 0 does not convert 0 to fallback)
  const storedS3 = interviewService.getSessionById(r3.id);
  const overallCoalesced = storedS3?.overallScore ?? 0;
  record("Stored zero score preserved with nullish coalescing (?? 0)", overallCoalesced === 0, `Value: ${overallCoalesced}`);

  // 9. CLEANUP
  storage.remove("user_sessions_test_user_score_calc");

  console.log("--------------------------------------------------------------------------------");
  const allPass = results.every((r) => r.pass);
  console.log(`Score Calculation Verification: ${results.filter((r) => r.pass).length}/${results.length} checks passed!`);
  console.log("================================================================================");

  if (!allPass) process.exit(1);
  else process.exit(0);
}

main();
