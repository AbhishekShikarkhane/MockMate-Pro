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
import { preparationPlanService } from "../src/lib/services/preparationPlanService";
import { interviewService } from "../src/lib/services/interviewService";
import { notificationService } from "../src/lib/services/notificationService";
import { analyticsService } from "../src/lib/services/analyticsService";

console.log("================================================================================");
console.log("   MOCKMATE PREPARATION PLAN MODULE - UNIT & INTEGRATION VERIFICATION");
console.log("================================================================================");

const results: { test: string; passed: boolean; details: string }[] = [];

function check(test: string, condition: boolean, details: string) {
  results.push({ test, passed: condition, details });
  const badge = condition ? "✓ PASS" : "✗ FAIL";
  console.log(`[${badge}] ${test}: ${details}`);
}

async function runTests() {
  // 1. Authenticate Demo User
  console.log("\n--- TEST SUITE 1: User Context & Plan Loading ---");
  authService.loginAsDemo();
  const user = authService.getCurrentUser()!;
  check("Demo user logged in", !!user && user.id === "user_demo_01", `User: ${user.fullName} (${user.id})`);

  const plans = preparationPlanService.getPlans();
  check("Preparation plans loaded", plans.length > 0, `Loaded ${plans.length} plans for demo user`);

  const firstPlan = plans[0];
  const fetchedPlan = preparationPlanService.getPlanById(firstPlan.id);
  check("getPlanById retrieves plan by direct ID", !!fetchedPlan && fetchedPlan.id === firstPlan.id, `ID: ${fetchedPlan?.id}, Title: ${fetchedPlan?.title}`);
  check("Plan has valid company and job role", !!fetchedPlan?.targetCompany && !!fetchedPlan?.jobRole, `Company: ${fetchedPlan?.targetCompany}, Role: ${fetchedPlan?.jobRole}`);

  // 2. Question Assignment & Determinism (No regeneration on reopen)
  console.log("\n--- TEST SUITE 2: Persistent Question Assignment (No Regeneration) ---");
  const activity1 = fetchedPlan!.activities[0];
  check("Activity has assigned questions", !!activity1.questions && activity1.questions.length > 0, `Activity "${activity1.title}" has ${activity1.questions?.length} assigned questions`);

  const initialQuestionIds = activity1.questions?.map(q => q.id) || [];
  // Re-fetch the plan to simulate navigating away and coming back or page refresh
  const reFetchedPlan = preparationPlanService.getPlanById(firstPlan.id);
  const reFetchedActivity = reFetchedPlan!.activities[0];
  const reFetchedQuestionIds = reFetchedActivity.questions?.map(q => q.id) || [];

  const questionsMatch = JSON.stringify(initialQuestionIds) === JSON.stringify(reFetchedQuestionIds);
  check("Questions are persistent across re-fetches and never regenerated", questionsMatch, `Initial: [${initialQuestionIds.join(",")}] vs Re-fetched: [${reFetchedQuestionIds.join(",")}]`);

  // 3. Question Answering, Metrics & Progress Tracking
  console.log("\n--- TEST SUITE 3: Question Answering & Metrics Tracking ---");
  const testAct = fetchedPlan!.activities.find(a => !a.completed) || fetchedPlan!.activities[1];
  const qList = testAct.questions || [];
  const q1 = qList[0];
  const q2 = qList[1];

  check("Selected activity has at least 2 questions for testing", qList.length >= 2, `Total questions: ${qList.length}`);

  // Answer Q1
  const resQ1 = preparationPlanService.saveActivityAnswer(
    firstPlan.id,
    testAct.id,
    q1.id,
    "The HashMap in Java uses an array of Node buckets with hashing, and converts to Red-Black tree when bucket size exceeds threshold 8.",
    false
  );
  const actAfterQ1 = resQ1?.activity;
  check("Q1 answer saved in activity.answers", actAfterQ1?.answers?.[q1.id]?.answer.includes("HashMap") === true, "Answer stored accurately");
  check("Activity marked IN_PROGRESS after answering Q1", actAfterQ1?.status === "IN_PROGRESS", `Status: ${actAfterQ1?.status}`);

  // Skip Q2
  const resQ2 = preparationPlanService.saveActivityAnswer(
    firstPlan.id,
    testAct.id,
    q2.id,
    "",
    true
  );
  const actAfterQ2 = resQ2?.activity;
  check("Q2 marked skipped in activity.answers", actAfterQ2?.answers?.[q2.id]?.skipped === true, "Q2 skipped flag set to true");

  // Verify Metrics Calculation
  const totalQ = qList.length;
  const answeredQ = Object.values(actAfterQ2?.answers || {}).filter(a => !a.skipped && a.answer.trim().length > 0).length;
  const skippedQ = Object.values(actAfterQ2?.answers || {}).filter(a => a.skipped).length;
  const remainingQ = totalQ - answeredQ - skippedQ;

  check("Question metrics accurate", answeredQ === 1 && skippedQ === 1 && remainingQ === totalQ - 2, `Total: ${totalQ}, Answered: ${answeredQ}, Skipped: ${skippedQ}, Remaining: ${remainingQ}`);

  // 4. Daily Progress Calculation (NOT_STARTED, IN_PROGRESS, COMPLETED, SKIPPED)
  console.log("\n--- TEST SUITE 4: Dynamic Daily Status Computation ---");
  const dayProg = preparationPlanService.getDayProgress(resQ2!.plan, testAct.dayNumber);
  check("Day status reflects IN_PROGRESS correctly", dayProg.status === "IN_PROGRESS", `Day ${testAct.dayNumber} Status: ${dayProg.status}`);
  check("Day progress counts match activity metrics", dayProg.totalQuestions >= totalQ && dayProg.answeredQuestions >= 1, `Day ${testAct.dayNumber}: ${dayProg.answeredQuestions} answered, ${dayProg.skippedQuestions} skipped`);

  // 5. Activity Completion & System Synchronization
  console.log("\n--- TEST SUITE 5: Activity Completion & Cross-Module Synchronization ---");
  const initialSessions = interviewService.getSessions().length;
  const initialNotifications = notificationService.getNotifications().length;

  const completedPlan = preparationPlanService.completeActivity(firstPlan.id, testAct.id);
  const finalAct = completedPlan?.activities.find(a => a.id === testAct.id);

  check("Activity marked completed", finalAct?.completed === true && finalAct?.status === "COMPLETED", `Completed: ${finalAct?.completed}, Status: ${finalAct?.status}`);
  check("Activity score calculated", typeof finalAct?.score === "number" && finalAct.score > 0, `Score: ${finalAct?.score}`);

  // Check linked session in Interview Service
  const afterSessions = interviewService.getSessions();
  const linkedSession = afterSessions.find(s => s.planId === firstPlan.id && s.activityId === testAct.id);
  check("Linked interview session created automatically", !!linkedSession, `Created session ID: ${linkedSession?.id}, questions: ${linkedSession?.questions.length}`);

  // Check notification added
  const afterNotifications = notificationService.getNotifications();
  const completionNotice = afterNotifications.find(n => n.title.includes("Activity Completed") || n.message.includes(testAct.title));
  check("Completion notification delivered to user", !!completionNotice, `Notice: "${completionNotice?.title}"`);

  // 6. Skip Activity Functionality
  console.log("\n--- TEST SUITE 6: Skip Activity Flow ---");
  const skipTargetAct = completedPlan!.activities.find(a => !a.completed && !a.skipped) || completedPlan!.activities[completedPlan!.activities.length - 1];
  const planAfterSkip = preparationPlanService.skipActivity(firstPlan.id, skipTargetAct.id);
  const skippedAct = planAfterSkip?.activities.find(a => a.id === skipTargetAct.id);

  check("Skipped activity marked skipped", skippedAct?.skipped === true && skippedAct?.status === "SKIPPED", `Skipped: ${skippedAct?.skipped}, Status: ${skippedAct?.status}`);
  check("Skipped activity is NOT marked completed (distinguishable)", skippedAct?.completed === false, "Completed flag is FALSE");

  // 7. Multi-Plan & User Isolation
  console.log("\n--- TEST SUITE 7: Account Data Isolation ---");
  authService.logout();
  const regResult = authService.register({
    name: "Priya Nair",
    email: "priya.nair@example.com",
    password: "Password123!",
    college: "National Institute of Technology",
    education: "B.Tech",
    branch: "Computer Science",
  });
  check("New user registered successfully", regResult.success, `New User: ${regResult.user?.name} (${regResult.user?.id})`);

  const newUserPlans = preparationPlanService.getPlans();
  check("New user starts with zero plans or independent state", newUserPlans.length === 0, `New user plans count: ${newUserPlans.length}`);

  const createdNewPlan = preparationPlanService.createPlan({
    title: "Priya 7-Day Microsoft Sprint",
    targetCompany: "Microsoft",
    jobRole: "Azure Cloud Architect",
    totalDays: 7,
    dailyHours: 2,
    difficulty: "Intermediate",
    targetSkills: ["Azure", "Docker", "Kubernetes"],
  });
  check("New plan created for new user", !!createdNewPlan && createdNewPlan.userId === regResult.user?.id, `Created plan ID: ${createdNewPlan.id}, UserID: ${createdNewPlan.userId}`);

  // Switch back to demo user
  authService.logout();
  authService.loginAsDemo();
  const demoPlansAfter = preparationPlanService.getPlans();
  const hasPriyaPlan = demoPlansAfter.some(p => p.id === createdNewPlan.id);
  check("Demo user did NOT inherit new user plan (complete isolation)", !hasPriyaPlan, "Zero data cross-contamination");

  // Final summary
  console.log("\n================================================================================");
  const total = results.length;
  const passed = results.filter(r => r.passed).length;
  const failed = total - passed;
  console.log(`TOTAL TESTS: ${total} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log("================================================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
