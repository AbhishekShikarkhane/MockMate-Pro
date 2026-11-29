import { analyticsService } from "../src/lib/services/analyticsService";
import { preparationPlanService } from "../src/lib/services/preparationPlanService";
import { questionService } from "../src/lib/services/questionService";
import { storage } from "../src/lib/storage";
import { InterviewSession, User, PreparationPlan } from "../src/types";

let passedCount = 0;
let failedCount = 0;

function assert(testId: string, description: string, condition: boolean, extraInfo?: any) {
  if (condition) {
    console.log(`\x1b[32m[PASS]\x1b[0m ${testId}: ${description}`);
    passedCount++;
  } else {
    console.error(`\x1b[31m[FAIL]\x1b[0m ${testId}: ${description}`);
    if (extraInfo !== undefined) {
      console.error(`       Details:`, extraInfo);
    }
    failedCount++;
  }
}

async function runSupplementaryAnalyticsTests() {
  console.log("\n================================================================================");
  console.log("     MOCKMATE PROTOTYPE — ANALYTICS SUPPLEMENTARY & EDGE-CASE SUITE             ");
  console.log("================================================================================\n");

  const testUserId = "user_test_analytics_supp";
  const userBId = "user_test_analytics_isolated_b";
  const mockUser: User = {
    id: testUserId,
    name: "Analytics Supplementary Tester",
    email: "supp.tester@college.edu",
    college: "Test University",
    education: "B.Tech",
    branch: "Computer Science",
    isOnboarded: true,
    createdAt: new Date().toISOString(),
  };
  storage.set("auth_current_user", mockUser);

  const originalFetch = globalThis.fetch;

  try {
    // -------------------------------------------------------------------------
    // 1. Genuine zero-score handling across overallScore, category averages & trend
    // -------------------------------------------------------------------------
    const nowIso = new Date().toISOString();
    const zeroScoreSessions: InterviewSession[] = [
      {
        id: "s_zero_01",
        userId: testUserId,
        title: "Zero Score Session",
        company: "Google",
        jobRole: "SDE",
        interviewType: "technical",
        interactionMode: "video",
        difficulty: "hard",
        status: "completed",
        overallScore: 0,
        durationSeconds: 300,
        createdAt: nowIso,
        completedAt: nowIso,
        questions: [{ id: "q0", text: "Zero Q", category: "technical", tags: ["Java"], difficulty: "hard", source: "curated-local" }],
        answers: [{ id: "a_z0", questionId: "q0", questionText: "Q0", answer: "No idea", category: "technical", skipped: false, timeSpentSeconds: 60, submittedAt: nowIso, score: 0 }],
        currentQuestionIndex: 1,
      },
      {
        id: "s_zero_02",
        userId: testUserId,
        title: "Normal Session",
        company: "Google",
        jobRole: "SDE",
        interviewType: "technical",
        interactionMode: "video",
        difficulty: "hard",
        status: "completed",
        overallScore: 80,
        durationSeconds: 300,
        createdAt: nowIso,
        completedAt: nowIso,
        questions: [{ id: "q1", text: "Normal Q", category: "technical", tags: ["Java"], difficulty: "hard", source: "curated-local" }],
        answers: [{ id: "a_z1", questionId: "q1", questionText: "Q1", answer: "Valid answer", category: "technical", skipped: false, timeSpentSeconds: 60, submittedAt: nowIso, score: 80 }],
        currentQuestionIndex: 1,
      },
    ];

    storage.set(`user_sessions_${testUserId}`, zeroScoreSessions);
    const summaryZero = analyticsService.getAnalyticsSummary();
    const javaSkill = summaryZero.skillProficiencies?.find((s) => s.skill === "Java");
    assert(
      "SUP-ANLY-01",
      `Genuine 0% score preserved in overallScore (40%), technicalAverage (40%), and Java skill (40%)`,
      summaryZero.overallAverageScore === 40 &&
        summaryZero.technicalAverage === 40 &&
        javaSkill?.score === 40,
      { overall: summaryZero.overallAverageScore, tech: summaryZero.technicalAverage, java: javaSkill }
    );

    // -------------------------------------------------------------------------
    // 2. Missing evaluation scores excluded from overallAverageScore & category averages
    // -------------------------------------------------------------------------
    const missingScoreSessions: InterviewSession[] = [
      {
        id: "s_miss_01",
        userId: testUserId,
        title: "Scored Session",
        company: "Meta",
        jobRole: "Frontend",
        interviewType: "technical",
        interactionMode: "text",
        difficulty: "medium",
        status: "completed",
        overallScore: 90,
        durationSeconds: 400,
        createdAt: nowIso,
        completedAt: nowIso,
        questions: [],
        answers: [
          { id: "a_m1", questionId: "qm1", questionText: "QM1", answer: "Ans", category: "technical", skipped: false, timeSpentSeconds: 60, submittedAt: nowIso, score: 90 },
          { id: "a_m2", questionId: "qm_missing", questionText: "QM Missing", answer: "Pending eval", category: "technical", skipped: false, timeSpentSeconds: 60, submittedAt: nowIso, score: undefined },
        ],
        currentQuestionIndex: 2,
      },
      {
        id: "s_miss_02",
        userId: testUserId,
        title: "Pending Score Session",
        company: "Meta",
        jobRole: "Frontend",
        interviewType: "technical",
        interactionMode: "text",
        difficulty: "medium",
        status: "completed",
        overallScore: undefined,
        durationSeconds: 400,
        createdAt: nowIso,
        completedAt: nowIso,
        questions: [],
        answers: [],
        currentQuestionIndex: 1,
      },
    ];

    storage.set(`user_sessions_${testUserId}`, missingScoreSessions);
    const summaryMiss = analyticsService.getAnalyticsSummary();
    assert(
      "SUP-ANLY-02",
      `Missing evaluation scores excluded from overallAverageScore (90%) and technicalAverage (90%), not treated as 0`,
      summaryMiss.overallAverageScore === 90 && summaryMiss.technicalAverage === 90,
      { overall: summaryMiss.overallAverageScore, tech: summaryMiss.technicalAverage }
    );

    // -------------------------------------------------------------------------
    // 3. Duplicate session prevention
    // -------------------------------------------------------------------------
    const duplicateSessions: InterviewSession[] = [
      zeroScoreSessions[1],
      zeroScoreSessions[1],
      missingScoreSessions[0],
    ];
    storage.set(`user_sessions_${testUserId}`, duplicateSessions);
    const summaryDup = analyticsService.getAnalyticsSummary();
    assert(
      "SUP-ANLY-03",
      `Duplicate sessions with same ID deduplicated (expected 2 attempts & 2 completed, got ${summaryDup.totalInterviews}/${summaryDup.completedInterviews})`,
      summaryDup.totalInterviews === 2 && summaryDup.completedInterviews === 2,
      { attempts: summaryDup.totalInterviews, completed: summaryDup.completedInterviews }
    );

    // -------------------------------------------------------------------------
    // 4. In-progress and abandoned interview exclusions
    // -------------------------------------------------------------------------
    const mixedStatusSessions: InterviewSession[] = [
      {
        id: "s_comp_01",
        userId: testUserId,
        title: "Completed Round",
        company: "Amazon",
        jobRole: "Backend",
        interviewType: "technical",
        interactionMode: "video",
        difficulty: "hard",
        status: "completed",
        overallScore: 84,
        durationSeconds: 600,
        createdAt: nowIso,
        completedAt: nowIso,
        questions: [],
        answers: [{ id: "a_c1", questionId: "qc1", questionText: "QC1", answer: "Ans", category: "technical", skipped: false, timeSpentSeconds: 60, submittedAt: nowIso, score: 84 }],
        currentQuestionIndex: 1,
      },
      {
        id: "s_prog_02",
        userId: testUserId,
        title: "In Progress Round",
        company: "Amazon",
        jobRole: "Backend",
        interviewType: "technical",
        interactionMode: "video",
        difficulty: "hard",
        status: "in-progress",
        overallScore: 95,
        durationSeconds: 300,
        createdAt: nowIso,
        questions: [],
        answers: [{ id: "a_p1", questionId: "qp1", questionText: "QP1", answer: "Ans", category: "technical", skipped: false, timeSpentSeconds: 60, submittedAt: nowIso, score: 95 }],
        currentQuestionIndex: 1,
      },
      {
        id: "s_aban_03",
        userId: testUserId,
        title: "Abandoned Round",
        company: "Amazon",
        jobRole: "Backend",
        interviewType: "technical",
        interactionMode: "video",
        difficulty: "hard",
        status: "abandoned",
        overallScore: 50,
        durationSeconds: 120,
        createdAt: nowIso,
        questions: [],
        answers: [],
        currentQuestionIndex: 0,
      },
    ];

    storage.set(`user_sessions_${testUserId}`, mixedStatusSessions);
    const summaryMix = analyticsService.getAnalyticsSummary();
    assert(
      "SUP-ANLY-04",
      `In-progress & abandoned interviews excluded from completed count (1), average (84%), and completionRate (33%)`,
      summaryMix.totalInterviews === 3 &&
        summaryMix.completedInterviews === 1 &&
        summaryMix.overallAverageScore === 84 &&
        summaryMix.completionRate === 33,
      { total: summaryMix.totalInterviews, completed: summaryMix.completedInterviews, avg: summaryMix.overallAverageScore, rate: summaryMix.completionRate }
    );

    // -------------------------------------------------------------------------
    // 5. Multiple evaluations & multiple skills assigned to one question
    // -------------------------------------------------------------------------
    const multiSkillSessions: InterviewSession[] = [
      {
        id: "s_ms_01",
        userId: testUserId,
        title: "Multi-Skill Assessment",
        company: "Google",
        jobRole: "SDE-2",
        interviewType: "technical",
        interactionMode: "text",
        difficulty: "hard",
        status: "completed",
        overallScore: 86,
        durationSeconds: 900,
        createdAt: nowIso,
        completedAt: nowIso,
        questions: [
          {
            id: "q_multi_1",
            text: "Design LRU Cache in Java",
            category: "technical",
            tags: ["Java", "DSA", "System Design"],
            difficulty: "hard",
            source: "curated-local",
          },
          {
            id: "q_multi_2",
            text: "Behavioral Conflict",
            category: "behavioral",
            tags: ["Behavioral"],
            difficulty: "medium",
            source: "curated-local",
          },
        ],
        answers: [
          { id: "a_mu1", questionId: "q_multi_1", questionText: "LRU", answer: "Ans 1", category: "technical", skipped: false, timeSpentSeconds: 60, submittedAt: nowIso, score: 90 },
          { id: "a_mu2", questionId: "q_multi_2", questionText: "Conflict", answer: "Ans 2", category: "behavioral", skipped: false, timeSpentSeconds: 60, submittedAt: nowIso, score: 82 },
        ],
        currentQuestionIndex: 2,
      },
    ];

    storage.set(`user_sessions_${testUserId}`, multiSkillSessions);
    const summaryMulti = analyticsService.getAnalyticsSummary();
    const sJava = summaryMulti.skillProficiencies?.find((s) => s.skill === "Java");
    const sDsa = summaryMulti.skillProficiencies?.find((s) => s.skill === "Data Structures and Algorithms");
    const sSys = summaryMulti.skillProficiencies?.find((s) => s.skill === "System Design");
    assert(
      "SUP-ANLY-05",
      `Multiple skills on 1 question update Java (90%), DSA (90%), System Design (90%) without double-counting questionsAnswered (2)`,
      sJava?.score === 90 &&
        sDsa?.score === 90 &&
        sSys?.score === 90 &&
        summaryMulti.questionsAnswered === 2 &&
        summaryMulti.technicalAverage === 90 &&
        summaryMulti.behavioralAverage === 82,
      { java: sJava, dsa: sDsa, sys: sSys, answered: summaryMulti.questionsAnswered }
    );

    // -------------------------------------------------------------------------
    // 6. Date boundaries, timezone consistency & invalid date exclusion
    // -------------------------------------------------------------------------
    const nowMs = Date.now();
    const exactlySixDaysAgo = new Date(nowMs - 6 * 24 * 60 * 60 * 1000).toISOString();
    const eightDaysAgo = new Date(nowMs - 8 * 24 * 60 * 60 * 1000).toISOString();
    const boundarySessions: InterviewSession[] = [
      { ...multiSkillSessions[0], id: "s_b_in", overallScore: 94, createdAt: exactlySixDaysAgo, completedAt: exactlySixDaysAgo },
      { ...multiSkillSessions[0], id: "s_b_out", overallScore: 60, createdAt: eightDaysAgo, completedAt: eightDaysAgo },
      { ...multiSkillSessions[0], id: "s_b_bad", overallScore: 50, createdAt: "invalid-date", completedAt: "invalid-date" },
    ];
    storage.set(`user_sessions_${testUserId}`, boundarySessions);
    const summary7d = analyticsService.getAnalyticsSummary({ dateRange: "7d" });
    const latestDay = summary7d.weeklyTrend[6];
    const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const localNow = new Date();
    const expectedTodayStr = `${localNow.getFullYear()}-${String(localNow.getMonth() + 1).padStart(2, "0")}-${String(localNow.getDate()).padStart(2, "0")}`;
    assert(
      "SUP-ANLY-06",
      `Date range 7d boundary excludes 8d & invalid-date sessions (1 session, 94%); weeklyTrend local date aligns with local weekday (${latestDay.day} = ${latestDay.date})`,
      summary7d.completedInterviews === 1 &&
        summary7d.overallAverageScore === 94 &&
        latestDay.date === expectedTodayStr &&
        latestDay.day === dayLabels[localNow.getDay()],
      { count: summary7d.completedInterviews, latestDay, expectedTodayStr }
    );

    // -------------------------------------------------------------------------
    // 7. Combined filters + Empty filter result handling + Company missing role rule
    // -------------------------------------------------------------------------
    const multiFilterSessions: InterviewSession[] = [
      {
        id: "s_mf_01",
        userId: testUserId,
        title: "Google Tech",
        company: "Google",
        jobRole: "SDE-1",
        interviewType: "technical",
        interactionMode: "video",
        difficulty: "medium",
        status: "completed",
        overallScore: 88,
        durationSeconds: 600,
        createdAt: nowIso,
        completedAt: nowIso,
        questions: [{ id: "q_mf_1", text: "DP", category: "coding", tags: ["Dynamic Programming"], difficulty: "hard", source: "curated-local" }],
        answers: [{ id: "a_mf1", questionId: "q_mf_1", questionText: "DP", answer: "Ans", category: "coding", skipped: false, timeSpentSeconds: 60, submittedAt: nowIso, score: 88 }],
        currentQuestionIndex: 1,
      },
      {
        id: "s_mf_02",
        userId: testUserId,
        title: "Google Behavioral",
        company: "Google",
        jobRole: "", // Missing role should remain empty string, NOT fabricated default
        interviewType: "behavioral",
        interactionMode: "text",
        difficulty: "medium",
        status: "completed",
        overallScore: 80,
        durationSeconds: 400,
        createdAt: nowIso,
        completedAt: nowIso,
        questions: [],
        answers: [{ id: "a_mf2", questionId: "q_mf_2", questionText: "Beh", answer: "Ans", category: "behavioral", skipped: false, timeSpentSeconds: 60, submittedAt: nowIso, score: 80 }],
        currentQuestionIndex: 1,
      },
    ];
    storage.set(`user_sessions_${testUserId}`, multiFilterSessions);
    const summaryCombined = analyticsService.getAnalyticsSummary({
      dateRange: "7d",
      company: "Google",
      jobRole: "SDE-1",
      interviewType: "technical",
      interactionMode: "video",
      skill: "Dynamic Programming",
    });
    const summaryEmptyCombo = analyticsService.getAnalyticsSummary({
      company: "NonExistentCorp",
      interviewType: "hr",
    });
    const summaryAllForCompanyCheck = analyticsService.getAnalyticsSummary();
    const noRoleEntry = summaryAllForCompanyCheck.companyBreakdown?.find((c) => c.role === "");

    assert(
      "SUP-ANLY-07",
      `6-filter combination isolates exact match (1 session, 88%), empty filter combination returns 0 cleanly, missing role is not fabricated`,
      summaryCombined.completedInterviews === 1 &&
        summaryCombined.overallAverageScore === 88 &&
        summaryEmptyCombo.completedInterviews === 0 &&
        summaryEmptyCombo.overallAverageScore === 0 &&
        noRoleEntry !== undefined,
      { combined: summaryCombined.completedInterviews, empty: summaryEmptyCombo.completedInterviews, noRoleEntry }
    );

    // -------------------------------------------------------------------------
    // 8. Preparation Plan Analytics: multiple plans, completed/skipped/pending, timeline & persistence
    // -------------------------------------------------------------------------
    const twoDaysAgoStr = new Date(nowMs - 2 * 24 * 60 * 60 * 1000).toISOString();
    const todayPlanDateStr = nowIso;
    const mockPlans: PreparationPlan[] = [
      {
        id: "plan_test_01",
        userId: testUserId,
        title: "Google SDE Roadmap",
        targetCompany: "Google",
        jobRole: "SDE-1",
        totalDays: 14,
        currentDay: 3,
        dailyHours: 2,
        difficulty: "Intermediate",
        targetSkills: ["DSA", "System Design"],
        startDate: twoDaysAgoStr,
        createdAt: twoDaysAgoStr,
        updatedAt: todayPlanDateStr,
        status: "active",
        completedCount: 2,
        totalActivitiesCount: 4,
        activities: [
          { id: "act_1", dayNumber: 1, title: "Arrays", description: "Practice", category: "coding", estimatedDuration: 45, completed: true, skipped: false, completedAt: twoDaysAgoStr },
          { id: "act_2", dayNumber: 1, title: "Trees", description: "Practice", category: "coding", estimatedDuration: 45, completed: true, skipped: false, completedAt: todayPlanDateStr },
          { id: "act_3", dayNumber: 2, title: "Skipped Task", description: "Skip", category: "revision", estimatedDuration: 30, completed: false, skipped: true, completedAt: todayPlanDateStr },
          { id: "act_4", dayNumber: 2, title: "Pending Task", description: "Todo", category: "technical", estimatedDuration: 60, completed: false, skipped: false },
        ],
      },
      {
        id: "plan_test_02",
        userId: testUserId,
        title: "Completed Behavioral Bootcamp",
        targetCompany: "Amazon",
        jobRole: "SDE-1",
        totalDays: 3,
        currentDay: 3,
        dailyHours: 1,
        difficulty: "Beginner",
        targetSkills: ["Behavioral"],
        startDate: twoDaysAgoStr,
        createdAt: twoDaysAgoStr,
        updatedAt: todayPlanDateStr,
        status: "completed",
        completedCount: 1,
        totalActivitiesCount: 1,
        activities: [
          { id: "act_5", dayNumber: 1, title: "STAR Stories", description: "Prep", category: "behavioral", estimatedDuration: 30, completed: true, skipped: false, completedAt: todayPlanDateStr },
        ],
      },
    ];
    storage.set(`user_plans_${testUserId}`, mockPlans);
    // Simulate zero interviews + existing plans to also verify CASE A activityTimeline fix & refresh persistence
    storage.set(`user_sessions_${testUserId}`, []);
    const reloadedPlans = preparationPlanService.getPlans();
    const summaryPlanOnly = analyticsService.getAnalyticsSummary();
    const pm = summaryPlanOnly.preparationPlanMetrics;

    assert(
      "SUP-ANLY-08",
      `Multiple plans persisted (2 total: 1 active, 1 completed), activities separated (3 completed, 1 skipped, 1 pending, 60% rate), timeline populated`,
      reloadedPlans.length === 2 &&
        pm?.totalPlans === 2 &&
        pm?.activePlans === 1 &&
        pm?.completedPlans === 1 &&
        pm?.completedActivities === 3 &&
        pm?.skippedActivities === 1 &&
        pm?.pendingActivities === 1 &&
        pm?.activityCompletionRate === 60 &&
        (pm?.activityTimeline?.length || 0) >= 1,
      pm
    );

    // -------------------------------------------------------------------------
    // 9. AI Insights Verification: insufficient data, Gemini success, invalid key, timeout/network, local fallback
    // -------------------------------------------------------------------------
    // 9A: Insufficient data (0 completed interviews) -> deterministic without calling fetch
    let fetchCalledOnEmpty = false;
    globalThis.fetch = (async (url: any) => {
      if (String(url).includes("/api/gemini/validate")) {
        return new Response(JSON.stringify({ isServerConfigured: true, valid: true }), { status: 200 });
      }
      fetchCalledOnEmpty = true;
      return new Response("{}", { status: 200 });
    }) as any;
    const insInsufficient = await analyticsService.generateAIInsightsWithGemini(summaryPlanOnly);

    // 9B: Valid Gemini success response (mocked fetch returning valid structured insights)
    storage.set(`user_sessions_${testUserId}`, multiFilterSessions);
    const summaryValid = analyticsService.getAnalyticsSummary();
    globalThis.fetch = (async (url: any) => {
      if (String(url).includes("/api/gemini/validate")) {
        return new Response(JSON.stringify({ isServerConfigured: true, valid: true }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          success: true,
          text: JSON.stringify([
            {
              id: "gem_1",
              title: "Strong Technical Execution",
              text: "Scored 88% in Google video mock.",
              metricComparison: "88% Technical",
              actionableStep: "Try Hard system design.",
              type: "positive",
              category: "Performance",
            },
          ]),
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as any;
    const insGeminiSuccess = await analyticsService.generateAIInsightsWithGemini(summaryValid);

    // 9C: Invalid API key (400 error response from /api/gemini/generate) -> deterministic fallback + honest attribution
    globalThis.fetch = (async (url: any) => {
      if (String(url).includes("/api/gemini/validate")) {
        return new Response(JSON.stringify({ isServerConfigured: true, valid: true }), { status: 200 });
      }
      return new Response(
        JSON.stringify({ success: false, errorType: "invalid_key", error: "API key not valid." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }) as any;
    const insInvalidKey = await analyticsService.generateAIInsightsWithGemini(summaryValid);

    // 9D: API timeout / network rejection -> deterministic fallback + honest attribution
    globalThis.fetch = (async (url: any) => {
      if (String(url).includes("/api/gemini/validate")) {
        return new Response(JSON.stringify({ isServerConfigured: true, valid: true }), { status: 200 });
      }
      throw new Error("Request aborted due to timeout");
    }) as any;
    const insTimeout = await analyticsService.generateAIInsightsWithGemini(summaryValid);

    assert(
      "SUP-ANLY-09",
      `AI Insights handles insufficient-data (skip fetch), Gemini success ('gemini'), invalid-key fallback ('deterministic'), and timeout fallback ('deterministic')`,
      !fetchCalledOnEmpty &&
        insInsufficient.source === "deterministic" &&
        insGeminiSuccess.source === "gemini" &&
        insGeminiSuccess.insights[0]?.source === "gemini" &&
        insInvalidKey.source === "deterministic" &&
        Boolean(insInvalidKey.error) &&
        insTimeout.source === "deterministic" &&
        Boolean(insTimeout.error),
      {
        insufficientSource: insInsufficient.source,
        geminiSource: insGeminiSuccess.source,
        invalidKeySource: insInvalidKey.source,
        invalidKeyError: insInvalidKey.error,
        timeoutSource: insTimeout.source,
        timeoutError: insTimeout.error,
      }
    );

    // -------------------------------------------------------------------------
    // 10. Strict Account Isolation across interviews, evaluations, plans & insights
    // -------------------------------------------------------------------------
    const mockUserB: User = {
      id: userBId,
      name: "Candidate B",
      email: "candidate.b@college.edu",
      college: "Other University",
      education: "B.Tech",
      branch: "Information Technology",
      isOnboarded: true,
      createdAt: new Date().toISOString(),
    };
    storage.set("auth_current_user", mockUserB);
    const summaryUserB = analyticsService.getAnalyticsSummary();

    assert(
      "SUP-ANLY-10",
      `User B sees 0 sessions, 0 plans, 0 companies/skills, and onboarding-only insights (0 leakage from User A)`,
      summaryUserB.totalInterviews === 0 &&
        summaryUserB.completedInterviews === 0 &&
        summaryUserB.overallAverageScore === 0 &&
        (summaryUserB.companyBreakdown?.length || 0) === 0 &&
        (summaryUserB.skillProficiencies?.length || 0) === 0 &&
        (summaryUserB.preparationPlanMetrics?.totalPlans || 0) === 0 &&
        summaryUserB.detailedInsights?.[0]?.id === "ins_empty_01",
      {
        attempts: summaryUserB.totalInterviews,
        plans: summaryUserB.preparationPlanMetrics?.totalPlans,
        companies: summaryUserB.companyBreakdown?.length,
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
    questionService.clearApiKey();
    storage.remove(`user_sessions_${testUserId}`);
    storage.remove(`user_plans_${testUserId}`);
    storage.remove(`user_sessions_${userBId}`);
    storage.remove(`user_plans_${userBId}`);
    storage.remove("auth_current_user");
  }

  console.log("\n================================================================================");
  console.log(`SUPPLEMENTARY TEST RESULTS: ${passedCount} PASSED | ${failedCount} FAILED (TOTAL: ${passedCount + failedCount})`);
  console.log("================================================================================\n");

  if (failedCount > 0) {
    process.exit(1);
  }
}

runSupplementaryAnalyticsTests();
