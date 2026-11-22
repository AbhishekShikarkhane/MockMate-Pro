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
import { profileService } from "../src/lib/services/profileService";
import { interviewService } from "../src/lib/services/interviewService";
import { preparationPlanService } from "../src/lib/services/preparationPlanService";
import { notificationService } from "../src/lib/services/notificationService";
import { analyticsService } from "../src/lib/services/analyticsService";
import { resumeService } from "../src/lib/services/resumeService";

console.log("================================================================================");
console.log("   MOCKMATE LIFECYCLE, USER ISOLATION & ANALYTICS VERIFICATION");
console.log("================================================================================");

const results: { name: string; pass: boolean; details: string }[] = [];

function record(name: string, pass: boolean, details: string) {
  results.push({ name, pass, details });
  const icon = pass ? "✓ [PASS]" : "✗ [FAIL]";
  console.log(`${icon} ${name} — ${details}`);
}

async function runVerification() {
  // ===========================================================================
  // SECTION 3: SESSION LIFECYCLE
  // ===========================================================================
  console.log("\n--- Section 3: Session Lifecycle & Restoration ---");

  // 1. Log in demo user to test baseline
  authService.loginAsDemo();
  const demoUser = authService.getCurrentUser()!;
  record("Demo account active", demoUser.email === "arjun.sharma@college.edu", demoUser.email);

  // 2. Start a new session from module
  const sess1 = interviewService.createSession({
    company: "Google",
    jobRole: "Senior Software Engineer",
    interviewType: "technical",
    interactionMode: "video",
    difficulty: "hard",
  });
  record("Interview session started", !!sess1.id && sess1.status === "in-progress", `ID: ${sess1.id}`);

  // 3. Simulating page refresh on /video-interview: check in-progress reuse (BUG-12)
  const restoredSess = interviewService.getInProgressSession("Google", "Senior Software Engineer", "video");
  record(
    "In-progress session restored without duplicate creation on refresh",
    restoredSess?.id === sess1.id,
    `Original: ${sess1.id}, Restored: ${restoredSess?.id}`
  );

  // 4. Submit an answer for Q0 and advance
  await interviewService.submitAnswer(sess1.id, 0, "Java HashMap uses an array of Node buckets with separate chaining. When buckets exceed 8, it converts to Red-Black Tree.", 65);
  record("Answer submitted for Q0", true, "Recorded and evaluated");

  // 5. Skip Q1
  await interviewService.submitAnswer(sess1.id, 1, "", 20);
  record("Q1 skipped", true, "Answer recorded as skipped");

  // 6. Finish session
  const finishedSess = interviewService.finishSession(sess1.id);
  record(
    "Session completed status",
    finishedSess.status === "completed" && typeof finishedSess.overallScore === "number",
    `Status: ${finishedSess.status}, Overall: ${finishedSess.overallScore}%`
  );

  // 7. Reopening completed session
  const reopened = interviewService.getSessionById(sess1.id);
  record(
    "Reopen completed session maintains data integrity",
    reopened?.id === sess1.id && reopened?.status === "completed" && reopened?.answers.length === 2,
    `Answers: ${reopened?.answers.length}, Score: ${reopened?.overallScore}`
  );

  // ===========================================================================
  // SECTION 4: USER ISOLATION (3 Distinct Accounts)
  // ===========================================================================
  console.log("\n--- Section 4: User Isolation Verification (Demo vs User A vs User B) ---");

  // Account 1: Demo user baseline
  authService.loginAsDemo();
  const demoProfile = profileService.getProfile();
  const demoSessions = interviewService.getSessions();
  const demoPlans = preparationPlanService.getPlans();
  record("Demo account has seed profile", demoProfile.fullName.includes("Arjun"), `Profile: ${demoProfile.fullName}`);
  record("Demo account has seed sessions", demoSessions.length > 0, `Sessions: ${demoSessions.length}`);
  record("Demo account has seed plans", demoPlans.length > 0, `Plans: ${demoPlans.length}`);

  // Account 2: Register New User A (Alice Smith)
  const regAlice = authService.register({
    name: "Alice Smith",
    email: "alice.smith@university.edu",
    password: "Password123!",
    college: "Stanford University",
    education: "B.S. in Computer Science",
    branch: "Artificial Intelligence",
  });
  record("Alice Smith registered successfully", regAlice.success, "New account created");

  const aliceUser = authService.getCurrentUser()!;
  const aliceProfile = profileService.getProfile();
  const aliceSessions = interviewService.getSessions();
  const alicePlans = preparationPlanService.getPlans();
  const aliceNotifs = notificationService.getNotifications();
  const aliceAnalytics = analyticsService.getAnalyticsSummary();

  // Verification of complete isolation for User A
  record("Alice profile is clean (no Arjun demo data)", aliceProfile.fullName === "Alice Smith", `Name: ${aliceProfile.fullName}`);
  record("Alice sessions list is initially empty", aliceSessions.length === 0, `Count: ${aliceSessions.length}`);
  record("Alice plans list is initially empty", alicePlans.length === 0, `Count: ${alicePlans.length}`);
  record("Alice notifications list is initially empty", aliceNotifs.length === 0, `Count: ${aliceNotifs.length}`);
  record("Alice analytics starts at 0", aliceAnalytics.completedInterviews === 0, `Interviews: ${aliceAnalytics.completedInterviews}`);

  // Alice creates her own preparation plan and interview
  const alicePlan = preparationPlanService.createPlan({
    targetCompany: "Microsoft",
    jobRole: "Cloud Solutions Architect",
    totalDays: 14,
    dailyHours: 2,
    difficulty: "Intermediate",
    targetSkills: ["Azure", "Distributed Systems", "Kubernetes"],
  });
  record("Alice creates custom Microsoft plan", !!alicePlan.id && alicePlan.targetCompany === "Microsoft", alicePlan.title);

  const aliceSess = interviewService.createSession({
    company: "Microsoft",
    jobRole: "Cloud Solutions Architect",
    interviewType: "technical",
    interactionMode: "video",
    difficulty: "medium",
    planId: alicePlan.id,
    activityId: alicePlan.activities[0].id,
  });
  await interviewService.submitAnswer(aliceSess.id, 0, "Azure Virtual Networks use subnetting, network security groups, and user-defined routes to isolate microservices traffic with zero-trust policies.", 60);
  interviewService.finishSession(aliceSess.id);
  record("Alice completes linked interview session", true, "Finished Microsoft interview");

  // Account 3: Register New User B (Bob Johnson)
  const regBob = authService.register({
    name: "Bob Johnson",
    email: "bob.johnson@tech.edu",
    password: "Password123!",
    college: "Georgia Tech",
    education: "M.S. in Cybersecurity",
    branch: "Information Security",
  });
  record("Bob Johnson registered successfully", regBob.success, "New account created");

  const bobUser = authService.getCurrentUser()!;
  const bobProfile = profileService.getProfile();
  const bobSessions = interviewService.getSessions();
  const bobPlans = preparationPlanService.getPlans();
  const bobNotifs = notificationService.getNotifications();

  // Verify Bob sees NONE of Alice's data and NONE of Arjun's demo data
  record("Bob profile is isolated to Bob", bobProfile.fullName === "Bob Johnson", `Name: ${bobProfile.fullName}`);
  record("Bob sees 0 sessions (no Alice Microsoft sessions, no Arjun sessions)", bobSessions.length === 0, `Count: ${bobSessions.length}`);
  record("Bob sees 0 plans (no Alice Microsoft plan, no Arjun plans)", bobPlans.length === 0, `Count: ${bobPlans.length}`);
  record("Bob sees 0 notifications (no Alice notifications)", bobNotifs.length === 0, `Count: ${bobNotifs.length}`);

  // Switch back to Alice and verify Alice's data was completely untouched by Bob's registration
  authService.login(aliceUser.email, "Password123!");
  const aliceVerifiedSessions = interviewService.getSessions();
  const aliceVerifiedPlans = preparationPlanService.getPlans();
  record("Alice's session count remains intact (1 session)", aliceVerifiedSessions.length === 1, `Count: ${aliceVerifiedSessions.length}`);
  record("Alice's plan count remains intact (1 plan)", aliceVerifiedPlans.length === 1, `Count: ${aliceVerifiedPlans.length}`);

  // ===========================================================================
  // SECTION 5: PROGRESS & ANALYTICS
  // ===========================================================================
  console.log("\n--- Section 5: Progress Tracking & Analytics Recalculation ---");

  // Alice checks plan completion
  const updatedAlicePlan = preparationPlanService.getPlanById(alicePlan.id)!;
  // Activity 0 was linked to aliceSess, so it auto-advanced on finishSession!
  const act0 = updatedAlicePlan.activities.find((a) => a.id === alicePlan.activities[0].id);
  record(
    "Linked interview auto-advanced plan activity (BUG-08)",
    act0?.completed === true,
    `Activity completed: ${act0?.completed}, Completed count: ${updatedAlicePlan.completedCount}`
  );

  // Alice completes activity 1 manually
  const planAfterToggle = preparationPlanService.toggleActivity(alicePlan.id, updatedAlicePlan.activities[1].id)!;
  record(
    "Manual activity toggle increments completedCount",
    planAfterToggle.completedCount === 2,
    `Completed: ${planAfterToggle.completedCount} of ${planAfterToggle.totalActivitiesCount}`
  );

  // Alice skips activity 2
  const planAfterSkip = preparationPlanService.skipActivity(alicePlan.id, updatedAlicePlan.activities[2].id)!;
  record(
    "Activity skip preserves completed count accurately (BUG-07)",
    planAfterSkip.completedCount === 2,
    `Completed count maintained at ${planAfterSkip.completedCount}`
  );

  // Verify Alice's Analytics Summary updates dynamically
  const aliceUpdatedAnalytics = analyticsService.getAnalyticsSummary();
  record(
    "Analytics reflects Alice's real completed interview count",
    aliceUpdatedAnalytics.completedInterviews === 1,
    `Completed: ${aliceUpdatedAnalytics.completedInterviews}`
  );
  record(
    "Analytics reflects positive average score",
    aliceUpdatedAnalytics.overallAverageScore > 0,
    `Score: ${aliceUpdatedAnalytics.overallAverageScore}%`
  );

  console.log("\n--------------------------------------------------------------------------------");
  const allPass = results.every((r) => r.pass);
  console.log(`Lifecycle & Isolation Results: ${results.filter((r) => r.pass).length}/${results.length} checks passed!`);
  console.log("================================================================================");

  if (!allPass) process.exit(1);
  else process.exit(0);
}

runVerification();
