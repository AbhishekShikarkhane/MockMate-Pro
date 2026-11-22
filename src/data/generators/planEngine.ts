import { PlanActivity, PreparationPlan } from "@/types";

export interface PlanGenerationOptions {
  userId: string;
  targetCompany: string;
  jobRole: string;
  totalDays: number;
  dailyHours: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Intensive';
  targetSkills: string[];
}

export const planEngine = {
  generatePlan(options: PlanGenerationOptions): PreparationPlan {
    const totalDays = Math.max(7, Math.min(60, options.totalDays || 15));
    const primarySkill = options.targetSkills[0] || "Data Structures & Algorithms";
    const secondarySkill = options.targetSkills[1] || "System Design";
    const activities: PlanActivity[] = [];

    // Stage progression breakdown:
    // Days 1 to 25%: Foundations & Core Concepts
    // Days 25% to 50%: Advanced Problem Drills & Concurrency
    // Days 50% to 75%: High-Scale Architecture & Scenario Design
    // Days 75% to 90%: Behavioral & STAR Leadership Rounds
    // Final 10%: Full AI Mock Interviews & Revision Sprint
    for (let day = 1; day <= totalDays; day++) {
      const progressPercent = (day / totalDays) * 100;
      const daySkill = options.targetSkills[(day - 1) % options.targetSkills.length] || primarySkill;

      if (progressPercent <= 25) {
        // Stage 1: Foundations
        activities.push({
          id: `act_${Date.now()}_d${day}_1`,
          dayNumber: day,
          title: `Day ${day}: ${daySkill} Fundamentals & Asymptotic Complexity`,
          description: `Analyze Big-O time and space tradeoffs for ${daySkill}. Review primary data structures and complete introductory drills for ${options.targetCompany}.`,
          category: "technical",
          estimatedDuration: Math.round(options.dailyHours * 45),
          completed: false,
          skipped: false,
        });
      } else if (progressPercent <= 50) {
        // Stage 2: Deep Problem Solving
        activities.push({
          id: `act_${Date.now()}_d${day}_1`,
          dayNumber: day,
          title: `Day ${day}: Advanced ${daySkill} Coding & Edge-Case Formulation`,
          description: `Tackle hard algorithmic scenarios and concurrency patterns for ${daySkill} commonly asked in ${options.targetCompany} technical screens.`,
          category: "coding",
          estimatedDuration: Math.round(options.dailyHours * 45),
          completed: false,
          skipped: false,
        });
      } else if (progressPercent <= 75) {
        // Stage 3: Architecture & System Scenarios
        activities.push({
          id: `act_${Date.now()}_d${day}_1`,
          dayNumber: day,
          title: `Day ${day}: ${secondarySkill} & High-Throughput System Design`,
          description: `Design scalable, fault-tolerant microservices for ${options.jobRole} at ${options.targetCompany}. Focus on caching tiers and database partitioning.`,
          category: "technical",
          estimatedDuration: Math.round(options.dailyHours * 45),
          completed: false,
          skipped: false,
        });
      } else if (progressPercent <= 90) {
        // Stage 4: Behavioral & STAR
        activities.push({
          id: `act_${Date.now()}_d${day}_1`,
          dayNumber: day,
          title: `Day ${day}: Behavioral Leadership & STAR Method Drills`,
          description: `Formulate structured stories covering technical conflicts, production outages, and leadership alignment tailored to ${options.targetCompany}'s operating principles.`,
          category: "behavioral",
          estimatedDuration: Math.round(options.dailyHours * 40),
          completed: false,
          skipped: false,
        });
      } else {
        // Stage 5: Final Review
        activities.push({
          id: `act_${Date.now()}_d${day}_1`,
          dayNumber: day,
          title: `Day ${day}: Full Technical Synthesis & Weakness Remediation`,
          description: `Review diagnostic evaluation reports from previous mock rounds, re-solve missed boundary conditions, and solidify confidence.`,
          category: "revision",
          estimatedDuration: Math.round(options.dailyHours * 35),
          completed: false,
          skipped: false,
        });
      }

      // Add a periodic Mock Interview checkpoint every 4 days or on final day
      if (day % 4 === 0 || day === totalDays) {
        activities.push({
          id: `act_${Date.now()}_d${day}_mock`,
          dayNumber: day,
          title: `Day ${day}: ${options.targetCompany} Benchmark AI Mock Interview`,
          description: `Simulate a full ${options.jobRole} interview round under time constraints. Benchmark verbal pacing, technical rigor, and confidence.`,
          category: "mock-interview",
          estimatedDuration: Math.round(options.dailyHours * 25),
          completed: false,
          skipped: false,
        });
      }
    }

    return {
      id: `plan_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId: options.userId || "user_demo_01",
      title: `${options.targetCompany} ${options.jobRole} ${totalDays}-Day Sprint`,
      targetCompany: options.targetCompany,
      jobRole: options.jobRole,
      totalDays,
      currentDay: 1,
      dailyHours: options.dailyHours,
      difficulty: options.difficulty,
      targetSkills: options.targetSkills,
      startDate: new Date().toISOString(),
      activities,
      completedCount: 0,
      totalActivitiesCount: activities.length,
      status: "active",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },
};
