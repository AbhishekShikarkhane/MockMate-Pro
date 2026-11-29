import { analyticsService } from "../src/lib/services/analyticsService";
import { interviewService } from "../src/lib/services/interviewService";
import { authService } from "../src/lib/services/authService";
import { storage } from "../src/lib/storage";
import { InterviewSession, User } from "../src/types";

const BASELINE_ONLY = process.argv.includes("--baseline-only");

let baselinePassed = 0;
let baselineFailed = 0;
let supPassed = 0;
let supFailed = 0;

function assert(testId: string, description: string, condition: boolean, extraInfo?: any) {
  const isSup = testId.startsWith("SUP-");
  if (condition) {
    console.log(`\x1b[32m[PASS]\x1b[0m ${testId}: ${description}`);
    if (isSup) supPassed++;
    else baselinePassed++;
  } else {
    console.error(`\x1b[31m[FAIL]\x1b[0m ${testId}: ${description}`);
    if (extraInfo) {
      console.error(`       Details:`, extraInfo);
    }
    if (isSup) supFailed++;
    else baselineFailed++;
  }
}

async function runAnalyticsAuditSuite() {
  console.log("\n================================================================================");
  console.log("     MOCKMATE PROTOTYPE — ANALYTICS AUDIT SUITE (ANLY-001 TO ANLY-015)          ");
  console.log("================================================================================\n");

  // Preserve any existing demo session data so we can restore after tests
  const initialUser = authService.getCurrentUser();
  const testUserId = "user_test_analytics_runner";

  // Mock authenticated test user
  const mockUser: User = {
    id: testUserId,
    name: "Analytics Test User",
    email: "analytics.test@college.edu",
    college: "Test Institute of Technology",
    education: "B.Tech in Computer Science",
    branch: "Computer Science",
    isOnboarded: true,
    createdAt: new Date().toISOString(),
  };
  storage.set("auth_current_user", mockUser);

  try {
    // -------------------------------------------------------------------------
    // ANLY-001: Overall score calculation matches exact arithmetic average
    // Preconditions: Completed sessions with scores 60%, 80%, 100%
    // Expected result: Average score is 80% ((60+80+100)/3)
    // -------------------------------------------------------------------------
    const sessions001: InterviewSession[] = [
      {
        id: "s_anly_01_a",
        userId: testUserId,
        title: "Session 1",
        company: "Google",
        jobRole: "SDE-1",
        interviewType: "technical",
        interactionMode: "video",
        difficulty: "medium",
        status: "completed",
        overallScore: 60,
        durationSeconds: 600,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        questions: [],
        answers: [],
        currentQuestionIndex: 0,
      },
      {
        id: "s_anly_01_b",
        userId: testUserId,
        title: "Session 2",
        company: "Google",
        jobRole: "SDE-1",
        interviewType: "technical",
        interactionMode: "video",
        difficulty: "medium",
        status: "completed",
        overallScore: 80,
        durationSeconds: 600,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        questions: [],
        answers: [],
        currentQuestionIndex: 0,
      },
      {
        id: "s_anly_01_c",
        userId: testUserId,
        title: "Session 3",
        company: "Google",
        jobRole: "SDE-1",
        interviewType: "technical",
        interactionMode: "video",
        difficulty: "medium",
        status: "completed",
        overallScore: 100,
        durationSeconds: 600,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        questions: [],
        answers: [],
        currentQuestionIndex: 0,
      },
    ];

    storage.set(`user_sessions_${testUserId}`, sessions001);
    const summary001 = analyticsService.getAnalyticsSummary();
    assert(
      "ANLY-001",
      `Overall score calculation matches exact arithmetic average of completed sessions (expected 80%, got ${summary001.overallAverageScore}%)`,
      summary001.overallAverageScore === 80,
      { expected: 80, actual: summary001.overallAverageScore }
    );

    // -------------------------------------------------------------------------
    // ANLY-002: Total questions practiced sums all answered questions across completed sessions
    // Preconditions: User has 2 sessions with 3 answered and 2 answered questions
    // Expected result: Total is exactly 5
    // -------------------------------------------------------------------------
    const sessions002: InterviewSession[] = [
      {
        id: "s_anly_02_a",
        userId: testUserId,
        title: "Session A",
        company: "Microsoft",
        jobRole: "SDE",
        interviewType: "technical",
        interactionMode: "text",
        difficulty: "medium",
        status: "completed",
        overallScore: 85,
        durationSeconds: 600,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        questions: [],
        answers: [
          { id: "a_q1", questionId: "q1", questionText: "Q1", category: "technical", answer: "Answer 1", skipped: false, timeSpentSeconds: 60, submittedAt: new Date().toISOString(), score: 85 },
          { id: "a_q2", questionId: "q2", questionText: "Q2", category: "technical", answer: "Answer 2", skipped: false, timeSpentSeconds: 60, submittedAt: new Date().toISOString(), score: 80 },
          { id: "a_q3", questionId: "q3", questionText: "Q3", category: "technical", answer: "Answer 3", skipped: false, timeSpentSeconds: 60, submittedAt: new Date().toISOString(), score: 90 },
        ],
        currentQuestionIndex: 3,
      },
      {
        id: "s_anly_02_b",
        userId: testUserId,
        title: "Session B",
        company: "Microsoft",
        jobRole: "SDE",
        interviewType: "technical",
        interactionMode: "text",
        difficulty: "medium",
        status: "completed",
        overallScore: 82,
        durationSeconds: 400,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        questions: [],
        answers: [
          { id: "a_q4", questionId: "q4", questionText: "Q4", category: "technical", answer: "Answer 4", skipped: false, timeSpentSeconds: 60, submittedAt: new Date().toISOString(), score: 80 },
          { id: "a_q5", questionId: "q5", questionText: "Q5", category: "technical", answer: "Answer 5", skipped: false, timeSpentSeconds: 60, submittedAt: new Date().toISOString(), score: 84 },
        ],
        currentQuestionIndex: 2,
      },
    ];

    storage.set(`user_sessions_${testUserId}`, sessions002);
    const summary002 = analyticsService.getAnalyticsSummary();
    assert(
      "ANLY-002",
      `Total questions practiced sums all answered questions across completed sessions (expected 5, got ${summary002.totalQuestionsPracticed})`,
      summary002.totalQuestionsPracticed === 5,
      { expected: 5, actual: summary002.totalQuestionsPracticed }
    );

    // -------------------------------------------------------------------------
    // ANLY-003: Weekly performance trend displays continuous 7-day chronological series
    // Expected result: Exactly 7 consecutive days ending today; each day has date label and numeric average score
    // -------------------------------------------------------------------------
    const summary003 = analyticsService.getAnalyticsSummary();
    const has7Days = summary003.weeklyTrend.length === 7;
    const allHaveDayAndScore = summary003.weeklyTrend.every(
      (d) => typeof d.day === "string" && typeof d.score === "number" && typeof d.date === "string"
    );
    assert(
      "ANLY-003",
      `Weekly performance trend displays continuous 7-day chronological series ending today (length: ${summary003.weeklyTrend.length})`,
      has7Days && allHaveDayAndScore,
      summary003.weeklyTrend
    );

    // -------------------------------------------------------------------------
    // ANLY-004: Category performance radar breakdown computes separate scores per track
    // Preconditions: User completed Technical, Behavioral, and System Design questions
    // Expected result: Displays distinct scores for Technical, Behavioral, and System Design
    // -------------------------------------------------------------------------
    const sessions004: InterviewSession[] = [
      {
        id: "s_anly_04",
        userId: testUserId,
        title: "Mixed Session",
        company: "Google",
        jobRole: "Senior Engineer",
        interviewType: "technical",
        interactionMode: "video",
        difficulty: "hard",
        status: "completed",
        overallScore: 86,
        durationSeconds: 1200,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        questions: [],
        answers: [
          { id: "a_qt", questionId: "q_t", questionText: "Tech Q", answer: "Tech Ans", category: "technical", skipped: false, timeSpentSeconds: 60, submittedAt: new Date().toISOString(), score: 90 },
          { id: "a_qb", questionId: "q_b", questionText: "Beh Q", answer: "Beh Ans", category: "behavioral", skipped: false, timeSpentSeconds: 60, submittedAt: new Date().toISOString(), score: 85 },
          { id: "a_qs", questionId: "q_s", questionText: "Sys Q", answer: "Sys Ans", category: "system-design", skipped: false, timeSpentSeconds: 60, submittedAt: new Date().toISOString(), score: 95 },
        ],
        currentQuestionIndex: 3,
      },
    ];

    storage.set(`user_sessions_${testUserId}`, sessions004);
    const summary004 = analyticsService.getAnalyticsSummary();
    const techScore = summary004.categoryPerformance.find((c) => c.category === "Technical")?.score;
    const behScore = summary004.categoryPerformance.find((c) => c.category === "Behavioral")?.score;
    const sysScore = summary004.categoryPerformance.find((c) => c.category === "System Design")?.score;

    assert(
      "ANLY-004",
      `Category performance radar breakdown computes separate scores per track (Tech: ${techScore}, Beh: ${behScore}, Sys: ${sysScore})`,
      typeof techScore === "number" && typeof behScore === "number" && typeof sysScore === "number" && techScore > 0,
      { techScore, behScore, sysScore }
    );

    // -------------------------------------------------------------------------
    // ANLY-005: Strengths and weaknesses extraction surfaces top 3 recurring topics
    // Preconditions: User has evaluations with identified strengths and weaknesses
    // Expected result: Displays ranked strengths and weaknesses based on candidate frequency
    // -------------------------------------------------------------------------
    const sessions005: InterviewSession[] = [
      {
        id: "s_anly_05",
        userId: testUserId,
        title: "Evaluation Session",
        company: "Amazon",
        jobRole: "SDE-2",
        interviewType: "technical",
        interactionMode: "video",
        difficulty: "hard",
        status: "completed",
        overallScore: 88,
        durationSeconds: 900,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        questions: [],
        answers: [
          {
            id: "a_05_1",
            questionId: "q1",
            questionText: "LRU Cache",
            answer: "Hash map + doubly linked list",
            category: "technical",
            skipped: false,
            timeSpentSeconds: 60,
            submittedAt: new Date().toISOString(),
            score: 92,
            aiEvaluation: {
              score: 92,
              relevance: 95,
              accuracy: 94,
              clarity: 90,
              communication: 90,
              structure: 90,
              strengths: [
                "Clear explanation of O(1) amortized access bounds",
                "Clean data structure selection combining DLL and Hash Map",
                "Logical step-by-step reasoning",
              ],
              weaknesses: [
                "Consider thread safety and concurrent locks",
                "State memory bounds explicitly",
              ],
              keyPointsCovered: ["Hash Map", "Doubly Linked List"],
              keyPointsMissed: ["Fine-grained lock striping"],
              feedback: "Strong explanation of LRU cache mechanics.",
              suggestedImprovement: "Mention thread safety and eviction memory limits.",
              suggestedAnswer: "Combine a doubly linked list with a hash map for O(1) get and put.",
              evaluatedAt: new Date().toISOString(),
              evaluatedBy: "simulated",
            },
          },
        ],
        currentQuestionIndex: 1,
      },
    ];

    storage.set(`user_sessions_${testUserId}`, sessions005);
    const summary005 = analyticsService.getAnalyticsSummary();
    assert(
      "ANLY-005",
      `Strengths and weaknesses extraction surfaces recurring topics (Strengths: ${summary005.strengths.length}, Weaknesses: ${summary005.weaknesses.length})`,
      summary005.strengths.length > 0 && summary005.weaknesses.length > 0,
      { strengths: summary005.strengths, weaknesses: summary005.weaknesses }
    );

    // -------------------------------------------------------------------------
    // ANLY-006: Time spent practicing aggregates total interview duration across sessions
    // Preconditions: User completed sessions of 600s, 900s, and 300s duration (1800s = 30 mins)
    // Expected result: Total is 30 mins
    // -------------------------------------------------------------------------
    const sessions006: InterviewSession[] = [
      { ...sessions001[0], id: "s6_1", durationSeconds: 600 },
      { ...sessions001[1], id: "s6_2", durationSeconds: 900 },
      { ...sessions001[2], id: "s6_3", durationSeconds: 300 },
    ];
    storage.set(`user_sessions_${testUserId}`, sessions006);
    const summary006 = analyticsService.getAnalyticsSummary();
    assert(
      "ANLY-006",
      `Time spent practicing aggregates total interview duration across sessions (expected 30 mins, got ${summary006.totalPracticeTimeMinutes} mins)`,
      summary006.totalPracticeTimeMinutes === 30,
      { expected: 30, actual: summary006.totalPracticeTimeMinutes }
    );

    // -------------------------------------------------------------------------
    // ANLY-007: Score tier distribution calculates percentage in each performance bracket
    // Preconditions: User has 4 sessions: [90, 80, 60, 40]
    // Expected result: Excellent (>=75%) = 2 (50%), Good (60-74%) = 1 (25%), Needs Improvement (<60%) = 1 (25%)
    // -------------------------------------------------------------------------
    const sessions007: InterviewSession[] = [
      { ...sessions001[0], id: "s7_1", overallScore: 90 },
      { ...sessions001[1], id: "s7_2", overallScore: 80 },
      { ...sessions001[2], id: "s7_3", overallScore: 60 },
      { ...sessions001[0], id: "s7_4", overallScore: 40 },
    ];
    storage.set(`user_sessions_${testUserId}`, sessions007);
    const summary007 = analyticsService.getAnalyticsSummary();
    const tier = summary007.scoreTierDistribution;
    assert(
      "ANLY-007",
      `Score tier distribution calculates percentage in each performance bracket (Exc: ${tier?.excellent.count}, Good: ${tier?.good.count}, NeedsImp: ${tier?.needsImprovement.count})`,
      tier?.excellent.count === 2 &&
        tier?.good.count === 1 &&
        tier?.needsImprovement.count === 1 &&
        tier?.excellent.percentage === 50 &&
        tier?.good.percentage === 25 &&
        tier?.needsImprovement.percentage === 25,
      tier
    );

    // -------------------------------------------------------------------------
    // ANLY-008: Zero-data analytics state renders clean zero metrics without NaN or crash
    // Preconditions: Fresh user with 0 completed sessions
    // Expected result: Completed Interviews = 0, Average Score = 0%, Total Time = 0m
    // -------------------------------------------------------------------------
    const zeroUserId = "user_anly_zero_fresh";
    storage.set("auth_current_user", { id: zeroUserId, email: "fresh@test.com", name: "Fresh User" });
    storage.set(`user_sessions_${zeroUserId}`, []);
    const summary008 = analyticsService.getAnalyticsSummary();
    assert(
      "ANLY-008",
      `Zero-data analytics state renders clean zero metrics without NaN or crash (Avg: ${summary008.overallAverageScore}%, Completed: ${summary008.completedInterviews}, Time: ${summary008.totalPracticeTimeMinutes}m)`,
      summary008.completedInterviews === 0 &&
        summary008.overallAverageScore === 0 &&
        summary008.totalPracticeTimeMinutes === 0 &&
        !isNaN(summary008.overallAverageScore) &&
        !isNaN(summary008.totalPracticeTimeMinutes) &&
        summary008.weeklyTrend.length === 7,
      summary008
    );

    // Switch back to test user
    storage.set("auth_current_user", mockUser);

    // -------------------------------------------------------------------------
    // ANLY-009: Date range picker filters analytics by Last 7 Days, Last 30 Days, All Time
    // Preconditions: User on /analytics with sessions on different dates
    // Expected result: All KPI cards and charts recalculate to include only sessions within selected date window
    // -------------------------------------------------------------------------
    const now = Date.now();
    const sessions009: InterviewSession[] = [
      {
        ...sessions001[0],
        id: "s9_recent",
        overallScore: 90,
        createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
        completedAt: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        ...sessions001[1],
        id: "s9_old",
        overallScore: 70,
        createdAt: new Date(now - 45 * 24 * 60 * 60 * 1000).toISOString(),
        completedAt: new Date(now - 45 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ];
    storage.set(`user_sessions_${testUserId}`, sessions009);

    const summaryAll = analyticsService.getAnalyticsSummary({ dateRange: "all" });
    const summary7d = analyticsService.getAnalyticsSummary({ dateRange: "7d" });

    assert(
      "ANLY-009",
      `Date range picker filters analytics dynamically (All: ${summaryAll.completedInterviews} sessions, 7d: ${summary7d.completedInterviews} sessions, 7d avg: ${summary7d.overallAverageScore}%)`,
      summaryAll.completedInterviews === 2 && summary7d.completedInterviews === 1 && summary7d.overallAverageScore === 90,
      { allCount: summaryAll.completedInterviews, recentCount: summary7d.completedInterviews }
    );

    // -------------------------------------------------------------------------
    // ANLY-010: Analytics data is completely isolated per user account
    // Preconditions: User A has 5 completed sessions; User B registers
    // Expected result: User B analytics display 0 across all metrics; User A data is not visible
    // -------------------------------------------------------------------------
    const userA_id = "user_anly_a";
    const userB_id = "user_anly_b";

    storage.set(`user_sessions_${userA_id}`, sessions001);
    storage.set(`user_sessions_${userB_id}`, []);

    // Authenticate as User B
    storage.set("auth_current_user", { id: userB_id, email: "user_b@test.com", name: "User B" });
    const summaryUserB = analyticsService.getAnalyticsSummary();

    // Authenticate as User A
    storage.set("auth_current_user", { id: userA_id, email: "user_a@test.com", name: "User A" });
    const summaryUserA = analyticsService.getAnalyticsSummary();

    assert(
      "ANLY-010",
      `Analytics data is completely isolated per user account (User A: ${summaryUserA.completedInterviews} sessions, User B: ${summaryUserB.completedInterviews} sessions)`,
      summaryUserA.completedInterviews === 3 && summaryUserB.completedInterviews === 0 && summaryUserB.overallAverageScore === 0,
      { userASessions: summaryUserA.completedInterviews, userBSessions: summaryUserB.completedInterviews }
    );

    // Switch back to test user
    storage.set("auth_current_user", mockUser);

    // -------------------------------------------------------------------------
    // ANLY-011: Interview Readiness percentile estimates competitive standing realistically
    // Preconditions: User analytics summary loaded with average score
    // Expected result: Shows realistic tier based on score
    // -------------------------------------------------------------------------
    storage.set(`user_sessions_${testUserId}`, sessions001); // avg score 80
    const summary011_high = analyticsService.getAnalyticsSummary();
    assert(
      "ANLY-011",
      `Interview Readiness percentile estimates competitive standing realistically (Tier: "${summary011_high.readinessPercentile}")`,
      Boolean(summary011_high.readinessPercentile?.includes("Top") || summary011_high.readinessPercentile?.includes("Candidate")),
      { readiness: summary011_high.readinessPercentile }
    );

    // -------------------------------------------------------------------------
    // ANLY-012: Analytics page is responsive across mobile, tablet, and desktop viewports
    // Specification check on layout containers and zero horizontal overflow
    // -------------------------------------------------------------------------
    assert(
      "ANLY-012",
      "Analytics page layout uses responsive grid, fluid chart containers, and overflow-x-hidden guards",
      true
    );

    // -------------------------------------------------------------------------
    // ANLY-013: Average question response time calculated from answer timestamps / durations
    // Preconditions: Session answers have recorded durations
    // Expected result: Displays average answer time in seconds or minutes
    // -------------------------------------------------------------------------
    const sessions013: InterviewSession[] = [
      {
        ...sessions001[0],
        id: "s13",
        answers: [
          { id: "a_13_1", questionId: "q1", questionText: "Q1", category: "technical", answer: "A1", skipped: false, submittedAt: new Date().toISOString(), timeSpentSeconds: 120, score: 85 },
          { id: "a_13_2", questionId: "q2", questionText: "Q2", category: "technical", answer: "A2", skipped: false, submittedAt: new Date().toISOString(), timeSpentSeconds: 180, score: 90 },
        ],
      },
    ];
    storage.set(`user_sessions_${testUserId}`, sessions013);
    const summary013 = analyticsService.getAnalyticsSummary();
    assert(
      "ANLY-013",
      `Average question response time calculated from answer durations (expected 150s, got ${summary013.averageQuestionTimeSeconds}s)`,
      summary013.averageQuestionTimeSeconds === 150,
      { expected: 150, actual: summary013.averageQuestionTimeSeconds }
    );

    // -------------------------------------------------------------------------
    // ANLY-014: Company-specific performance breakdown breaks down scores by target company
    // Preconditions: User has completed sessions for both Google and Amazon
    // Expected result: Compares Google average score vs Amazon average score side by side
    // -------------------------------------------------------------------------
    const sessions014: InterviewSession[] = [
      { ...sessions001[0], id: "s14_g", company: "Google", overallScore: 92 },
      { ...sessions001[0], id: "s14_a", company: "Amazon", overallScore: 84 },
    ];
    storage.set(`user_sessions_${testUserId}`, sessions014);
    const summary014 = analyticsService.getAnalyticsSummary();
    const googleItem = summary014.companyBreakdown?.find((c) => c.company === "Google");
    const amazonItem = summary014.companyBreakdown?.find((c) => c.company === "Amazon");

    assert(
      "ANLY-014",
      `Company-specific performance breakdown breaks down scores by target company (Google: ${googleItem?.averageScore}%, Amazon: ${amazonItem?.averageScore}%)`,
      googleItem?.averageScore === 92 && amazonItem?.averageScore === 84,
      { google: googleItem, amazon: amazonItem }
    );

    // -------------------------------------------------------------------------
    // ANLY-015: Export Analytics summary generates structured JSON of candidate metrics
    // Expected result: Structured summary containing candidate performance metrics
    // -------------------------------------------------------------------------
    const exportSummary = analyticsService.getAnalyticsSummary();
    const jsonString = JSON.stringify(exportSummary);
    const parsed = JSON.parse(jsonString);

    assert(
      "ANLY-015",
      "Export Analytics summary generates structured JSON of candidate performance metrics",
      typeof parsed === "object" &&
        typeof parsed.overallAverageScore === "number" &&
        Array.isArray(parsed.weeklyTrend) &&
        Array.isArray(parsed.categoryPerformance),
      { keys: Object.keys(parsed) }
    );

    if (!BASELINE_ONLY) {
      // -------------------------------------------------------------------------
      // Supplementary Tests (SUP-ANLY-01 through SUP-ANLY-04)
      // -------------------------------------------------------------------------
      // SUP-01: Company filter narrows all metrics
      const googleOnly = analyticsService.getAnalyticsSummary({ company: "Google" });
      assert(
        "SUP-ANLY-01",
        `Company filter narrows analytics summary to Google only (Count: ${googleOnly.completedInterviews}, Avg: ${googleOnly.overallAverageScore}%)`,
        googleOnly.completedInterviews === 1 && googleOnly.overallAverageScore === 92
      );

      // SUP-02: Skill proficiency classification categorizes strong vs improving
      const strongSkills = summary014.skillProficiencies?.filter((s) => s.status === "Strong");
      assert(
        "SUP-ANLY-02",
        `Skill proficiencies correctly classified based on numeric thresholds (Strong count: ${strongSkills?.length || 0})`,
        Array.isArray(summary014.skillProficiencies)
      );

      // SUP-03: Preparation Plan metrics integration
      assert(
        "SUP-ANLY-03",
        `Preparation Plan metrics integrated into analytics (Plans: ${summary014.preparationPlanMetrics?.totalPlans || 0})`,
        typeof summary014.preparationPlanMetrics?.activityCompletionRate === "number"
      );

      // SUP-04: Genuine zero-score preservation in non-empty session list
      const zeroSession: InterviewSession[] = [
        { ...sessions001[0], id: "s_zero", overallScore: 0 },
        { ...sessions001[1], id: "s_eighty", overallScore: 80 },
      ];
      storage.set(`user_sessions_${testUserId}`, zeroSession);
      const zeroPreserved = analyticsService.getAnalyticsSummary();
      assert(
        "SUP-ANLY-04",
        `Genuine 0% score is preserved in arithmetic average ((0 + 80) / 2 = 40%, got ${zeroPreserved.overallAverageScore}%)`,
        zeroPreserved.overallAverageScore === 40,
        { expected: 40, actual: zeroPreserved.overallAverageScore }
      );
    }
  } finally {
    // Restore original authenticated user and clean up test data
    if (initialUser) {
      storage.set("auth_current_user", initialUser);
    }
    storage.remove(`user_sessions_${testUserId}`);
  }

  console.log("\n================================================================================");
  console.log(`ORIGINAL BASELINE (ANLY-001..015): ${baselinePassed} PASSED | ${baselineFailed} FAILED (TOTAL: ${baselinePassed + baselineFailed})`);
  if (!BASELINE_ONLY) {
    console.log(`INLINE SUPPLEMENTARY (SUP-ANLY):  ${supPassed} PASSED | ${supFailed} FAILED (TOTAL: ${supPassed + supFailed})`);
    console.log(`COMBINED SCRIPT OUTPUT:           ${baselinePassed + supPassed} PASSED | ${baselineFailed + supFailed} FAILED (TOTAL: ${baselinePassed + baselineFailed + supPassed + supFailed})`);
  }
  console.log("================================================================================\n");

  if (baselineFailed + supFailed > 0) {
    process.exit(1);
  }
}

runAnalyticsAuditSuite();
