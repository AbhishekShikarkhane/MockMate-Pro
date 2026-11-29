import { storage } from "@/lib/storage";
import { SEED_PREPARATION_PLANS } from "@/lib/mock-data";
import { planEngine } from "@/data/generators/planEngine";
import { notificationService } from "./notificationService";
import { authService } from "./authService";
import { interviewService } from "./interviewService";
import { evaluationEngine } from "@/data/generators/evaluationEngine";
import { QUESTIONS_DATASET } from "@/data/datasets/questions";
import {
  PreparationPlan,
  PlanActivity,
  PlanDayProgress,
  ActivityAnswer,
  DayStatus,
  InterviewQuestion,
  InterviewAnswer,
} from "@/types";

function getPlansKey(userId?: string): string {
  const user = authService.getCurrentUser();
  const uid = userId || user?.id || "user_demo_01";
  return uid === "user_demo_01" ? "preparation_plans_demo" : `user_plans_${uid}`;
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function assignQuestionsToActivity(
  act: PlanActivity,
  company: string,
  role: string
): InterviewQuestion[] {
  const cat = act.category;
  const pool = QUESTIONS_DATASET.filter((q) => {
    if (cat === "mock-interview") return true;
    if (cat === "coding") return q.category === "coding" || q.category === "technical";
    if (cat === "behavioral") return q.category === "behavioral";
    if (cat === "hr") return q.category === "hr";
    return q.category === "technical" || q.category === "coding";
  });

  const count = cat === "mock-interview" ? 3 : 2;
  const selected: InterviewQuestion[] = [];
  const startIdx = Math.abs(hashCode(act.id || act.title)) % Math.max(1, pool.length);

  for (let i = 0; i < count; i++) {
    const q = pool[(startIdx + i) % pool.length];
    if (q) {
      selected.push({
        ...q,
        id: `${act.id}_q${i + 1}`,
        company: company || q.company,
        jobRole: role || q.jobRole,
        source: "seeded",
      });
    }
  }
  return selected;
}

function enrichPlanWithQuestions(plan: PreparationPlan): boolean {
  let modified = false;
  for (const act of plan.activities) {
    if (!act.questions || act.questions.length === 0) {
      act.questions = assignQuestionsToActivity(act, plan.targetCompany, plan.jobRole);
      modified = true;
    }
    if (!act.answers) {
      act.answers = {};
      modified = true;
    }
    // If activity was marked completed in seed data, ensure its questions have realistic answers recorded
    if (act.completed && Object.keys(act.answers).length === 0 && act.questions) {
      for (const q of act.questions) {
        act.answers[q.id] = {
          questionId: q.id,
          answer: q.expectedAnswer || "Completed practice solution covering optimal complexity, edge cases, and design tradeoffs.",
          skipped: false,
          submittedAt: act.completedAt || plan.startDate || new Date().toISOString(),
          score: 88,
        };
      }
      act.status = "COMPLETED";
      act.score = 88;
      modified = true;
    }
    if (!act.status) {
      act.status = act.completed ? "COMPLETED" : act.skipped ? "SKIPPED" : "NOT_STARTED";
      modified = true;
    }
  }
  return modified;
}

export const preparationPlanService = {
  getPlans(): PreparationPlan[] {
    const user = authService.getCurrentUser();
    const isDemo = !user || user.id === "user_demo_01" || user.email === "arjun.sharma@college.edu";
    const key = getPlansKey(user?.id);

    let list: PreparationPlan[];
    if (isDemo) {
      list = storage.get<PreparationPlan[]>(key, SEED_PREPARATION_PLANS);
      if (!list || list.length === 0) {
        list = SEED_PREPARATION_PLANS;
      }
    } else {
      list = storage.get<PreparationPlan[]>(key, []);
    }

    // Ensure all activities have questions & answers initialized
    let anyModified = false;
    for (const plan of list) {
      if (enrichPlanWithQuestions(plan)) {
        anyModified = true;
      }
    }
    if (anyModified) {
      storage.set(key, list);
    }

    return list;
  },

  getActivePlan(): PreparationPlan | undefined {
    const plans = this.getPlans();
    if (plans.length === 0) return undefined;
    return plans.find((p) => p.status === "active") || plans[0];
  },

  getPlanById(id: string): PreparationPlan | undefined {
    return this.getPlans().find((p) => p.id === id);
  },

  createPlan(params: {
    targetCompany: string;
    jobRole: string;
    totalDays: number;
    dailyHours: number;
    difficulty: "Beginner" | "Intermediate" | "Intensive";
    targetSkills: string[];
  }): PreparationPlan {
    const user = authService.getCurrentUser();
    const userId = user?.id || "user_demo_01";
    const plans = this.getPlans();
    const key = getPlansKey(userId);

    const newPlan = planEngine.generatePlan({
      userId,
      targetCompany: params.targetCompany,
      jobRole: params.jobRole,
      totalDays: params.totalDays,
      dailyHours: params.dailyHours,
      difficulty: params.difficulty,
      targetSkills: params.targetSkills,
    });

    // Populate persistent questions for each activity
    enrichPlanWithQuestions(newPlan);

    const updatedPlans = plans.map((p) =>
      p.status === "active" ? { ...p, status: "paused" as const } : p
    );
    updatedPlans.unshift(newPlan);
    storage.set(key, updatedPlans);

    notificationService.addNotification({
      userId: newPlan.userId,
      title: `Preparation Plan Created: ${newPlan.title}`,
      message: `Your ${params.totalDays}-day preparation roadmap for ${params.targetCompany} is active. Day 1 tasks are scheduled!`,
      type: "plan",
      read: false,
      actionUrl: `/preparation-plans/${newPlan.id}`,
    });

    return newPlan;
  },

  updatePlan(
    planId: string,
    updates: Partial<Pick<PreparationPlan, "title" | "dailyHours" | "difficulty" | "targetSkills" | "currentDay">>
  ): PreparationPlan | null {
    const user = authService.getCurrentUser();
    const plans = this.getPlans();
    const key = getPlansKey(user?.id);
    const idx = plans.findIndex((p) => p.id === planId);
    if (idx === -1) return null;

    const updated: PreparationPlan = {
      ...plans[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    plans[idx] = updated;
    storage.set(key, plans);
    return updated;
  },

  getActivity(planId: string, activityId: string): { plan: PreparationPlan; activity: PlanActivity } | null {
    const plan = this.getPlanById(planId);
    if (!plan) return null;
    const activity = plan.activities.find((a) => a.id === activityId);
    if (!activity) return null;
    return { plan, activity };
  },

  saveActivityAnswer(
    planId: string,
    activityId: string,
    questionId: string,
    answerText: string,
    skipped: boolean = false
  ): { plan: PreparationPlan; activity: PlanActivity } | null {
    const user = authService.getCurrentUser();
    const plans = this.getPlans();
    const key = getPlansKey(user?.id);
    const plan = plans.find((p) => p.id === planId);
    if (!plan) return null;

    const act = plan.activities.find((a) => a.id === activityId);
    if (!act) return null;

    if (!act.answers) act.answers = {};

    act.answers[questionId] = {
      questionId,
      answer: answerText,
      skipped,
      submittedAt: new Date().toISOString(),
    };

    // If still marked not-started, transition to IN_PROGRESS
    if (!act.completed && !act.skipped) {
      act.status = "IN_PROGRESS";
    }

    plan.updatedAt = new Date().toISOString();
    storage.set(key, plans);
    return { plan, activity: act };
  },

  completeActivity(planId: string, activityId: string): PreparationPlan | null {
    const user = authService.getCurrentUser();
    const plans = this.getPlans();
    const key = getPlansKey(user?.id);
    const plan = plans.find((p) => p.id === planId);
    if (!plan) return null;

    const act = plan.activities.find((a) => a.id === activityId);
    if (!act) return null;

    act.completed = true;
    act.skipped = false;
    act.status = "COMPLETED";
    act.completedAt = new Date().toISOString();

    // Calculate score from answers if questions exist
    const questions = act.questions || [];
    const answersMap = act.answers || {};
    let totalScore = 0;
    let scoredCount = 0;

    const sessionAnswers: InterviewAnswer[] = [];

    for (const q of questions) {
      const a = answersMap[q.id];
      if (a && !a.skipped && a.answer && a.answer.trim().length > 0) {
        const evalResult = evaluationEngine.evaluateAnswer(q, a.answer, 60);
        a.score = evalResult.score;
        totalScore += evalResult.score;
        scoredCount++;

        sessionAnswers.push({
          id: `ans_${act.id}_${q.id}`,
          questionId: q.id,
          questionText: q.text,
          category: q.category,
          answer: a.answer,
          skipped: false,
          status: "ANSWERED",
          timeSpentSeconds: 60,
          score: evalResult.score,
          aiEvaluation: evalResult,
          submittedAt: a.submittedAt || new Date().toISOString(),
        });
      } else if (a && a.skipped) {
        sessionAnswers.push({
          id: `ans_${act.id}_${q.id}`,
          questionId: q.id,
          questionText: q.text,
          category: q.category,
          answer: "",
          skipped: true,
          status: "SKIPPED",
          timeSpentSeconds: 0,
          score: null,
          aiEvaluation: undefined,
          submittedAt: a.submittedAt || new Date().toISOString(),
        });
      }
    }

    if (scoredCount > 0) {
      act.score = Math.round(totalScore / scoredCount);
    }

    // Synchronize to Interview History and Analytics if activity had real practice answers
    if (sessionAnswers.length > 0) {
      try {
        const session = interviewService.createSession({
          company: plan.targetCompany,
          jobRole: plan.jobRole,
          interviewType: act.category === "mock-interview" ? "mock" : act.category === "coding" ? "coding" : "technical",
          interactionMode: act.category === "mock-interview" ? "video" : "text",
          difficulty: plan.difficulty === "Beginner" ? "easy" : plan.difficulty === "Intensive" ? "hard" : "medium",
          questions,
          planId: plan.id,
          activityId: act.id,
        });

        // Attach submitted answers and complete session in interviewService's authoritative store
        const allSessions = interviewService.getSessions();
        const sKey = user?.id === "user_demo_01" || !user?.id ? "interview_sessions_demo" : `user_sessions_${user?.id}`;
        const found = allSessions.find((s) => s.id === session.id);
        if (found) {
          found.answers = sessionAnswers;
          found.status = "completed";
          found.completedAt = new Date().toISOString();
          found.overallScore = typeof act.score === "number" ? act.score : 0;
          found.answeredCount = scoredCount;
          found.skippedCount = sessionAnswers.filter((sa) => sa.skipped).length;
          found.durationSeconds = scoredCount * 60;
          found.summaryFeedback = `Completed plan activity: "${act.title}". Candidate answered ${scoredCount} of ${questions.length} prompt(s).`;
          storage.set(sKey, allSessions);
        }
      } catch (e) {
        console.warn("Failed to create interview session from completed activity:", e);
      }
    }

    // Recalculate plan completion
    plan.completedCount = plan.activities.filter((a) => a.completed).length;
    if (plan.completedCount === plan.activities.length) {
      plan.status = "completed";
    }

    plan.updatedAt = new Date().toISOString();
    storage.set(key, plans);

    notificationService.addNotification({
      userId: plan.userId,
      title: "Preparation Activity Completed! ✓",
      message: `You completed "${act.title}" on Day ${act.dayNumber}. Overall plan is now ${Math.round((plan.completedCount / plan.totalActivitiesCount) * 100)}% complete.`,
      type: "plan",
      read: false,
      actionUrl: `/preparation-plans/${plan.id}`,
    });

    return plan;
  },

  skipActivity(planId: string, activityId: string): PreparationPlan | null {
    const user = authService.getCurrentUser();
    const plans = this.getPlans();
    const key = getPlansKey(user?.id);
    const plan = plans.find((p) => p.id === planId);
    if (!plan) return null;

    const act = plan.activities.find((a) => a.id === activityId);
    if (!act) return null;

    act.skipped = true;
    act.completed = false;
    act.status = "SKIPPED";

    // Mark all unanswered questions as skipped
    if (act.questions) {
      if (!act.answers) act.answers = {};
      for (const q of act.questions) {
        if (!act.answers[q.id]) {
          act.answers[q.id] = {
            questionId: q.id,
            answer: "",
            skipped: true,
            submittedAt: new Date().toISOString(),
          };
        }
      }
    }

    plan.completedCount = plan.activities.filter((a) => a.completed).length;
    plan.updatedAt = new Date().toISOString();
    storage.set(key, plans);
    return plan;
  },

  resetActivity(planId: string, activityId: string): PreparationPlan | null {
    const user = authService.getCurrentUser();
    const plans = this.getPlans();
    const key = getPlansKey(user?.id);
    const plan = plans.find((p) => p.id === planId);
    if (!plan) return null;

    const act = plan.activities.find((a) => a.id === activityId);
    if (!act) return null;

    act.completed = false;
    act.skipped = false;
    act.status = "NOT_STARTED";
    act.completedAt = undefined;
    act.score = undefined;
    act.answers = {};

    plan.completedCount = plan.activities.filter((a) => a.completed).length;
    plan.updatedAt = new Date().toISOString();
    storage.set(key, plans);
    return plan;
  },

  toggleActivity(planId: string, activityId: string): PreparationPlan | null {
    const { activity } = this.getActivity(planId, activityId) || {};
    if (!activity) return null;
    if (activity.completed) {
      return this.resetActivity(planId, activityId);
    }
    return this.completeActivity(planId, activityId);
  },

  getDayProgress(plan: PreparationPlan, dayNumber: number): PlanDayProgress {
    const dayActs = plan.activities.filter((a) => a.dayNumber === dayNumber);
    const totalActivities = dayActs.length;
    const completedActivities = dayActs.filter((a) => a.completed).length;
    const skippedActivities = dayActs.filter((a) => a.skipped).length;

    let totalQuestions = 0;
    let answeredQuestions = 0;
    let skippedQuestions = 0;

    for (const a of dayActs) {
      const qs = a.questions || [];
      totalQuestions += qs.length;
      const ansMap = a.answers || {};
      for (const q of qs) {
        const ans = ansMap[q.id];
        if (ans) {
          if (ans.skipped) skippedQuestions++;
          else if (ans.answer && ans.answer.trim().length > 0) answeredQuestions++;
        }
      }
    }

    const remainingQuestions = Math.max(0, totalQuestions - answeredQuestions - skippedQuestions);

    let status: DayStatus = "NOT_STARTED";
    if (totalActivities === 0) {
      status = "NOT_STARTED";
    } else if (completedActivities === totalActivities) {
      status = "COMPLETED";
    } else if (skippedActivities === totalActivities) {
      status = "SKIPPED";
    } else if (
      completedActivities > 0 ||
      skippedActivities > 0 ||
      answeredQuestions > 0 ||
      skippedQuestions > 0 ||
      dayActs.some((a) => a.status === "IN_PROGRESS")
    ) {
      status = "IN_PROGRESS";
    } else {
      status = "NOT_STARTED";
    }

    return {
      dayNumber,
      status,
      totalActivities,
      completedActivities,
      skippedActivities,
      totalQuestions,
      answeredQuestions,
      skippedQuestions,
      remainingQuestions,
    };
  },

  getAllDaysProgress(plan: PreparationPlan): PlanDayProgress[] {
    const list: PlanDayProgress[] = [];
    for (let day = 1; day <= plan.totalDays; day++) {
      list.push(this.getDayProgress(plan, day));
    }
    return list;
  },

  setCurrentDay(planId: string, day: number): void {
    const user = authService.getCurrentUser();
    const plans = this.getPlans();
    const key = getPlansKey(user?.id);
    const plan = plans.find((p) => p.id === planId);
    if (plan) {
      plan.currentDay = Math.max(1, Math.min(day, plan.totalDays));
      storage.set(key, plans);
    }
  },

  deletePlan(planId: string): void {
    const user = authService.getCurrentUser();
    const key = getPlansKey(user?.id);
    const plans = this.getPlans().filter((p) => p.id !== planId);
    storage.set(key, plans);
  },

  addActivityToPlan(
    planId: string,
    dayNumber: number,
    title: string,
    description: string,
    category: PlanActivity["category"]
  ): PreparationPlan | null {
    const user = authService.getCurrentUser();
    const plans = this.getPlans();
    const key = getPlansKey(user?.id);
    const plan = plans.find((p) => p.id === planId);
    if (!plan) return null;

    const newActivity: PlanActivity = {
      id: `act_${Date.now()}_custom`,
      dayNumber,
      title,
      description,
      category,
      estimatedDuration: 30,
      completed: false,
      skipped: false,
      status: "NOT_STARTED",
      questions: [],
      answers: {},
    };

    newActivity.questions = assignQuestionsToActivity(newActivity, plan.targetCompany, plan.jobRole);

    plan.activities.push(newActivity);
    plan.totalActivitiesCount = plan.activities.length;
    plan.updatedAt = new Date().toISOString();
    storage.set(key, plans);
    return plan;
  },
};
