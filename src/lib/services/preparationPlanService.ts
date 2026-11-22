import { storage } from "@/lib/storage";
import { SEED_PREPARATION_PLANS } from "@/lib/mock-data";
import { planEngine } from "@/data/generators/planEngine";
import { notificationService } from "./notificationService";
import { authService } from "./authService";
import { PreparationPlan, PlanActivity } from "@/types";

function getPlansKey(userId?: string): string {
  const user = authService.getCurrentUser();
  const uid = userId || user?.id || "user_demo_01";
  return uid === "user_demo_01" ? "preparation_plans_demo" : `user_plans_${uid}`;
}

export const preparationPlanService = {
  getPlans(): PreparationPlan[] {
    const user = authService.getCurrentUser();
    const isDemo = !user || user.id === "user_demo_01" || user.email === "arjun.sharma@college.edu";
    const key = getPlansKey(user?.id);

    if (isDemo) {
      const list = storage.get<PreparationPlan[]>(key, SEED_PREPARATION_PLANS);
      if (!list || list.length === 0) {
        storage.set(key, SEED_PREPARATION_PLANS);
        return SEED_PREPARATION_PLANS;
      }
      return list;
    }

    // New/registered users start with an EMPTY plans collection (NO DEMO PLANS)
    return storage.get<PreparationPlan[]>(key, []);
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
    difficulty: 'Beginner' | 'Intermediate' | 'Intensive';
    targetSkills: string[];
  }): PreparationPlan {
    const user = authService.getCurrentUser();
    const userId = user?.id || "user_demo_01";
    const plans = this.getPlans();
    const key = getPlansKey(userId);

    // Generate intelligent multi-stage roadmap using planEngine
    const newPlan = planEngine.generatePlan({
      userId,
      targetCompany: params.targetCompany,
      jobRole: params.jobRole,
      totalDays: params.totalDays,
      dailyHours: params.dailyHours,
      difficulty: params.difficulty,
      targetSkills: params.targetSkills,
    });

    // Mark previous active plans as paused
    const updatedPlans = plans.map((p) => (p.status === "active" ? { ...p, status: "paused" as const } : p));
    updatedPlans.unshift(newPlan);
    storage.set(key, updatedPlans);

    // Trigger notification
    notificationService.addNotification({
      userId: newPlan.userId,
      title: `Preparation Plan Created: ${newPlan.title}`,
      message: `Your ${params.totalDays}-day preparation roadmap for ${params.targetCompany} is active. Day 1 tasks are scheduled!`,
      type: "plan",
      read: false,
      actionUrl: "/preparation-plans",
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

  toggleActivity(planId: string, activityId: string): PreparationPlan | null {
    const user = authService.getCurrentUser();
    const plans = this.getPlans();
    const key = getPlansKey(user?.id);
    const planIndex = plans.findIndex((p) => p.id === planId);
    if (planIndex === -1) return null;

    const plan = plans[planIndex];
    let completedCount = 0;
    let justCompletedTitle = "";

    const updatedActivities = plan.activities.map((act) => {
      if (act.id === activityId) {
        const nextState = !act.completed;
        if (nextState) {
          completedCount++;
          justCompletedTitle = act.title;
        }
        return {
          ...act,
          completed: nextState,
          skipped: nextState ? false : act.skipped,
          completedAt: nextState ? new Date().toISOString() : undefined,
        };
      }
      if (act.completed) completedCount++;
      return act;
    });

    const isAllDone = completedCount === updatedActivities.length;

    const updatedPlan: PreparationPlan = {
      ...plan,
      activities: updatedActivities,
      completedCount,
      status: isAllDone ? "completed" : plan.status,
      updatedAt: new Date().toISOString(),
    };

    plans[planIndex] = updatedPlan;
    storage.set(key, plans);

    if (justCompletedTitle) {
      notificationService.addNotification({
        userId: plan.userId,
        title: "Task Completed! ✓",
        message: `You completed "${justCompletedTitle}". Keep up the momentum!`,
        type: "plan",
        read: false,
        actionUrl: "/preparation-plans",
      });
    }

    return updatedPlan;
  },

  completeActivity(planId: string, activityId: string): PreparationPlan | null {
    const user = authService.getCurrentUser();
    const plans = this.getPlans();
    const key = getPlansKey(user?.id);
    const planIndex = plans.findIndex((p) => p.id === planId);
    if (planIndex === -1) return null;

    const plan = plans[planIndex];
    let completedCount = 0;
    let justCompletedTitle = "";

    const updatedActivities = plan.activities.map((act) => {
      if (act.id === activityId) {
        completedCount++;
        justCompletedTitle = act.title;
        return {
          ...act,
          completed: true,
          skipped: false,
          completedAt: new Date().toISOString(),
        };
      }
      if (act.completed) completedCount++;
      return act;
    });

    const isAllDone = completedCount === updatedActivities.length;
    const updatedPlan: PreparationPlan = {
      ...plan,
      activities: updatedActivities,
      completedCount,
      status: isAllDone ? "completed" : plan.status,
      updatedAt: new Date().toISOString(),
    };

    plans[planIndex] = updatedPlan;
    storage.set(key, plans);

    if (justCompletedTitle) {
      notificationService.addNotification({
        userId: plan.userId,
        title: "Syllabus Milestone Achieved! ✓",
        message: `Interview practice activity "${justCompletedTitle}" was marked complete.`,
        type: "plan",
        read: false,
        actionUrl: "/preparation-plans",
      });
    }

    return updatedPlan;
  },

  skipActivity(planId: string, activityId: string): PreparationPlan | null {
    const user = authService.getCurrentUser();
    const plans = this.getPlans();
    const key = getPlansKey(user?.id);
    const planIndex = plans.findIndex((p) => p.id === planId);
    if (planIndex === -1) return null;

    const plan = plans[planIndex];
    const updatedActivities = plan.activities.map((act) =>
      act.id === activityId ? { ...act, skipped: true, completed: false } : act
    );
    const completedCount = updatedActivities.filter((a) => a.completed).length;

    const updatedPlan: PreparationPlan = {
      ...plan,
      activities: updatedActivities,
      completedCount,
      updatedAt: new Date().toISOString(),
    };

    plans[planIndex] = updatedPlan;
    storage.set(key, plans);
    return updatedPlan;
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
    };

    plan.activities.push(newActivity);
    plan.totalActivitiesCount = plan.activities.length;
    plan.updatedAt = new Date().toISOString();
    storage.set(key, plans);
    return plan;
  },
};
