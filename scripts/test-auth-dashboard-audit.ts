/**
 * Automated Verification Suite for Authentication & Dashboard Module
 * Verifies validation, secure password hashing, session guarding, data isolation, and statistics accuracy.
 */

import { authService, hashPassword } from "../src/lib/services/authService";
import { interviewService } from "../src/lib/services/interviewService";
import { preparationPlanService } from "../src/lib/services/preparationPlanService";
import { analyticsService } from "../src/lib/services/analyticsService";
import { profileService } from "../src/lib/services/profileService";
import { resumeService } from "../src/lib/services/resumeService";
import { notificationService } from "../src/lib/services/notificationService";
import { validateRegistration, validateLogin } from "../src/lib/validation";

interface TestResult {
  id: string;
  area: string;
  scenario: string;
  expected: string;
  actual: string;
  passed: boolean;
}

const results: TestResult[] = [];

function assert(id: string, area: string, scenario: string, expected: string, actual: string, condition: boolean) {
  results.push({
    id,
    area,
    scenario,
    expected,
    actual,
    passed: condition,
  });
  console.log(`${condition ? "✓" : "✗"} [${id}] ${area}: ${scenario} -> ${actual}`);
}

async function runAudit() {
  console.log("=== MOCKMATE AUTHENTICATION & DASHBOARD VERIFICATION SUITE ===\n");

  // -------------------------------------------------------------------------
  // 1. REGISTRATION VALIDATION
  // -------------------------------------------------------------------------
  const emptyVal = validateRegistration({ name: "", email: "", password: "", college: "" });
  assert(
    "REG-01",
    "Registration",
    "Empty fields rejection",
    "Validation fails with field-specific errors",
    emptyVal.isValid ? "Failed (accepted empty)" : `Passed (caught ${Object.keys(emptyVal.errors).length} errors)`,
    !emptyVal.isValid && !!emptyVal.errors.name && !!emptyVal.errors.email && !!emptyVal.errors.password && !!emptyVal.errors.college
  );

  const invalidEmailVal = validateRegistration({
    name: "Valid Candidate",
    email: "not-an-email",
    password: "Password123!",
    college: "NIT Surathkal",
  });
  assert(
    "REG-02",
    "Registration",
    "Invalid email format rejection",
    "Email validation error produced",
    invalidEmailVal.isValid ? "Failed (accepted bad email)" : `Passed: ${invalidEmailVal.errors.email}`,
    !invalidEmailVal.isValid && !!invalidEmailVal.errors.email
  );

  const shortPassVal = validateRegistration({
    name: "Valid Candidate",
    email: "student@college.edu",
    password: "123",
    confirmPassword: "123",
    college: "NIT Surathkal",
  });
  assert(
    "REG-03",
    "Registration",
    "Short password (< 6 chars) rejection",
    "Password error produced",
    shortPassVal.isValid ? "Failed (accepted short password)" : `Passed: ${shortPassVal.errors.password}`,
    !shortPassVal.isValid && !!shortPassVal.errors.password
  );

  const mismatchPassVal = validateRegistration({
    name: "Valid Candidate",
    email: "student@college.edu",
    password: "Password123!",
    confirmPassword: "DifferentPassword456!",
    college: "NIT Surathkal",
  });
  assert(
    "REG-04",
    "Registration",
    "Password and confirm password mismatch rejection",
    "Mismatch error produced",
    mismatchPassVal.isValid ? "Failed (accepted mismatch)" : `Passed: ${mismatchPassVal.errors.confirmPassword}`,
    !mismatchPassVal.isValid && !!mismatchPassVal.errors.confirmPassword
  );

  // -------------------------------------------------------------------------
  // 2. ACCOUNT CREATION & PASSWORD SECURITY
  // -------------------------------------------------------------------------
  const userAEmail = `audit_user_a_${Date.now()}@college.edu`;
  const regResA = authService.register({
    name: "Alice Engineer",
    email: userAEmail,
    password: "SecurePassword123!",
    confirmPassword: "SecurePassword123!",
    college: "IIT Bombay",
    education: "B.Tech Computer Science",
    branch: "Computer Science",
  });

  assert(
    "REG-05",
    "Registration",
    "Valid account creation succeeds",
    "Account created and session initialized",
    regResA.success ? `Created user ${regResA.user?.id}` : `Failed: ${regResA.error}`,
    regResA.success && !!regResA.user
  );

  const duplicateReg = authService.register({
    name: "Alice Clone",
    email: userAEmail,
    password: "SecurePassword123!",
    college: "IIT Bombay",
  });
  assert(
    "REG-06",
    "Registration",
    "Duplicate email registration rejection",
    "Duplicate error returned",
    duplicateReg.success ? "Failed (allowed duplicate)" : `Passed: ${duplicateReg.error}`,
    !duplicateReg.success
  );

  // Password hashing check: never store plaintext
  const registeredUsers = authService.getRegisteredUsers();
  const aliceRecord = registeredUsers.find((u) => u.email === userAEmail);
  const isPlaintextStored = (aliceRecord as any)?.password === "SecurePassword123!";
  const hasSecureHash = !!aliceRecord?.passwordHash && aliceRecord.passwordHash === hashPassword("SecurePassword123!");
  assert(
    "SEC-01",
    "Security",
    "No plaintext password stored in registry",
    "Password hashed with salt",
    hasSecureHash && !isPlaintextStored ? "Passed (secure hash verified)" : "Failed (plaintext detected or missing hash)",
    hasSecureHash && !isPlaintextStored
  );

  // -------------------------------------------------------------------------
  // 3. LOGIN & AUTHENTICATION
  // -------------------------------------------------------------------------
  const wrongPassLogin = authService.login(userAEmail, "WrongPassword999!");
  assert(
    "AUTH-01",
    "Login",
    "Incorrect password rejection",
    "Clear incorrect password error",
    wrongPassLogin.success ? "Failed (logged in with wrong pwd)" : `Passed: ${wrongPassLogin.error}`,
    !wrongPassLogin.success && (wrongPassLogin.error || "").toLowerCase().includes("incorrect password")
  );

  const unknownEmailLogin = authService.login("nonexistent_student_999@college.edu", "Password123!");
  assert(
    "AUTH-02",
    "Login",
    "Unregistered email rejection",
    "Account not found error",
    unknownEmailLogin.success ? "Failed (logged in nonexistent)" : `Passed: ${unknownEmailLogin.error}`,
    !unknownEmailLogin.success && (unknownEmailLogin.error || "").toLowerCase().includes("not found")
  );

  const correctLogin = authService.login(userAEmail, "SecurePassword123!");
  assert(
    "AUTH-03",
    "Login",
    "Correct credentials login succeeds",
    "Session authenticated",
    correctLogin.success ? `Authenticated as ${correctLogin.user?.name}` : `Failed: ${correctLogin.error}`,
    correctLogin.success && authService.isAuthenticated()
  );

  // -------------------------------------------------------------------------
  // 4. DATA ISOLATION (USER A vs USER B)
  // -------------------------------------------------------------------------
  // User A should start with completely EMPTY data
  const userASessions = interviewService.getSessions();
  const userAPlans = preparationPlanService.getPlans();
  const userAResumes = resumeService.getResumes();
  const userANotifs = notificationService.getNotifications();

  assert(
    "ISO-01",
    "Isolation",
    "New registered user A has isolated empty datasets",
    "0 sessions, 0 plans, 0 resumes, 0 notifs",
    `Sessions: ${userASessions.length}, Plans: ${userAPlans.length}, Resumes: ${userAResumes.length}`,
    userASessions.length === 0 && userAPlans.length === 0 && userAResumes.length === 0
  );

  // User A creates a session and a plan
  const planA = preparationPlanService.createPlan({
    targetCompany: "Google",
    jobRole: "Software Engineer",
    totalDays: 15,
    dailyHours: 2,
    difficulty: "Intermediate",
    targetSkills: ["Algorithms", "System Design"],
  });

  const sessionA = interviewService.createSession({
    company: "Google",
    jobRole: "Software Engineer",
    interviewType: "technical",
    interactionMode: "video",
    difficulty: "medium",
  });

  // Verify User A now has 1 plan and 1 session
  assert(
    "ISO-02",
    "Isolation",
    "User A records persisted in User A scope",
    "Plan and session stored",
    `Plans: ${preparationPlanService.getPlans().length}, Sessions: ${interviewService.getSessions().length}`,
    preparationPlanService.getPlans().length === 1 && interviewService.getSessions().length === 1
  );

  // Now logout User A
  authService.logout();
  assert(
    "SESS-01",
    "Session",
    "Logout clears active session",
    "isAuthenticated is false, currentUser is null",
    `isAuthenticated: ${authService.isAuthenticated()}, user: ${authService.getCurrentUser()}`,
    !authService.isAuthenticated() && authService.getCurrentUser() === null
  );

  // Register User B
  const userBEmail = `audit_user_b_${Date.now()}@college.edu`;
  const regResB = authService.register({
    name: "Bob Developer",
    email: userBEmail,
    password: "PasswordBob456!",
    college: "BITS Pilani",
  });

  assert(
    "ISO-03",
    "Isolation",
    "User B registers and authenticates",
    "Session active as User B",
    `Active user: ${authService.getCurrentUser()?.name}`,
    authService.getCurrentUser()?.name === "Bob Developer"
  );

  // Verify User B CANNOT see User A's data!
  const userBSessions = interviewService.getSessions();
  const userBPlans = preparationPlanService.getPlans();
  assert(
    "ISO-04",
    "Isolation",
    "User B CANNOT see User A plans or sessions",
    "User B plans: 0, sessions: 0",
    `User B plans: ${userBPlans.length}, sessions: ${userBSessions.length}`,
    userBPlans.length === 0 && userBSessions.length === 0
  );

  // -------------------------------------------------------------------------
  // 5. DASHBOARD STATISTICS ACCURACY (USER B ZERO-DATA STATE)
  // -------------------------------------------------------------------------
  const emptyAnalytics = analyticsService.getAnalyticsSummary();
  assert(
    "STAT-01",
    "Dashboard Stats",
    "Zero-data account shows exact 0 statistics",
    "0 interviews, 0 questions, 0% score",
    `Interviews: ${emptyAnalytics.completedInterviews}, Questions: ${emptyAnalytics.totalQuestionsPracticed}, Score: ${emptyAnalytics.overallAverageScore}%`,
    emptyAnalytics.completedInterviews === 0 &&
      emptyAnalytics.totalQuestionsPracticed === 0 &&
      emptyAnalytics.overallAverageScore === 0
  );

  assert(
    "STAT-02",
    "Dashboard Stats",
    "Zero-data weekly trend has 7 zero-score days",
    "7 days with score 0",
    `Days count: ${emptyAnalytics.weeklyTrend.length}, allZero: ${emptyAnalytics.weeklyTrend.every((d) => d.score === 0)}`,
    emptyAnalytics.weeklyTrend.length === 7 && emptyAnalytics.weeklyTrend.every((d) => d.score === 0)
  );

  // -------------------------------------------------------------------------
  // 6. POPULATED DATA ACCURACY (USER A RE-LOGIN)
  // -------------------------------------------------------------------------
  authService.login(userAEmail, "SecurePassword123!");
  assert(
    "ISO-05",
    "Isolation",
    "Re-login as User A restores User A records",
    "User A plan and session restored",
    `Plans: ${preparationPlanService.getPlans().length}, Sessions: ${interviewService.getSessions().length}`,
    preparationPlanService.getPlans().length === 1 && interviewService.getSessions().length === 1
  );

  // Complete User A's session with authentic answers
  sessionA.status = "completed";
  sessionA.overallScore = 85;
  sessionA.completedAt = new Date().toISOString();
  sessionA.answers = [
    {
      id: "ans_1",
      questionId: "q_1",
      questionText: "Explain HashMap collision resolution",
      category: "technical",
      answer: "In Java HashMap, collisions are handled via separate chaining with LinkedList and TreeMap red-black trees after threshold.",
      skipped: false,
      timeSpentSeconds: 60,
      score: 90,
      submittedAt: new Date().toISOString(),
    },
    {
      id: "ans_2",
      questionId: "q_2",
      questionText: "Explain LRU cache eviction",
      category: "technical",
      answer: "LRU cache combines a Doubly Linked List with a HashMap for O(1) get and put operations.",
      skipped: false,
      timeSpentSeconds: 60,
      score: 80,
      submittedAt: new Date().toISOString(),
    },
  ];

  // Save updated session
  const uKey = `user_sessions_${regResA.user!.id}`;
  const sList = interviewService.getSessions();
  const sIdx = sList.findIndex((s) => s.id === sessionA.id);
  if (sIdx >= 0) {
    sList[sIdx] = sessionA;
  } else {
    sList.push(sessionA);
  }
  const { storage } = await import("../src/lib/storage");
  storage.set(uKey, sList);

  const populatedAnalytics = analyticsService.getAnalyticsSummary();
  assert(
    "STAT-03",
    "Dashboard Stats",
    "Completed session updates dashboard stats accurately",
    "1 completed interview, 2 questions practiced, 85% average score",
    `Interviews: ${populatedAnalytics.completedInterviews}, Questions: ${populatedAnalytics.totalQuestionsPracticed}, Score: ${populatedAnalytics.overallAverageScore}%`,
    populatedAnalytics.completedInterviews === 1 &&
      populatedAnalytics.totalQuestionsPracticed === 2 &&
      populatedAnalytics.overallAverageScore === 85
  );

  // -------------------------------------------------------------------------
  // 7. DEMO 1-CLICK LOGIN RECOVERY
  // -------------------------------------------------------------------------
  authService.loginAsDemo();
  assert(
    "DEMO-01",
    "Demo Mode",
    "1-Click Demo account login succeeds",
    "Arjun Sharma demo session loaded",
    `Current user: ${authService.getCurrentUser()?.name}`,
    authService.getCurrentUser()?.name === "Arjun Sharma" && authService.isDemoUser()
  );

  console.log("\n=== AUDIT RESULTS SUMMARY ===");
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`Total tests: ${results.length} | Passed: ${passed} | Failed: ${failed}`);

  if (failed > 0) {
    process.exit(1);
  }
}

runAudit().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
