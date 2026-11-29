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
import { preparationPlanService } from "../src/lib/services/preparationPlanService";
import { interviewService } from "../src/lib/services/interviewService";
import { evaluationEngine } from "../src/data/generators/evaluationEngine";

console.log("================================================================================");
console.log("   MOCKMATE PREPARATION PLAN ACTIVITY SCORE & SYNC VERIFICATION");
console.log("================================================================================");

let passed = 0;
let failed = 0;

function check(id: string, desc: string, cond: boolean, details: string) {
  if (cond) {
    console.log(`✓ [PASS] ${id}: ${desc} — ${details}`);
    passed++;
  } else {
    console.error(`✗ [FAIL] ${id}: ${desc} — ${details}`);
    failed++;
  }
}

authService.register({
  name: "Plan Score Tester",
  email: `plan_score_${Date.now()}@college.edu`,
  password: "Password123!",
  college: "IIT Kanpur",
  education: "B.Tech CS",
  branch: "Computer Science",
});

const createdPlan = preparationPlanService.createPlan({
  targetCompany: "Google",
  jobRole: "Software Development Engineer I (SDE-1)",
  totalDays: 7,
  dailyHours: 2,
  difficulty: "Intermediate",
  targetSkills: ["HashMap", "Dynamic Programming", "System Design"],
});

// 1. On-topic answer + skipped question calculates mean ONLY of answered question & marks skipped score=null
const act1 = createdPlan.activities[0];
const qList1 = act1.questions || [];
const q1 = qList1[0];
const q2 = qList1[1];
const relevantAns1 = q1.expectedAnswer && q1.expectedAnswer.length > 20
  ? `${q1.expectedAnswer} Furthermore, we handle edge cases cleanly and analyze time/space complexity tradeoffs.`
  : "In this design and algorithmic problem, we analyze time and space complexity O(n) vs O(log n), handle null/boundary edge cases, and validate latency/throughput tradeoffs.";

preparationPlanService.saveActivityAnswer(createdPlan.id, act1.id, q1.id, relevantAns1, false);
if (q2) {
  preparationPlanService.saveActivityAnswer(createdPlan.id, act1.id, q2.id, "", true);
}
const compPlan1 = preparationPlanService.completeActivity(createdPlan.id, act1.id)!;
const completedAct1 = compPlan1.activities.find((a) => a.id === act1.id)!;
const expectedScore1 = evaluationEngine.evaluateAnswer(q1, relevantAns1, 60).score;

check(
  "SUP-PLAN-01",
  "Relevant answer calculates exact positive activity score while excluding skipped prompt",
  typeof completedAct1.score === "number" &&
    completedAct1.score > 0 &&
    completedAct1.score === expectedScore1,
  `actScore=${completedAct1.score}, expected=${expectedScore1}`
);

// 2. Synced InterviewSession stored under interviewService's authoritative key with score=null on skipped Q
const syncedSessions = interviewService.getSessions();
const linkedSession1 = syncedSessions.find(
  (s) => s.planId === createdPlan.id && s.activityId === act1.id
);
const syncedSkippedEntry = q2 ? linkedSession1?.answers.find((a) => a.questionId === q2.id) : undefined;
check(
  "SUP-PLAN-02",
  "Completed activity syncs completed session to interviewService with score=null on skipped question",
  Boolean(linkedSession1) &&
    linkedSession1?.status === "completed" &&
    linkedSession1?.overallScore === completedAct1.score &&
    (!q2 || (syncedSkippedEntry?.skipped === true && syncedSkippedEntry?.status === "SKIPPED" && syncedSkippedEntry?.score === null)),
  `status=${linkedSession1?.status}, overall=${linkedSession1?.overallScore}, skipScore=${syncedSkippedEntry?.score}`
);

// 3. Genuine 0% on off-topic answer persists accurately as 0 (NOT replaced with 85!)
const act2 = compPlan1.activities[1];
const q2_1 = act2.questions![0];
const offTopicText = "Cooking pasta with marinara sauce requires boiling water for ten minutes.";
preparationPlanService.saveActivityAnswer(createdPlan.id, act2.id, q2_1.id, offTopicText, false);
const compPlan2 = preparationPlanService.completeActivity(createdPlan.id, act2.id)!;
const completedAct2 = compPlan2.activities.find((a) => a.id === act2.id)!;
const linkedSession2 = interviewService.getSessions().find(
  (s) => s.planId === createdPlan.id && s.activityId === act2.id
);
check(
  "SUP-PLAN-03",
  "Off-topic activity answer preserves genuine 0% in both activity score and synced session (not defaulted to 85)",
  completedAct2.score === 0 && linkedSession2?.overallScore === 0,
  `actScore=${completedAct2.score}, sessionScore=${linkedSession2?.overallScore}`
);

console.log("\n================================================================================");
console.log(`PLAN ACTIVITY SCORE SUMMARY: ${passed}/${passed + failed} PASSED, ${failed} FAILED`);
console.log("================================================================================");
if (failed > 0) process.exit(1);
