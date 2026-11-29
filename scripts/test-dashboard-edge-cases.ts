/**
 * Comprehensive Edge-Case Verification Suite for Dashboard Calculations & Data Integrity
 * Covers all 12 edge-case scenarios required by MockMate verification specifications.
 */

import { storage } from "../src/lib/storage";
import { authService } from "../src/lib/services/authService";
import { interviewService } from "../src/lib/services/interviewService";
import { preparationPlanService } from "../src/lib/services/preparationPlanService";
import { analyticsService } from "../src/lib/services/analyticsService";
import { profileService } from "../src/lib/services/profileService";
import { InterviewSession, PreparationPlan } from "../src/types";

interface EdgeCaseResult {
  scenarioId: string;
  name: string;
  expected: string;
  actual: string;
  passed: boolean;
}

const results: EdgeCaseResult[] = [];

function recordTest(scenarioId: string, name: string, expected: string, actual: string, condition: boolean) {
  results.push({ scenarioId, name, expected, actual, passed: condition });
  const icon = condition ? "✓" : "✗";
  console.log(`${icon} [${scenarioId}] ${name} -> ${actual}`);
}

async function runEdgeCaseAudit() {
  console.log("================================================================================");
  console.log("   MOCKMATE DASHBOARD CALCULATION EDGE-CASE AUDIT (12 SCENARIOS)");
  console.log("================================================================================\n");

  // Helper to switch simulated user
  const setupTestUser = (userId: string, name: string = "Edge Case User") => {
    const user = {
      id: userId,
      name,
      email: `${userId}@college.edu`,
      isOnboarded: true,
      createdAt: new Date().toISOString(),
    };
    storage.set("auth_current_user", user);
    return user;
  };

  // ---------------------------------------------------------------------------
  // SCENARIO 1: No Interviews
  // ---------------------------------------------------------------------------
  const u1 = setupTestUser("user_ec_01", "User Zero");
  storage.set(`user_sessions_${u1.id}`, []);
  storage.set(`user_plans_${u1.id}`, []);
  const a1 = analyticsService.getAnalyticsSummary();
  recordTest(
    "EC-01",
    "No interviews recorded",
    "completedInterviews: 0, totalQuestionsPracticed: 0, overallAverageScore: 0",
    `completed: ${a1.completedInterviews}, questions: ${a1.totalQuestionsPracticed}, score: ${a1.overallAverageScore}%`,
    a1.completedInterviews === 0 && a1.totalQuestionsPracticed === 0 && a1.overallAverageScore === 0
  );

  // ---------------------------------------------------------------------------
  // SCENARIO 2: One Completed Interview
  // ---------------------------------------------------------------------------
  const u2 = setupTestUser("user_ec_02", "User OneSession");
  const s2: InterviewSession = {
    id: "s2",
    userId: u2.id,
    title: "Google SDE Mock",
    company: "Google",
    jobRole: "SDE-1",
    interviewType: "technical",
    interactionMode: "video",
    difficulty: "medium",
    status: "completed",
    overallScore: 82,
    durationSeconds: 300,
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
    questions: [],
    currentQuestionIndex: 2,
    answers: [
      { id: "a1", questionId: "q1", questionText: "Q1", category: "technical", answer: "ans1", skipped: false, timeSpentSeconds: 60, score: 85, submittedAt: new Date().toISOString() },
      { id: "a2", questionId: "q2", questionText: "Q2", category: "technical", answer: "ans2", skipped: false, timeSpentSeconds: 60, score: 79, submittedAt: new Date().toISOString() },
    ],
  };
  storage.set(`user_sessions_${u2.id}`, [s2]);
  const a2 = analyticsService.getAnalyticsSummary();
  recordTest(
    "EC-02",
    "One completed interview",
    "completedInterviews: 1, totalQuestionsPracticed: 2, overallAverageScore: 82",
    `completed: ${a2.completedInterviews}, questions: ${a2.totalQuestionsPracticed}, score: ${a2.overallAverageScore}%`,
    a2.completedInterviews === 1 && a2.totalQuestionsPracticed === 2 && a2.overallAverageScore === 82
  );

  // ---------------------------------------------------------------------------
  // SCENARIO 3: Multiple Completed Interviews with Different Scores
  // ---------------------------------------------------------------------------
  const u3 = setupTestUser("user_ec_03", "User MultiScores");
  const s3A: InterviewSession = {
    ...s2,
    id: "s3A",
    userId: u3.id,
    overallScore: 70,
    answers: [
      { id: "a1", questionId: "q1", questionText: "Q1", category: "technical", answer: "ans", skipped: false, timeSpentSeconds: 60, score: 70, submittedAt: new Date().toISOString() },
    ],
  };
  const s3B: InterviewSession = {
    ...s2,
    id: "s3B",
    userId: u3.id,
    overallScore: 90,
    answers: [
      { id: "a2", questionId: "q2", questionText: "Q2", category: "technical", answer: "ans", skipped: false, timeSpentSeconds: 60, score: 90, submittedAt: new Date().toISOString() },
      { id: "a3", questionId: "q3", questionText: "Q3", category: "technical", answer: "ans", skipped: false, timeSpentSeconds: 60, score: 90, submittedAt: new Date().toISOString() },
    ],
  };
  storage.set(`user_sessions_${u3.id}`, [s3A, s3B]);
  const a3 = analyticsService.getAnalyticsSummary();
  // Average of 70 and 90 = 80; Total questions = 1 + 2 = 3
  recordTest(
    "EC-03",
    "Multiple completed interviews with different scores (70 & 90)",
    "completedInterviews: 2, overallAverageScore: 80, questions: 3",
    `completed: ${a3.completedInterviews}, score: ${a3.overallAverageScore}%, questions: ${a3.totalQuestionsPracticed}`,
    a3.completedInterviews === 2 && a3.overallAverageScore === 80 && a3.totalQuestionsPracticed === 3
  );

  // ---------------------------------------------------------------------------
  // SCENARIO 4: Interview with All Questions Skipped
  // ---------------------------------------------------------------------------
  const u4 = setupTestUser("user_ec_04", "User AllSkipped");
  const s4: InterviewSession = {
    ...s2,
    id: "s4",
    userId: u4.id,
    overallScore: 0,
    answers: [
      { id: "a1", questionId: "q1", questionText: "Q1", category: "technical", answer: "", skipped: true, timeSpentSeconds: 0, score: null, submittedAt: new Date().toISOString() },
      { id: "a2", questionId: "q2", questionText: "Q2", category: "technical", answer: "", skipped: true, timeSpentSeconds: 0, score: null, submittedAt: new Date().toISOString() },
    ],
  };
  storage.set(`user_sessions_${u4.id}`, [s4]);
  const a4 = analyticsService.getAnalyticsSummary();
  recordTest(
    "EC-04",
    "Interview with all questions skipped",
    "completedInterviews: 1, totalQuestionsPracticed: 0 (skipped excluded), overallAverageScore: 0",
    `completed: ${a4.completedInterviews}, questionsPracticed: ${a4.totalQuestionsPracticed}, score: ${a4.overallAverageScore}%`,
    a4.completedInterviews === 1 && a4.totalQuestionsPracticed === 0 && a4.overallAverageScore === 0
  );

  // ---------------------------------------------------------------------------
  // SCENARIO 5: Interview with Partially Evaluated / Skipped Answers
  // ---------------------------------------------------------------------------
  const u5 = setupTestUser("user_ec_05", "User PartialAnswers");
  const s5: InterviewSession = {
    ...s2,
    id: "s5",
    userId: u5.id,
    overallScore: 85,
    answers: [
      { id: "a1", questionId: "q1", questionText: "Q1", category: "technical", answer: "Good answer", skipped: false, timeSpentSeconds: 60, score: 85, submittedAt: new Date().toISOString() },
      { id: "a2", questionId: "q2", questionText: "Q2", category: "technical", answer: "", skipped: true, timeSpentSeconds: 0, score: null, submittedAt: new Date().toISOString() },
    ],
  };
  storage.set(`user_sessions_${u5.id}`, [s5]);
  const a5 = analyticsService.getAnalyticsSummary();
  recordTest(
    "EC-05",
    "Interview with 1 evaluated and 1 skipped answer",
    "questionsPracticed: 1, completedInterviews: 1, score: 85%",
    `questionsPracticed: ${a5.totalQuestionsPracticed}, completed: ${a5.completedInterviews}, score: ${a5.overallAverageScore}%`,
    a5.totalQuestionsPracticed === 1 && a5.completedInterviews === 1 && a5.overallAverageScore === 85
  );

  // ---------------------------------------------------------------------------
  // SCENARIO 6: Abandoned Interview Session
  // ---------------------------------------------------------------------------
  const u6 = setupTestUser("user_ec_06", "User Abandoned");
  const s6: InterviewSession = {
    ...s2,
    id: "s6",
    userId: u6.id,
    status: "abandoned",
    overallScore: undefined,
    answers: [],
  };
  storage.set(`user_sessions_${u6.id}`, [s6]);
  const a6 = analyticsService.getAnalyticsSummary();
  recordTest(
    "EC-06",
    "Abandoned interview session",
    "totalInterviews: 1, completedInterviews: 0, overallAverageScore: 0",
    `total: ${a6.totalInterviews}, completed: ${a6.completedInterviews}, score: ${a6.overallAverageScore}%`,
    a6.totalInterviews === 1 && a6.completedInterviews === 0 && a6.overallAverageScore === 0
  );

  // ---------------------------------------------------------------------------
  // SCENARIO 7: In-Progress Interview Session
  // ---------------------------------------------------------------------------
  const u7 = setupTestUser("user_ec_07", "User InProgress");
  const s7: InterviewSession = {
    ...s2,
    id: "s7",
    userId: u7.id,
    status: "in-progress",
    overallScore: undefined,
    answers: [],
  };
  storage.set(`user_sessions_${u7.id}`, [s7]);
  const a7 = analyticsService.getAnalyticsSummary();
  recordTest(
    "EC-07",
    "In-progress interview session",
    "totalInterviews: 1, completedInterviews: 0, overallAverageScore: 0",
    `total: ${a7.totalInterviews}, completed: ${a7.completedInterviews}, score: ${a7.overallAverageScore}%`,
    a7.totalInterviews === 1 && a7.completedInterviews === 0 && a7.overallAverageScore === 0
  );

  // ---------------------------------------------------------------------------
  // SCENARIO 8: Preparation Plan with Zero Activities
  // ---------------------------------------------------------------------------
  const u8 = setupTestUser("user_ec_08", "User EmptyPlan");
  const p8: PreparationPlan = {
    id: "plan_empty",
    userId: u8.id,
    title: "Zero Activity Plan",
    targetCompany: "Google",
    jobRole: "SDE",
    totalDays: 7,
    currentDay: 1,
    dailyHours: 2,
    difficulty: "Beginner",
    targetSkills: ["DSA"],
    startDate: new Date().toISOString(),
    activities: [],
    completedCount: 0,
    totalActivitiesCount: 0,
    status: "active",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  storage.set(`user_plans_${u8.id}`, [p8]);
  const activePlan8 = preparationPlanService.getActivePlan();
  const planPct8 = activePlan8 && activePlan8.totalActivitiesCount > 0
    ? Math.round((activePlan8.completedCount / activePlan8.totalActivitiesCount) * 100)
    : 0;
  recordTest(
    "EC-08",
    "Preparation plan with zero activities",
    "planPct: 0% without NaN or division by zero",
    `planPct: ${planPct8}%, totalActivities: ${activePlan8?.totalActivitiesCount}`,
    planPct8 === 0 && !isNaN(planPct8)
  );

  // ---------------------------------------------------------------------------
  // SCENARIO 9: Preparation Plan with Completed and Skipped Activities
  // ---------------------------------------------------------------------------
  const u9 = setupTestUser("user_ec_09", "User SkippedTasks");
  const p9: PreparationPlan = {
    ...p8,
    id: "plan_mixed",
    userId: u9.id,
    totalActivitiesCount: 4,
    completedCount: 2,
    activities: [
      { id: "act_1", dayNumber: 1, title: "Task 1", description: "Technical review", category: "technical", estimatedDuration: 20, completed: true, skipped: false, status: "COMPLETED", completedAt: new Date().toISOString() },
      { id: "act_2", dayNumber: 1, title: "Task 2", description: "Coding drill", category: "coding", estimatedDuration: 30, completed: true, skipped: false, status: "COMPLETED", completedAt: new Date().toISOString() },
      { id: "act_3", dayNumber: 1, title: "Task 3", description: "HR prep", category: "hr", estimatedDuration: 15, completed: false, skipped: true, status: "SKIPPED" },
      { id: "act_4", dayNumber: 2, title: "Task 4", description: "Mock interview", category: "mock-interview", estimatedDuration: 45, completed: false, skipped: false, status: "NOT_STARTED" },
    ],
  };
  storage.set(`user_plans_${u9.id}`, [p9]);
  const activePlan9 = preparationPlanService.getActivePlan();
  const completedActs = activePlan9?.activities.filter((a) => a.completed) || [];
  const skippedActs = activePlan9?.activities.filter((a) => a.skipped) || [];
  recordTest(
    "EC-09",
    "Plan with completed and skipped activities",
    "completed: 2, skipped: 1, distinct from each other",
    `completed: ${completedActs.length}, skipped: ${skippedActs.length}, status3: ${activePlan9?.activities[2].status}`,
    completedActs.length === 2 && skippedActs.length === 1 && activePlan9?.activities[2].status === "SKIPPED"
  );

  // ---------------------------------------------------------------------------
  // SCENARIO 10: Multiple Preparation Plans
  // ---------------------------------------------------------------------------
  const u10 = setupTestUser("user_ec_10", "User MultiPlans");
  const planA: PreparationPlan = { ...p8, id: "plan_A", userId: u10.id, title: "Google Roadmap", targetCompany: "Google", status: "active" };
  const planB: PreparationPlan = { ...p8, id: "plan_B", userId: u10.id, title: "Amazon Roadmap", targetCompany: "Amazon", status: "paused" };
  storage.set(`user_plans_${u10.id}`, [planA, planB]);
  const allUserPlans = preparationPlanService.getPlans();
  const activeUserPlan = preparationPlanService.getActivePlan();
  recordTest(
    "EC-10",
    "Multiple preparation plans coexist independently",
    "allPlans: 2, activePlan: Google Roadmap",
    `totalPlans: ${allUserPlans.length}, activePlan: ${activeUserPlan?.title}`,
    allUserPlans.length === 2 && activeUserPlan?.id === "plan_A"
  );

  // ---------------------------------------------------------------------------
  // SCENARIO 11: No Profile Information (Empty Schema Fallback)
  // ---------------------------------------------------------------------------
  const u11 = setupTestUser("user_ec_11", "Minimal User");
  // Don't store any profile key
  storage.remove(`user_profile_${u11.id}`);
  const prof11 = profileService.getProfile();
  recordTest(
    "EC-11",
    "Missing profile fallback",
    "Profile generated safely with user registered name and empty sections",
    `name: ${prof11.fullName}, skillsCount: ${prof11.technicalSkills.length}, expCount: ${prof11.experience.length}`,
    prof11.fullName === "Minimal User" && prof11.technicalSkills.length === 0 && prof11.experience.length === 0
  );

  // ---------------------------------------------------------------------------
  // SCENARIO 12: New Account with No Historical Data
  // ---------------------------------------------------------------------------
  const u12 = setupTestUser("user_ec_12", "Fresh Candidate");
  storage.remove(`user_sessions_${u12.id}`);
  storage.remove(`user_plans_${u12.id}`);
  storage.remove(`user_resumes_${u12.id}`);
  storage.remove(`user_notifs_${u12.id}`);

  const freshSessions = interviewService.getSessions();
  const freshPlans = preparationPlanService.getPlans();
  const freshAnalytics = analyticsService.getAnalyticsSummary();
  recordTest(
    "EC-12",
    "New account starting with zero historical data",
    "sessions: 0, plans: 0, completedInterviews: 0, overallAverageScore: 0",
    `sessions: ${freshSessions.length}, plans: ${freshPlans.length}, score: ${freshAnalytics.overallAverageScore}%`,
    freshSessions.length === 0 && freshPlans.length === 0 && freshAnalytics.completedInterviews === 0
  );

  console.log("\n================================================================================");
  console.log("   EDGE-CASE AUDIT SUMMARY");
  const passCount = results.filter((r) => r.passed).length;
  const failCount = results.filter((r) => !r.passed).length;
  console.log(`   Total Scenarios: ${results.length} | Passed: ${passCount} | Failed: ${failCount}`);
  console.log("================================================================================\n");

  if (failCount > 0) {
    process.exit(1);
  }
}

runEdgeCaseAudit().catch((e) => {
  console.error("Audit failure:", e);
  process.exit(1);
});
