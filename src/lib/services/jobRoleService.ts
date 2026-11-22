import { storage } from "@/lib/storage";
import { SEED_JOB_ROLES } from "@/lib/mock-data";
import { JobRole } from "@/types";

const ROLES_KEY = "job_roles_catalog";

export const jobRoleService = {
  getJobRoles(): JobRole[] {
    const list = storage.get<JobRole[]>(ROLES_KEY, SEED_JOB_ROLES);
    // Upgrade if legacy seed (7 or fewer) was stored
    if (!list || list.length <= 7) {
      storage.set(ROLES_KEY, SEED_JOB_ROLES);
      return SEED_JOB_ROLES;
    }
    return list;
  },

  getJobRoleById(id: string): JobRole | undefined {
    return this.getJobRoles().find((r) => r.id === id);
  },

  getJobRolesByCompany(companyNameOrId: string): JobRole[] {
    const lower = companyNameOrId.toLowerCase();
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
    return ["All", ...Array.from(set).sort()];
  },

  toggleBookmark(id: string): JobRole[] {
    const roles = this.getJobRoles().map((r) =>
      r.id === id ? { ...r, bookmarked: !r.bookmarked } : r
    );
    storage.set(ROLES_KEY, roles);
    return roles;
  },

  searchJobRoles(query: string = "", category: string = "All", difficulty: string = "All"): JobRole[] {
    const q = query.trim().toLowerCase();
    return this.getJobRoles().filter((r) => {
      const matchesSearch =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.companyName.toLowerCase().includes(q) ||
        r.requiredSkills.some((s) => s.toLowerCase().includes(q)) ||
        (r.department && r.department.toLowerCase().includes(q)) ||
        (r.interviewTopics && r.interviewTopics.some((t) => t.toLowerCase().includes(q)));

      const matchesCat = category === "All" || r.category === category;
      const matchesDiff = difficulty === "All" || r.difficulty.toLowerCase() === difficulty.toLowerCase();

      return matchesSearch && matchesCat && matchesDiff;
    });
  },
};
