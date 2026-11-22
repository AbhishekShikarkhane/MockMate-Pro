import { COMPANIES_DATASET } from "../datasets/companies";
import { JOB_ROLES_DATASET } from "../datasets/jobRoles";
import { SKILLS_DATASET } from "../datasets/skills";
import { QUESTIONS_DATASET } from "../datasets/questions";
import { PREPARATION_PLANS_DATASET } from "../datasets/preparationPlans";
import { INTERVIEW_SESSIONS_DATASET } from "../datasets/interviewSessions";
import { storage } from "@/lib/storage";

export {
  COMPANIES_DATASET,
  JOB_ROLES_DATASET,
  SKILLS_DATASET,
  QUESTIONS_DATASET,
  PREPARATION_PLANS_DATASET,
  INTERVIEW_SESSIONS_DATASET,
};

export const SEED_KEYS = {
  COMPANIES: "companies_catalog",
  JOB_ROLES: "job_roles_catalog",
  QUESTIONS: "questions_bank",
  PLANS: "preparation_plans",
  SESSIONS: "interview_sessions",
  SKILLS: "mockmate_skills_catalog",
};

/**
 * Ensures centralized datasets are populated into local storage.
 * If storage is empty or contains legacy minimal seed data, it upgrades to the full dataset.
 */
export function ensureDatasetsInitialized(): void {
  if (typeof window === "undefined") return;

  // Companies (upgrade if <= 6 companies)
  const currentCompanies = storage.get<any[]>(SEED_KEYS.COMPANIES, []);
  if (!currentCompanies || currentCompanies.length <= 6) {
    storage.set(SEED_KEYS.COMPANIES, COMPANIES_DATASET);
  }

  // Job Roles (upgrade if <= 7 roles)
  const currentRoles = storage.get<any[]>(SEED_KEYS.JOB_ROLES, []);
  if (!currentRoles || currentRoles.length <= 7) {
    storage.set(SEED_KEYS.JOB_ROLES, JOB_ROLES_DATASET);
  }

  // Questions (upgrade if <= 12 questions)
  const currentQuestions = storage.get<any[]>(SEED_KEYS.QUESTIONS, []);
  if (!currentQuestions || currentQuestions.length <= 12) {
    storage.set(SEED_KEYS.QUESTIONS, QUESTIONS_DATASET);
  }

  // Preparation plans (upgrade if <= 1 plan)
  const currentPlans = storage.get<any[]>(SEED_KEYS.PLANS, []);
  if (!currentPlans || currentPlans.length === 0) {
    storage.set(SEED_KEYS.PLANS, PREPARATION_PLANS_DATASET);
  }

  // Sessions (upgrade if empty)
  const currentSessions = storage.get<any[]>(SEED_KEYS.SESSIONS, []);
  if (!currentSessions || currentSessions.length === 0) {
    storage.set(SEED_KEYS.SESSIONS, INTERVIEW_SESSIONS_DATASET);
  }
}
