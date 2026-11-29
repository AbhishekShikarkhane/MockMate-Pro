import { storage } from "@/lib/storage";
import { SEED_JOB_ROLES } from "@/lib/mock-data";
import { authService } from "./authService";
import { profileService } from "./profileService";
import { JobRole } from "@/types";

const ROLES_KEY = "job_roles_catalog";

function getRoleBookmarksKey(): string {
  const user = authService.getCurrentUser();
  return user ? `role_bookmarks_${user.id}` : "role_bookmarks_guest";
}

const DIFFICULTY_RANK: Record<string, number> = {
  Hard: 3,
  Medium: 2,
  Easy: 1,
};

export type JobRoleSortOption =
  | "default"
  | "title_asc"
  | "salary_desc"
  | "salary_asc"
  | "difficulty_desc"
  | "prep_asc"
  | "questions_desc"
  | "bookmarked";

export interface JobRoleFilterOptions {
  query?: string;
  category?: string;
  company?: string;
  experienceLevel?: string;
  difficulty?: string;
  skill?: string;
  bookmarkedOnly?: boolean;
  sortBy?: JobRoleSortOption;
}

export function parseSalaryRangeLpa(salaryText: string): { min: number; max: number; mid: number } {
  const matches = (salaryText || "").match(/\d+(\.\d+)?/g);
  if (!matches || matches.length === 0) return { min: 0, max: 0, mid: 0 };
  const nums = matches.map(Number).filter((n) => !isNaN(n));
  if (nums.length === 0) return { min: 0, max: 0, mid: 0 };
  const min = nums[0];
  const max = nums.length > 1 ? nums[1] : nums[0];
  return { min, max, mid: (min + max) / 2 };
}

export const jobRoleService = {
  getJobRoles(): JobRole[] {
    try {
      const stored = storage.get<JobRole[] | null>(ROLES_KEY, null);
      const userBookmarks = storage.get<Record<string, boolean> | null>(getRoleBookmarksKey(), null);

      let merged: JobRole[];
      if (!stored || !Array.isArray(stored) || stored.length <= 7) {
        merged = SEED_JOB_ROLES.map((r) => ({ ...r }));
        storage.set(ROLES_KEY, merged);
      } else {
        const storedMap = new Map<string, JobRole>();
        stored.forEach((r) => {
          if (r && r.id) storedMap.set(r.id, r);
        });

        merged = SEED_JOB_ROLES.map((seed) => {
          const prev = storedMap.get(seed.id);
          return {
            ...seed,
            ...(prev || {}),
            bookmarked: prev?.bookmarked ?? seed.bookmarked,
          };
        });

        stored.forEach((r) => {
          if (r && r.id && !SEED_JOB_ROLES.some((s) => s.id === r.id)) {
            merged.push(r);
          }
        });
      }

      if (userBookmarks) {
        merged = merged.map((r) => ({
          ...r,
          bookmarked: Object.prototype.hasOwnProperty.call(userBookmarks, r.id)
            ? Boolean(userBookmarks[r.id])
            : Boolean(r.bookmarked),
        }));
      }

      return merged;
    } catch {
      return SEED_JOB_ROLES.map((r) => ({ ...r }));
    }
  },

  getJobRoleById(id: string): JobRole | undefined {
    const target = (id || "").trim().toLowerCase();
    if (!target) return undefined;
    return this.getJobRoles().find(
      (r) => r.id.toLowerCase() === target || r.title.toLowerCase() === target
    );
  },

  getJobRolesByCompany(companyNameOrId: string): JobRole[] {
    const lower = (companyNameOrId || "").trim().toLowerCase();
    if (!lower) return [];
    return this.getJobRoles().filter(
      (r) =>
        r.companyId?.toLowerCase() === lower ||
        r.companyName.toLowerCase() === lower ||
        r.companyName.toLowerCase().includes(lower)
    );
  },

  getCategories(): string[] {
    const roles = this.getJobRoles();
    const set = new Set<string>();
    roles.forEach((r) => {
      if (r.category) set.add(r.category);
    });
    return ["All", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  },

  getCompanyNames(): string[] {
    const roles = this.getJobRoles();
    const set = new Set<string>();
    roles.forEach((r) => {
      if (r.companyName) set.add(r.companyName);
    });
    return ["All", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  },

  getSkillsList(limit: number = 25): string[] {
    const roles = this.getJobRoles();
    const freq = new Map<string, number>();
    roles.forEach((r) => {
      r.requiredSkills.forEach((s) => {
        freq.set(s, (freq.get(s) || 0) + 1);
      });
    });
    return [
      "All",
      ...Array.from(freq.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, limit)
        .map(([sk]) => sk),
    ];
  },

  toggleBookmark(id: string): JobRole[] {
    const current = this.getJobRoles();
    const target = current.find((r) => r.id === id);
    const nextState = !(target?.bookmarked);

    const bookmarks = storage.get<Record<string, boolean>>(getRoleBookmarksKey(), {});
    bookmarks[id] = nextState;
    storage.set(getRoleBookmarksKey(), bookmarks);

    const updated = current.map((r) => (r.id === id ? { ...r, bookmarked: nextState } : r));
    storage.set(ROLES_KEY, updated);
    return updated;
  },

  setTargetRole(roleTitle: string, companyName?: string): string {
    const profile = profileService.getProfile();
    const cleanRole = roleTitle.trim();
    if (!cleanRole) return profile.careerGoals?.targetJobRole || "";

    const existingCompanies = profile.careerGoals?.preferredCompanies || [];
    const nextPreferred = companyName
      ? [companyName.trim(), ...existingCompanies.filter((c) => c.toLowerCase() !== companyName.trim().toLowerCase())].slice(0, 8)
      : existingCompanies;

    profileService.saveProfile({
      careerGoals: {
        ...profile.careerGoals,
        targetJobRole: cleanRole,
        preferredCompanies: nextPreferred,
      },
    });
    return cleanRole;
  },

  getTargetRole(): string {
    try {
      return profileService.getProfile().careerGoals?.targetJobRole || "";
    } catch {
      return "";
    }
  },

  searchJobRoles(query: string = "", category: string = "All", difficulty: string = "All"): JobRole[] {
    return this.filterAndSortRoles({ query, category, difficulty });
  },

  filterAndSortRoles(options: JobRoleFilterOptions = {}): JobRole[] {
    const q = (options.query || "").trim().toLowerCase();
    const category = options.category || "All";
    const company = (options.company || "All").trim();
    const experienceLevel = options.experienceLevel || "All";
    const difficulty = options.difficulty || "All";
    const skill = options.skill || "All";
    const bookmarkedOnly = Boolean(options.bookmarkedOnly);
    const sortBy = options.sortBy || "default";

    const filtered = this.getJobRoles().filter((r) => {
      const matchesSearch =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.companyName.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.requiredSkills.some((s) => s.toLowerCase().includes(q)) ||
        (r.preferredSkills && r.preferredSkills.some((s) => s.toLowerCase().includes(q))) ||
        (r.department && r.department.toLowerCase().includes(q)) ||
        (r.responsibilities && r.responsibilities.some((resp) => resp.toLowerCase().includes(q))) ||
        (r.interviewTopics && r.interviewTopics.some((t) => t.toLowerCase().includes(q)));

      const matchesCat = category === "All" || r.category === category;
      const matchesCompany =
        company === "All" ||
        r.companyId.toLowerCase() === company.toLowerCase() ||
        r.companyName.toLowerCase() === company.toLowerCase();
      const matchesExp =
        experienceLevel === "All" || r.experienceLevel.toLowerCase() === experienceLevel.toLowerCase();
      const matchesDiff =
        difficulty === "All" || r.difficulty.toLowerCase() === difficulty.toLowerCase();
      const matchesSkill =
        skill === "All" ||
        r.requiredSkills.some((s) => s.toLowerCase() === skill.toLowerCase()) ||
        (r.preferredSkills && r.preferredSkills.some((s) => s.toLowerCase() === skill.toLowerCase()));
      const matchesBookmarked = !bookmarkedOnly || Boolean(r.bookmarked);

      return (
        matchesSearch &&
        matchesCat &&
        matchesCompany &&
        matchesExp &&
        matchesDiff &&
        matchesSkill &&
        matchesBookmarked
      );
    });

    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
    return [...filtered].sort((a, b) => {
      if (sortBy === "title_asc") return collator.compare(a.title, b.title);
      if (sortBy === "salary_desc") {
        const diff = parseSalaryRangeLpa(b.averageSalary).mid - parseSalaryRangeLpa(a.averageSalary).mid;
        return diff !== 0 ? diff : collator.compare(a.title, b.title);
      }
      if (sortBy === "salary_asc") {
        const diff = parseSalaryRangeLpa(a.averageSalary).mid - parseSalaryRangeLpa(b.averageSalary).mid;
        return diff !== 0 ? diff : collator.compare(a.title, b.title);
      }
      if (sortBy === "difficulty_desc") {
        const diff = (DIFFICULTY_RANK[b.difficulty] || 0) - (DIFFICULTY_RANK[a.difficulty] || 0);
        return diff !== 0 ? diff : collator.compare(a.title, b.title);
      }
      if (sortBy === "prep_asc") {
        const diff = (a.suggestedPreparationDays || 30) - (b.suggestedPreparationDays || 30);
        return diff !== 0 ? diff : collator.compare(a.title, b.title);
      }
      if (sortBy === "questions_desc") {
        const diff = (b.questionCount || 0) - (a.questionCount || 0);
        return diff !== 0 ? diff : collator.compare(a.title, b.title);
      }
      if (sortBy === "bookmarked") {
        const diff = Number(Boolean(b.bookmarked)) - Number(Boolean(a.bookmarked));
        return diff !== 0 ? diff : collator.compare(a.title, b.title);
      }
      return 0;
    });
  },
};
