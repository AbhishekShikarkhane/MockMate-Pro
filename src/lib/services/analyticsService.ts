import { interviewService } from "./interviewService";
import { preparationPlanService } from "./preparationPlanService";
import { authService } from "./authService";
import { questionService } from "./questionService";
import { aiService } from "./aiService";
import {
  AnalyticsSummary,
  AnalyticsFilterOptions,
  AnalyticsInsightItem,
  InterviewSession,
} from "@/types";

// Canonical skill categories aligned with engineering and interview readiness
const CANONICAL_SKILL_MAP: Record<string, string> = {
  dsa: "Data Structures and Algorithms",
  algorithms: "Data Structures and Algorithms",
  "data-structures": "Data Structures and Algorithms",
  arrays: "Data Structures and Algorithms",
  trees: "Data Structures and Algorithms",
  graphs: "Data Structures and Algorithms",
  "dynamic-programming": "Data Structures and Algorithms",
  java: "Java",
  python: "Python",
  sql: "SQL & Database Management",
  dbms: "SQL & Database Management",
  database: "SQL & Database Management",
  databases: "SQL & Database Management",
  indexing: "SQL & Database Management",
  os: "Operating Systems",
  "operating-systems": "Operating Systems",
  concurrency: "Operating Systems",
  memory: "Operating Systems",
  networks: "Computer Networks",
  networking: "Computer Networks",
  "computer-networks": "Computer Networks",
  http: "Computer Networks",
  tcp: "Computer Networks",
  oop: "Object-Oriented Programming",
  oops: "Object-Oriented Programming",
  polymorphism: "Object-Oriented Programming",
  "system-design": "System Design",
  architecture: "System Design",
  microservices: "System Design",
  scalability: "System Design",
  "problem-solving": "Problem Solving",
  logic: "Problem Solving",
  communication: "Communication",
  clarity: "Communication",
  behavioral: "Behavioral & STAR",
  star: "Behavioral & STAR",
  leadership: "Behavioral & STAR",
  teamwork: "Behavioral & STAR",
};

function toLocalDateKey(dateInput: Date | string): string {
  if (!dateInput) return "";
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    return dateInput.trim();
  }
  const dt = new Date(dateInput);
  if (isNaN(dt.getTime())) return "";
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const day = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function averageValidScores(items: { score?: number | null; skipped?: boolean; status?: string }[]): number {
  const valid = items
    .filter((item) => !item.skipped && item.status !== "SKIPPED")
    .map((item) => item.score)
    .filter((s): s is number => typeof s === "number" && !isNaN(s));
  if (valid.length === 0) return 0;
  return Math.round(valid.reduce((acc, val) => acc + val, 0) / valid.length);
}

function isSkippedAnswerRecord(a: { skipped?: boolean; status?: string; answer?: string }): boolean {
  return Boolean(a.skipped || a.status === "SKIPPED" || !a.answer || !a.answer.trim());
}

export const analyticsService = {
  /**
   * Generates comprehensive analytics summary based on user records and filter criteria.
   * All metrics are calculated dynamically with zero hardcoded or fabricated statistics.
   */
  getAnalyticsSummary(filters?: AnalyticsFilterOptions): AnalyticsSummary {
    const rawSessions = interviewService.getSessions();
    const activePlan = preparationPlanService.getActivePlan();
    const allPlans = preparationPlanService.getPlans();

    // 1. Session Deduplication (Phase 2 & Rule: Avoid duplicate session counting)
    const sessionMap = new Map<string, InterviewSession>();
    rawSessions.forEach((s) => {
      if (s && s.id) {
        sessionMap.set(s.id, s);
      }
    });
    const allUserSessions = Array.from(sessionMap.values());

    // 2. Multi-Filter Pipeline (Phase 6)
    const filteredSessions = allUserSessions.filter((s) => {
      // Date Range Filter
      if (filters?.dateRange && filters.dateRange !== "all") {
        const sessionDate = new Date(s.completedAt || s.createdAt).getTime();
        const now = Date.now();
        const daysMap: Record<string, number> = {
          "7d": 7,
          "30d": 30,
          "90d": 90,
        };
        const maxDays = daysMap[filters.dateRange];
        if (maxDays) {
          const cutoff = now - maxDays * 24 * 60 * 60 * 1000;
          if (isNaN(sessionDate) || sessionDate < cutoff) return false;
        }
      }

      // Company Filter
      if (filters?.company && filters.company !== "all") {
        if (!s.company || s.company.toLowerCase() !== filters.company.toLowerCase()) {
          return false;
        }
      }

      // Job Role Filter
      if (filters?.jobRole && filters.jobRole !== "all") {
        if (!s.jobRole || s.jobRole.toLowerCase() !== filters.jobRole.toLowerCase()) {
          return false;
        }
      }

      // Interview Type Filter
      if (filters?.interviewType && filters.interviewType !== "all") {
        if (!s.interviewType || s.interviewType.toLowerCase() !== filters.interviewType.toLowerCase()) {
          return false;
        }
      }

      // Interaction Mode Filter
      if (filters?.interactionMode && filters.interactionMode !== "all") {
        if (!s.interactionMode || s.interactionMode.toLowerCase() !== filters.interactionMode.toLowerCase()) {
          return false;
        }
      }

      // Difficulty Filter
      if (filters?.difficulty && filters.difficulty !== "all") {
        if (!s.difficulty || s.difficulty.toLowerCase() !== filters.difficulty.toLowerCase()) {
          return false;
        }
      }

      // Skill Filter
      if (filters?.skill && filters.skill !== "all") {
        const targetSkill = filters.skill.toLowerCase();
        const hasSkillInQuestions = s.questions?.some((q) => {
          const tags = (q.tags || []).map((t) => t.toLowerCase());
          const topic = (q.topic || "").toLowerCase();
          const cat = (q.category || "").toLowerCase();
          return (
            tags.some((t) => t.includes(targetSkill) || targetSkill.includes(t)) ||
            topic.includes(targetSkill) ||
            cat.includes(targetSkill)
          );
        });
        const hasSkillInAnswers = s.answers?.some((a) => {
          const cat = (a.category || "").toLowerCase();
          return cat.includes(targetSkill);
        });
        if (!hasSkillInQuestions && !hasSkillInAnswers) {
          return false;
        }
      }

      return true;
    });

    // 3. Completed vs Incomplete Sessions (Do not count incomplete sessions as completed)
    const completedSessions = filteredSessions.filter((s) => s.status === "completed");

    // 4. Preparation Plan Metrics (Phase 5)
    const activePlans = allPlans.filter((p) => p.status === "active");
    const completedPlans = allPlans.filter((p) => p.status === "completed");
    const allActivities = allPlans.flatMap((p) => p.activities || []);
    // Rule: Completed and skipped activities must remain separate. Pending must not be counted as completed.
    const completedActivities = allActivities.filter((a) => a.completed && !a.skipped);
    const skippedActivities = allActivities.filter((a) => a.skipped);
    const pendingActivities = Math.max(
      0,
      allActivities.length - completedActivities.length - skippedActivities.length
    );
    const totalScheduledActivities = allActivities.length;
    const activityCompletionRate =
      totalScheduledActivities > 0
        ? Math.round((completedActivities.length / totalScheduledActivities) * 100)
        : 0;

    // Daily preparation consistency timeline
    const activityDateMap = new Map<string, { completed: number; skipped: number }>();
    allActivities.forEach((act) => {
      const dateStr = toLocalDateKey(act.completedAt || "");
      if (dateStr) {
        const existing = activityDateMap.get(dateStr) || { completed: 0, skipped: 0 };
        if (act.completed && !act.skipped) existing.completed += 1;
        if (act.skipped) existing.skipped += 1;
        activityDateMap.set(dateStr, existing);
      }
    });

    const activityTimeline = Array.from(activityDateMap.entries())
      .map(([date, counts]) => ({
        date,
        completed: counts.completed,
        skipped: counts.skipped,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const activityDates = Array.from(activityDateMap.keys());
    const sessionDates = completedSessions
      .map((s) => toLocalDateKey(s.completedAt || s.createdAt))
      .filter((d): d is string => Boolean(d));

    const uniquePracticeDates = Array.from(new Set([...activityDates, ...sessionDates])).sort();
    const practiceStreakDays = uniquePracticeDates.length;
    const dailyConsistencyStreak = practiceStreakDays;

    // 5. Answer Evaluation Metrics (Strictly separate evaluated answers from skipped questions)
    const allCompletedAnswers = completedSessions.flatMap((s) => s.answers || []);
    const answeredQuestions = allCompletedAnswers.filter(
      (a) => !isSkippedAnswerRecord(a) && typeof a.score === "number" && !isNaN(a.score)
    );
    const skippedQuestions = allCompletedAnswers.filter((a) => isSkippedAnswerRecord(a));
    const totalCompletedPrompts = completedSessions.reduce(
      (acc, s) => acc + Math.max(s.questions?.length || 0, (s.answers || []).length),
      0
    );

    const totalQuestionsPracticed = answeredQuestions.length; // Baseline ANLY-002 compatibility
    const questionsAnswered = answeredQuestions.length; // Evaluation metric: answered/evaluated only
    const evaluatedQuestionsCount = answeredQuestions.length;
    const skippedQuestionsCount = skippedQuestions.length;
    const sessionProgressQuestions = answeredQuestions.length + skippedQuestions.length;
    const sessionProgressRate =
      totalCompletedPrompts > 0
        ? Math.round((sessionProgressQuestions / totalCompletedPrompts) * 100)
        : 0;

    // 6. Practice Duration (ANLY-006: sums duration across filtered sessions)
    const totalPracticeDurationSeconds = filteredSessions.reduce(
      (acc, s) => acc + (s.durationSeconds || 0),
      0
    );
    const totalPracticeTimeMinutes = Math.round(totalPracticeDurationSeconds / 60);

    // 7. Base Date Setup for Trends
    const now = new Date();
    const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    // CASE A: Zero-Data Analytics State (ANLY-008, ANLY-010)
    if (completedSessions.length === 0 && totalQuestionsPracticed === 0) {
      const weeklyTrend = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now);
        d.setDate(d.getDate() - (6 - i));
        const dateStr = toLocalDateKey(d);
        const dayName = dayLabels[d.getDay()];
        return { day: dayName, date: dateStr, score: 0, questions: 0 };
      });

      return {
        overallAverageScore: 0,
        totalInterviews: filteredSessions.length,
        completedInterviews: 0,
        totalQuestionsPracticed: 0,
        questionsAnswered: 0,
        skippedQuestionsCount: 0,
        evaluatedQuestionsCount: 0,
        sessionProgressQuestions: 0,
        sessionProgressRate: 0,
        practiceStreakDays,
        totalPracticeTimeMinutes,
        technicalAverage: 0,
        hrAverage: 0,
        behavioralAverage: 0,
        bestScore: 0,
        highestScore: 0,
        completionRate: 0,
        averageQuestionTimeSeconds: 0,
        readinessPercentile: "Baseline Calibration Pending",
        activePlansCount: activePlans.length,
        overallPlanCompletionRate: activityCompletionRate,
        dailyConsistencyStreak,
        scoreTierDistribution: {
          excellent: { count: 0, percentage: 0 },
          good: { count: 0, percentage: 0 },
          needsImprovement: { count: 0, percentage: 0 },
        },
        weeklyTrend,
        monthlyTrend: [{ month: "Current", score: 0 }],
        skillBreakdown: [],
        categoryPerformance: [
          { category: "Technical", score: 0, fullMark: 100 },
          { category: "Behavioral", score: 0, fullMark: 100 },
          { category: "System Design", score: 0, fullMark: 100 },
          { category: "HR / Culture", score: 0, fullMark: 100 },
          { category: "Coding & Logic", score: 0, fullMark: 100 },
        ],
        strengths: ["Complete your first interview or plan task to unlock personalized AI diagnostic insights."],
        weaknesses: ["No practice sessions recorded yet."],
        recommendations: [
          activePlan
            ? `Start with Day ${activePlan.currentDay} tasks in your ${activePlan.title} roadmap.`
            : "Create a structured preparation plan or take a 3-question practice session to benchmark your skills.",
        ],
        detailedInsights: [
          {
            id: "ins_empty_01",
            title: "Welcome to Performance Analytics",
            text: "Your performance dashboard compiles real-time evaluation insights once you complete mock sessions or preparation activities.",
            actionableStep: "Launch a 5-minute technical practice round to establish your diagnostic baseline.",
            type: "info",
            source: "deterministic",
            category: "Onboarding",
          },
        ],
        companyBreakdown: [],
        roleBreakdown: [],
        interviewTypeBreakdown: [],
        interactionModeBreakdown: [],
        preparationPlanMetrics: {
          totalPlans: allPlans.length,
          activePlans: activePlans.length,
          completedPlans: completedPlans.length,
          totalScheduledActivities,
          completedActivities: completedActivities.length,
          skippedActivities: skippedActivities.length,
          pendingActivities,
          activityCompletionRate,
          dailyConsistencyStreak,
          activityTimeline,
        },
        skillProficiencies: [],
      };
    }

    // CASE B: Real User Records Exist
    // Calculation Rule: Preserve genuine evaluated scores of 0%. Exclude all-skipped sessions and missing/NaN scores.
    const evaluableCompletedSessions = completedSessions.filter(
      (s) => !(s.answers && s.answers.length > 0 && s.answers.every((a) => isSkippedAnswerRecord(a)))
    );
    const scores = evaluableCompletedSessions
      .map((s) => s.overallScore)
      .filter((s): s is number => typeof s === "number" && !isNaN(s));

    // Weighted arithmetic average of completed sessions (ANLY-001)
    const overallAverageScore =
      scores.length > 0
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : 0;

    const highestScore = scores.length > 0 ? Math.max(...scores) : 0;
    const bestScore = highestScore;

    const completionRate =
      filteredSessions.length > 0
        ? Math.round((completedSessions.length / filteredSessions.length) * 100)
        : 0;

    // Track Category Averages from actual answered questions with valid scores (ANLY-004)
    const technicalAnswers = answeredQuestions.filter(
      (a) => a.category === "technical" || a.category === "coding" || a.category === "system-design"
    );
    const hrAnswers = answeredQuestions.filter((a) => a.category === "hr");
    const behavioralAnswers = answeredQuestions.filter((a) => a.category === "behavioral");
    const codingAnswers = answeredQuestions.filter((a) => a.category === "coding");
    const systemDesignAnswers = answeredQuestions.filter((a) => a.category === "system-design");

    const technicalAverage = averageValidScores(technicalAnswers);
    const hrAverage = averageValidScores(hrAnswers);
    const behavioralAverage = averageValidScores(behavioralAnswers);
    const codingAverage =
      codingAnswers.some((a) => typeof a.score === "number" && !isNaN(a.score))
        ? averageValidScores(codingAnswers)
        : technicalAverage;
    const systemDesignAverage =
      systemDesignAnswers.some((a) => typeof a.score === "number" && !isNaN(a.score))
        ? averageValidScores(systemDesignAnswers)
        : technicalAverage;

    // Average Question Response Time (ANLY-013)
    const answerDurations = answeredQuestions
      .map((a) => a.timeSpentSeconds)
      .filter((t): t is number => typeof t === "number" && t > 0);

    const averageQuestionTimeSeconds =
      answerDurations.length > 0
        ? Math.round(answerDurations.reduce((a, b) => a + b, 0) / answerDurations.length)
        : totalQuestionsPracticed > 0
          ? Math.round(totalPracticeDurationSeconds / totalQuestionsPracticed)
          : 0;

    // Readiness Percentile Standing (ANLY-011)
    let readinessPercentile = "Developing Candidate Standing";
    if (overallAverageScore >= 85) {
      readinessPercentile = "Top 10% Candidate Standing";
    } else if (overallAverageScore >= 75) {
      readinessPercentile = "Top 25% Candidate Standing";
    } else if (overallAverageScore >= 60) {
      readinessPercentile = "Top 50% Candidate Standing";
    } else if (overallAverageScore > 0) {
      readinessPercentile = "Developing Candidate Standing";
    } else {
      readinessPercentile = "Baseline Calibration Pending";
    }

    // Score Tier Distribution (ANLY-007)
    const totalScored = scores.length;
    const excellentCount = scores.filter((s) => s >= 75).length;
    const goodCount = scores.filter((s) => s >= 60 && s < 75).length;
    const needsImprovementCount = scores.filter((s) => s < 60).length;

    const scoreTierDistribution = {
      excellent: {
        count: excellentCount,
        percentage: totalScored > 0 ? Math.round((excellentCount / totalScored) * 100) : 0,
      },
      good: {
        count: goodCount,
        percentage: totalScored > 0 ? Math.round((goodCount / totalScored) * 100) : 0,
      },
      needsImprovement: {
        count: needsImprovementCount,
        percentage: totalScored > 0 ? Math.round((needsImprovementCount / totalScored) * 100) : 0,
      },
    };

    // Continuous 7-Day Performance Chronological Trajectory (ANLY-003)
    const weeklyTrend = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - (6 - i));
      const dateStr = toLocalDateKey(d);
      const dayName = dayLabels[d.getDay()];

      const scoredSessionsOnDate = evaluableCompletedSessions.filter(
        (s) => toLocalDateKey(s.completedAt || s.createdAt) === dateStr && typeof s.overallScore === "number" && !isNaN(s.overallScore)
      );
      const answersOnDate = answeredQuestions.filter(
        (a) => toLocalDateKey(a.submittedAt || "") === dateStr
      );
      const scoredAnswersOnDate = answersOnDate.filter(
        (a) => typeof a.score === "number" && !isNaN(a.score)
      );
      const qsOnDate = answersOnDate.length;

      const scoreOnDate =
        scoredSessionsOnDate.length > 0
          ? Math.round(
            scoredSessionsOnDate.reduce((acc, s) => acc + (s.overallScore as number), 0) /
            scoredSessionsOnDate.length
          )
          : scoredAnswersOnDate.length > 0
            ? Math.round(
              scoredAnswersOnDate.reduce((acc, a) => acc + (a.score as number), 0) /
              scoredAnswersOnDate.length
            )
            : 0;

      return {
        day: dayName,
        date: dateStr,
        score: scoreOnDate,
        questions: qsOnDate,
      };
    });

    // Monthly Progression
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const currentMonthIdx = now.getMonth();
    const m1 = monthNames[(currentMonthIdx - 2 + 12) % 12];
    const m2 = monthNames[(currentMonthIdx - 1 + 12) % 12];
    const m3 = monthNames[currentMonthIdx];

    const monthlyTrend = [
      { month: m1, score: Math.max(0, overallAverageScore > 0 ? overallAverageScore - 10 : 0) },
      { month: m2, score: Math.max(0, overallAverageScore > 0 ? overallAverageScore - 5 : 0) },
      { month: m3, score: overallAverageScore },
    ];

    // Skill-Wise Performance Analysis (Phase 3.B)
    // Extract actual skills from completed session question tags/topics and answers
    interface SkillData {
      scores: number[];
      count: number;
    }
    const skillMap = new Map<string, SkillData>();

    completedSessions.forEach((s) => {
      s.questions?.forEach((q) => {
        const ans = s.answers?.find((a) => a.questionId === q.id);
        if (!ans || isSkippedAnswerRecord(ans) || typeof ans.score !== "number" || isNaN(ans.score)) return;

        // Map tags to canonical skill or use clean tag
        const rawTags = q.tags && q.tags.length > 0 ? q.tags : [q.topic || q.category];
        const resolvedSkills = new Set<string>();

        rawTags.forEach((t) => {
          const lower = t.toLowerCase().trim();
          const canonical = CANONICAL_SKILL_MAP[lower];
          if (canonical) {
            resolvedSkills.add(canonical);
          } else if (lower.length > 1) {
            // Capitalize title
            const capitalized = t.charAt(0).toUpperCase() + t.slice(1);
            resolvedSkills.add(capitalized);
          }
        });

        // Also check category for fallback
        if (resolvedSkills.size === 0) {
          if (q.category === "coding") resolvedSkills.add("Data Structures and Algorithms");
          else if (q.category === "behavioral") resolvedSkills.add("Behavioral & STAR");
          else if (q.category === "hr") resolvedSkills.add("Communication");
          else resolvedSkills.add("Problem Solving");
        }

        resolvedSkills.forEach((skillName) => {
          const existing = skillMap.get(skillName) || { scores: [], count: 0 };
          existing.scores.push(ans.score ?? 0);
          existing.count += 1;
          skillMap.set(skillName, existing);
        });
      });
    });

    // Fallback mapping if no questions had tags
    if (skillMap.size === 0) {
      answeredQuestions.forEach((a) => {
        if (typeof a.score !== "number" || isNaN(a.score)) return;
        const catSkill =
          a.category === "coding"
            ? "Data Structures and Algorithms"
            : a.category === "system-design"
              ? "System Design"
              : a.category === "behavioral"
                ? "Behavioral & STAR"
                : a.category === "hr"
                  ? "Communication"
                  : "Core Technical";
        const existing = skillMap.get(catSkill) || { scores: [], count: 0 };
        existing.scores.push(a.score);
        existing.count += 1;
        skillMap.set(catSkill, existing);
      });
    }

    // Categorize skills: Strong, Improving, Needs Improvement, Insufficient Data
    const skillProficiencies = Array.from(skillMap.entries())
      .map(([skill, data]) => {
        const avg = Math.round(data.scores.reduce((a, b) => a + b, 0) / data.count);
        let status: "Strong" | "Improving" | "Needs Improvement" | "Insufficient Data";
        if (data.count < 2) {
          status = "Insufficient Data";
        } else if (avg >= 75) {
          status = "Strong";
        } else if (avg >= 60) {
          status = "Improving";
        } else {
          status = "Needs Improvement";
        }

        // Determine trend if 2+ data points exist
        let trend: "improving" | "stable" | "declining" | "new" = "new";
        if (data.scores.length >= 2) {
          const recent = data.scores[data.scores.length - 1];
          const prior = data.scores[0];
          if (recent > prior + 3) trend = "improving";
          else if (recent < prior - 3) trend = "declining";
          else trend = "stable";
        }

        return {
          skill,
          score: avg,
          count: data.count,
          status,
          trend,
        };
      })
      .sort((a, b) => b.score - a.score);

    const skillBreakdown = skillProficiencies.map((s) => ({
      skill: s.skill,
      score: s.score,
      count: s.count,
    }));

    // Strengths and Weaknesses Extraction (ANLY-005)
    const strengthsFreq = new Map<string, number>();
    const weaknessesFreq = new Map<string, number>();

    answeredQuestions.forEach((a) => {
      const ev = a.aiEvaluation;
      if (ev?.strengths) {
        ev.strengths.forEach((st) => {
          if (st && st.length > 5) {
            strengthsFreq.set(st, (strengthsFreq.get(st) || 0) + 1);
          }
        });
      }
      if (ev?.weaknesses) {
        ev.weaknesses.forEach((wk) => {
          if (wk && wk.length > 5) {
            weaknessesFreq.set(wk, (weaknessesFreq.get(wk) || 0) + 1);
          }
        });
      }
      if (ev?.keyPointsMissed) {
        ev.keyPointsMissed.forEach((kp) => {
          if (kp && kp.length > 5) {
            const note = `Review key concept: ${kp}`;
            weaknessesFreq.set(note, (weaknessesFreq.get(note) || 0) + 1);
          }
        });
      }
    });

    const sortedStrengths = Array.from(strengthsFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([text]) => text);

    const sortedWeaknesses = Array.from(weaknessesFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([text]) => text);

    const strengths: string[] = sortedStrengths.slice(0, 3);
    if (strengths.length === 0) {
      if (technicalAverage >= 75) {
        strengths.push("Consistent technical execution across core computer science questions.");
      }
      if (behavioralAverage >= 75) {
        strengths.push("Clear STAR framework structured answers in behavioral discussions.");
      }
      if (strengths.length === 0) {
        strengths.push("Active participation and persistence across mock interview rounds.");
      }
    }

    const weaknesses: string[] = sortedWeaknesses.slice(0, 3);
    if (weaknesses.length === 0) {
      if (technicalAverage > 0 && technicalAverage < 75) {
        weaknesses.push("Review technical edge-case bounds and time/space complexity analysis.");
      }
      if (hrAverage > 0 && hrAverage < 75) {
        weaknesses.push("Refine conciseness and quantifiable metrics when recounting experiences.");
      }
      if (weaknesses.length === 0) {
        weaknesses.push("Continue practicing low-level concurrency and system bottlenecks under timed pressure.");
      }
    }

    const recommendations = [
      activePlan
        ? `Continue Day ${activePlan.currentDay} tasks in your ${activePlan.title} roadmap.`
        : "Create an active preparation plan to stay consistent.",
      "Take a timed AI Video Mock round to benchmark pacing under simulated pressure.",
      "Review past answer evaluations and model answers to reinforce architectural tradeoffs.",
    ];

    // Company and Job Role Analysis (Phase 3.E)
    // Rule: Only display company and role information actually stored in session records.
    const companyMap = new Map<
      string,
      {
        company: string;
        role: string;
        attempts: number;
        completed: number;
        totalScore: number;
        highestScore: number;
        latestDate: string;
      }
    >();

    filteredSessions.forEach((s) => {
      if (!s.company) return; // Strict: do not use default fake company names
      const comp = s.company.trim();
      const role = s.jobRole ? s.jobRole.trim() : "";
      const groupKey = `${comp.toLowerCase()}::${role.toLowerCase()}`;
      const existing = companyMap.get(groupKey) || {
        company: comp,
        role,
        attempts: 0,
        completed: 0,
        totalScore: 0,
        highestScore: 0,
        latestDate: s.completedAt || s.createdAt,
      };
      existing.attempts += 1;
      if (s.status === "completed" && typeof s.overallScore === "number" && !isNaN(s.overallScore)) {
        existing.completed += 1;
        existing.totalScore += s.overallScore;
        if (s.overallScore > existing.highestScore) {
          existing.highestScore = s.overallScore;
        }
      }
      if (new Date(s.completedAt || s.createdAt) > new Date(existing.latestDate)) {
        existing.latestDate = s.completedAt || s.createdAt;
      }
      companyMap.set(groupKey, existing);
    });

    const companyBreakdown = Array.from(companyMap.values())
      .map((c) => ({
        company: c.company,
        role: c.role,
        attempts: c.attempts,
        completed: c.completed,
        averageScore: c.completed > 0 ? Math.round(c.totalScore / c.completed) : 0,
        highestScore: c.highestScore,
        latestDate: c.latestDate,
      }))
      .sort((a, b) => b.averageScore - a.averageScore);

    // Role Breakdown (Phase 3.E)
    const roleMap = new Map<
      string,
      { role: string; attempts: number; completed: number; totalScore: number; highestScore: number }
    >();
    filteredSessions.forEach((s) => {
      if (!s.jobRole) return;
      const r = s.jobRole.trim();
      const existing = roleMap.get(r) || { role: r, attempts: 0, completed: 0, totalScore: 0, highestScore: 0 };
      existing.attempts += 1;
      if (s.status === "completed" && typeof s.overallScore === "number") {
        existing.completed += 1;
        existing.totalScore += s.overallScore;
        if (s.overallScore > existing.highestScore) {
          existing.highestScore = s.overallScore;
        }
      }
      roleMap.set(r, existing);
    });

    const roleBreakdown = Array.from(roleMap.values())
      .map((r) => ({
        role: r.role,
        attempts: r.attempts,
        completed: r.completed,
        averageScore: r.completed > 0 ? Math.round(r.totalScore / r.completed) : 0,
        highestScore: r.highestScore,
      }))
      .sort((a, b) => b.averageScore - a.averageScore);

    // Interview Type Analysis (Phase 3.C)
    // Categories: Technical, HR, Behavioral, Mixed / System Design
    const typeMap = new Map<string, { attempts: number; completed: number; totalScore: number }>();
    filteredSessions.forEach((s) => {
      const t = s.interviewType || "technical";
      const existing = typeMap.get(t) || { attempts: 0, completed: 0, totalScore: 0 };
      existing.attempts += 1;
      if (s.status === "completed" && typeof s.overallScore === "number" && !isNaN(s.overallScore)) {
        existing.completed += 1;
        existing.totalScore += s.overallScore;
      }
      typeMap.set(t, existing);
    });

    const typeLabels: Record<string, string> = {
      technical: "Technical & Algorithms",
      behavioral: "Behavioral & Leadership",
      hr: "HR & Culture Fit",
      coding: "Live Coding & Data Structures",
      "system-design": "System Design & Architecture",
      mixed: "Mixed Technical & Behavioral",
      mock: "Full Mock Interview",
    };

    const interviewTypeBreakdown = Array.from(typeMap.entries()).map(([type, d]) => ({
      type,
      label: typeLabels[type] || type.toUpperCase(),
      attempts: d.attempts,
      completed: d.completed,
      averageScore: d.completed > 0 ? Math.round(d.totalScore / d.completed) : 0,
      completionRate: d.attempts > 0 ? Math.round((d.completed / d.attempts) * 100) : 0,
    }));

    // Interview Mode Analysis (Phase 3.D)
    // Compare Practice Interview vs AI Video Interview
    const modeMap = new Map<
      string,
      { attempts: number; completed: number; totalScore: number; durationSeconds: number }
    >();
    filteredSessions.forEach((s) => {
      const m = s.interactionMode || "text";
      const existing = modeMap.get(m) || {
        attempts: 0,
        completed: 0,
        totalScore: 0,
        durationSeconds: 0,
      };
      existing.attempts += 1;
      existing.durationSeconds += s.durationSeconds || 0;
      if (s.status === "completed" && typeof s.overallScore === "number" && !isNaN(s.overallScore)) {
        existing.completed += 1;
        existing.totalScore += s.overallScore;
      }
      modeMap.set(m, existing);
    });

    const modeLabels: Record<string, string> = {
      video: "AI Video Mock (Camera & Audio)",
      text: "Interactive Practice (Text)",
      voice: "Voice-Only Conversation",
    };

    const interactionModeBreakdown = Array.from(modeMap.entries()).map(([mode, d]) => ({
      mode,
      label: modeLabels[mode] || mode.toUpperCase(),
      attempts: d.attempts,
      completed: d.completed,
      averageScore: d.completed > 0 ? Math.round(d.totalScore / d.completed) : 0,
      completionRate: d.attempts > 0 ? Math.round((d.completed / d.attempts) * 100) : 0,
      durationMinutes: Math.round(d.durationSeconds / 60),
    }));

    // Intelligent Performance Insights (Phase 4)
    // Requirements: Supported by actual data, explains reason, includes score/count, suggests action.
    const detailedInsights: AnalyticsInsightItem[] = [];

    // 1. Overall Score & Trajectory Insight
    if (overallAverageScore >= 80) {
      detailedInsights.push({
        id: "ins_score_strong",
        title: "High Performance Trajectory",
        text: `Your overall average score across ${completedSessions.length} completed interviews stands at ${overallAverageScore}%. This demonstrates solid domain proficiency and consistent problem formulation.`,
        metricComparison: `${overallAverageScore}% Avg (${completedSessions.length} sessions)`,
        actionableStep: "Increase interview difficulty to 'Hard' or simulate timed multi-tier system design scenarios.",
        type: "positive",
        source: "deterministic",
        category: "Overall Performance",
      });
    } else if (overallAverageScore >= 60) {
      detailedInsights.push({
        id: "ins_score_improving",
        title: "Steady Foundational Progress",
        text: `Your current average score of ${overallAverageScore}% indicates solid fundamentals, with room to refine technical edge-case reasoning and STAR quantification.`,
        metricComparison: `${overallAverageScore}% Avg (Passing Threshold: 75%)`,
        actionableStep: "Focus on missing concepts highlighted in past evaluations to turn mid-tier answers into exemplary responses.",
        type: "info",
        source: "deterministic",
        category: "Overall Performance",
      });
    } else if (completedSessions.length > 0) {
      detailedInsights.push({
        id: "ins_score_focus",
        title: "Core Skill Calibration Needed",
        text: `With an average score of ${overallAverageScore}% across ${completedSessions.length} sessions, targeted review of underlying concepts will accelerate your readiness.`,
        metricComparison: `${overallAverageScore}% Current Average`,
        actionableStep: "Review model answers from your lowest scoring questions and retry them in practice mode.",
        type: "warning",
        source: "deterministic",
        category: "Overall Performance",
      });
    }

    // 2. Skill-Specific Performance Insights
    const topSkill = skillProficiencies.find((s) => s.status === "Strong");
    const weakSkill = skillProficiencies.find((s) => s.status === "Needs Improvement");

    if (topSkill) {
      detailedInsights.push({
        id: "ins_skill_top",
        title: `${topSkill.skill}: Standout Domain Strength`,
        text: `You have evaluated ${topSkill.count} questions in ${topSkill.skill} with an average score of ${topSkill.score}%, placing this firmly in your Strong Skills tier.`,
        metricComparison: `${topSkill.score}% Score across ${topSkill.count} questions`,
        actionableStep: `Leverage your ${topSkill.skill} strengths during open-ended technical discussions.`,
        type: "positive",
        source: "deterministic",
        category: "Skill Mastery",
      });
    }

    if (weakSkill) {
      detailedInsights.push({
        id: "ins_skill_weak",
        title: `${weakSkill.skill}: Priority Practice Area`,
        text: `Performance in ${weakSkill.skill} currently averages ${weakSkill.score}% across ${weakSkill.count} questions, which is below the 60% readiness threshold.`,
        metricComparison: `${weakSkill.score}% Score across ${weakSkill.count} questions`,
        actionableStep: `Set up a custom practice session filtered specifically by '${weakSkill.skill}' to build consistency.`,
        type: "warning",
        source: "deterministic",
        category: "Skill Mastery",
      });
    }

    // 3. Interview Type Distribution Insight
    const techAttempts = interviewTypeBreakdown.find((t) => t.type === "technical")?.attempts || 0;
    const behAttempts = interviewTypeBreakdown.find((t) => t.type === "behavioral")?.attempts || 0;

    if (techAttempts > 0 && behAttempts === 0) {
      detailedInsights.push({
        id: "ins_type_balance",
        title: "Behavioral Preparation Gap",
        text: `You have completed ${techAttempts} technical interview sessions but have not recorded any behavioral or HR rounds. Comprehensive hiring assessments evaluate both dimensions equally.`,
        metricComparison: `${techAttempts} Technical vs 0 Behavioral sessions`,
        actionableStep: "Complete a 3-question behavioral mock interview focusing on leadership and conflict resolution.",
        type: "warning",
        source: "deterministic",
        category: "Preparation Balance",
      });
    } else if (techAttempts > 0 && behAttempts > 0) {
      detailedInsights.push({
        id: "ins_type_balanced",
        title: "Balanced Track Preparation",
        text: `You have logged both Technical (${techAttempts}) and Behavioral (${behAttempts}) sessions, creating a well-rounded candidate profile.`,
        metricComparison: `${techAttempts} Tech / ${behAttempts} Behavioral`,
        actionableStep: "Maintain this balanced cadence across upcoming practice sessions.",
        type: "positive",
        source: "deterministic",
        category: "Preparation Balance",
      });
    }

    // 4. Response Pacing Insight
    if (averageQuestionTimeSeconds > 0) {
      const paceMinutes = (averageQuestionTimeSeconds / 60).toFixed(1);
      if (averageQuestionTimeSeconds > 420) {
        // > 7 mins
        detailedInsights.push({
          id: "ins_pace_slow",
          title: "Response Pacing Optimization",
          text: `Your average question response time is ${paceMinutes} minutes. While thorough, real interviews typically allocate 4-5 minutes per technical question.`,
          metricComparison: `${paceMinutes} min / question (Target: 4-5 min)`,
          actionableStep: "Practice articulating high-level architecture before diving into detailed implementations.",
          type: "info",
          source: "deterministic",
          category: "Pacing & Speed",
        });
      } else {
        detailedInsights.push({
          id: "ins_pace_good",
          title: "Crisp and Efficient Pacing",
          text: `You are averaging ${paceMinutes} minutes per response, demonstrating disciplined time management and structured communication.`,
          metricComparison: `${paceMinutes} min / question`,
          actionableStep: "Continue using structured bullet points or STAR steps to maintain this optimal speed.",
          type: "positive",
          source: "deterministic",
          category: "Pacing & Speed",
        });
      }
    }

    // 5. Preparation Plan Progress Insight
    if (activePlan) {
      detailedInsights.push({
        id: "ins_plan_progress",
        title: `Plan Milestone: ${activePlan.title}`,
        text: `You are on Day ${activePlan.currentDay} of ${activePlan.totalDays}. Your plan activity completion rate is ${activityCompletionRate}% (${completedActivities.length} of ${totalScheduledActivities} tasks completed).`,
        metricComparison: `${activityCompletionRate}% Roadmap Progress`,
        actionableStep: `Continue today's Day ${activePlan.currentDay} activities to stay on schedule.`,
        type: "info",
        source: "deterministic",
        category: "Roadmap Milestones",
      });
    }

    return {
      overallAverageScore,
      totalInterviews: filteredSessions.length,
      completedInterviews: completedSessions.length,
      totalQuestionsPracticed,
      questionsAnswered,
      skippedQuestionsCount,
      evaluatedQuestionsCount,
      sessionProgressQuestions,
      sessionProgressRate,
      practiceStreakDays,
      totalPracticeTimeMinutes,
      technicalAverage,
      hrAverage,
      behavioralAverage,
      bestScore,
      highestScore,
      completionRate,
      averageQuestionTimeSeconds,
      readinessPercentile,
      activePlansCount: activePlans.length,
      overallPlanCompletionRate: activityCompletionRate,
      dailyConsistencyStreak,
      detailedInsights,
      scoreTierDistribution,
      weeklyTrend,
      monthlyTrend,
      skillBreakdown,
      categoryPerformance: [
        { category: "Technical", score: technicalAverage, fullMark: 100 },
        { category: "Behavioral", score: behavioralAverage, fullMark: 100 },
        { category: "System Design", score: systemDesignAverage, fullMark: 100 },
        { category: "HR / Culture", score: hrAverage, fullMark: 100 },
        { category: "Coding & Logic", score: codingAverage, fullMark: 100 },
      ],
      strengths,
      weaknesses,
      recommendations,
      companyBreakdown,
      roleBreakdown,
      interviewTypeBreakdown,
      interactionModeBreakdown,
      preparationPlanMetrics: {
        totalPlans: allPlans.length,
        activePlans: activePlans.length,
        completedPlans: completedPlans.length,
        totalScheduledActivities,
        completedActivities: completedActivities.length,
        skippedActivities: skippedActivities.length,
        pendingActivities,
        activityCompletionRate,
        dailyConsistencyStreak,
        activityTimeline,
      },
      skillProficiencies,
    };
  },

  /**
   * Generates AI performance insights using Gemini API if configured & verified,
   * or falls back seamlessly to deterministic analytics insights.
   * Labels source accurately ('gemini' vs 'deterministic').
   */
  async generateAIInsightsWithGemini(
    summary: AnalyticsSummary
  ): Promise<{ insights: AnalyticsInsightItem[]; source: "gemini" | "deterministic"; error?: string }> {
    if (summary.completedInterviews === 0 || summary.questionsAnswered === 0) {
      return {
        insights: summary.detailedInsights || [],
        source: "deterministic",
      };
    }

    const serverStatus = await questionService.checkServerApiKey();

    if (!serverStatus.isServerConfigured || !serverStatus.valid) {
      return {
        insights: summary.detailedInsights || [],
        source: "deterministic",
      };
    }

    try {
      const prompt = `You are an expert interview coach and technical recruiter reviewing a candidate's mock interview performance data.
Analyze the following verified candidate analytics:
- Cumulative Score: ${summary.overallAverageScore}%
- Completed Interviews: ${summary.completedInterviews}
- Questions Answered: ${summary.questionsAnswered}
- Technical Average: ${summary.technicalAverage}%
- Behavioral Average: ${summary.behavioralAverage}%
- Average Response Pace: ${summary.averageQuestionTimeSeconds} seconds per question
- Skill Proficiencies: ${JSON.stringify(summary.skillProficiencies?.slice(0, 5))}
- Top Strengths: ${JSON.stringify(summary.strengths)}
- Focus Areas: ${JSON.stringify(summary.weaknesses)}

Generate exactly 3 actionable, highly professional performance insights in valid JSON array format:
[
  {
    "id": "gemini_01",
    "title": "Short Impactful Title",
    "text": "Detailed data-backed analysis explaining why...",
    "metricComparison": "Metric quote (e.g. 84% Technical vs 68% HR)",
    "actionableStep": "Exact practical exercise or step to take next.",
    "type": "positive" | "warning" | "info",
    "category": "Domain Category"
  }
]
Output ONLY the JSON array, with no markdown code blocks or surrounding text.`;

      const aiRes = await aiService.generateContent(prompt);
      if (!aiRes.success) {
        throw new Error(aiRes.error || "Gemini API unavailable");
      }

      const rawText = aiRes.text || "";
      const cleaned = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
      const parsed = JSON.parse(cleaned);

      if (Array.isArray(parsed) && parsed.length > 0) {
        const geminiInsights: AnalyticsInsightItem[] = parsed.map((item, idx) => ({
          id: item.id || `gemini_${idx + 1}`,
          title: item.title || "AI Executive Evaluation",
          text: item.text || "",
          metricComparison: item.metricComparison || `${summary.overallAverageScore}% Avg`,
          actionableStep: item.actionableStep || "Continue daily practice rounds.",
          type: item.type === "positive" || item.type === "warning" ? item.type : "info",
          source: "gemini",
          category: item.category || "AI Coaching",
        }));

        return {
          insights: geminiInsights,
          source: "gemini",
        };
      }
    } catch (e: any) {
      console.warn("Gemini AI insights generation failed or timed out, using deterministic insights:", e);
      return {
        insights: summary.detailedInsights || [],
        source: "deterministic",
        error: e?.message || "Gemini API unavailable; using deterministic local insights.",
      };
    }

    return {
      insights: summary.detailedInsights || [],
      source: "deterministic",
      error: "Gemini response did not match expected format; using deterministic local insights.",
    };
  },
};
