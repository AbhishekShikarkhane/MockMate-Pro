import { storage } from "@/lib/storage";
import { SEED_COMPANIES } from "@/lib/mock-data";
import { authService } from "./authService";
import { profileService } from "./profileService";
import { Company, JobRole } from "@/types";

const COMPANIES_KEY = "companies_catalog";

function getBookmarksKey(): string {
  const user = authService.getCurrentUser();
  return user ? `company_bookmarks_${user.id}` : "company_bookmarks_guest";
}

const DIFFICULTY_RANK: Record<string, number> = {
  "Very High": 4,
  High: 3,
  Challenging: 2,
  Moderate: 1,
};

export type CompanySortOption =
  | "default"
  | "name_asc"
  | "name_desc"
  | "roles_desc"
  | "difficulty_desc"
  | "founded_asc"
  | "bookmarked";

export interface CompanyFilterOptions {
  query?: string;
  industry?: string;
  difficulty?: string;
  size?: string;
  region?: string;
  bookmarkedOnly?: boolean;
  sortBy?: CompanySortOption;
}

export function extractCompanyRegion(headquarters: string): string[] {
  const hq = (headquarters || "").toLowerCase();
  const regions: string[] = [];
  if (hq.includes("india") || hq.includes("bengaluru") || hq.includes("hyderabad") || hq.includes("noida") || hq.includes("gurugram") || hq.includes("pune")) {
    regions.push("India Presence");
  }
  if (hq.includes("remote")) {
    regions.push("Remote-First");
  }
  if (
    hq.includes(", ca") ||
    hq.includes(", wa") ||
    hq.includes(", ny") ||
    hq.includes(", tx") ||
    hq.includes(", mt") ||
    hq.includes(", co")
  ) {
    regions.push("United States");
  }
  if (hq.includes("australia") || hq.includes("ireland") || hq.includes("canada") || hq.includes("sweden")) {
    regions.push("Global / International");
  }
  return regions.length > 0 ? regions : ["Global / International"];
}

export const companyService = {
  getCompanies(): Company[] {
    try {
      const stored = storage.get<Company[] | null>(COMPANIES_KEY, null);
      const userBookmarks = storage.get<Record<string, boolean> | null>(getBookmarksKey(), null);

      let merged: Company[];
      if (!stored || !Array.isArray(stored) || stored.length <= 6) {
        merged = SEED_COMPANIES.map((c) => ({ ...c }));
        storage.set(COMPANIES_KEY, merged);
      } else {
        const storedMap = new Map<string, Company>();
        stored.forEach((c) => {
          if (c && c.id) storedMap.set(c.id, c);
        });

        merged = SEED_COMPANIES.map((seed) => {
          const prev = storedMap.get(seed.id);
          return {
            ...seed,
            ...(prev || {}),
            techStack: prev?.techStack && prev.techStack.length > 0 ? prev.techStack : seed.techStack,
            cultureNotes: prev?.cultureNotes && prev.cultureNotes.length > 0 ? prev.cultureNotes : seed.cultureNotes,
            popularRoles: seed.popularRoles,
            interviewProcess: seed.interviewProcess,
            bookmarked: prev?.bookmarked ?? seed.bookmarked,
          };
        });

        // Append any user-created custom companies not present in SEED_COMPANIES
        stored.forEach((c) => {
          if (c && c.id && !SEED_COMPANIES.some((s) => s.id === c.id)) {
            merged.push(c);
          }
        });
      }

      if (userBookmarks) {
        merged = merged.map((c) => ({
          ...c,
          bookmarked: Object.prototype.hasOwnProperty.call(userBookmarks, c.id)
            ? Boolean(userBookmarks[c.id])
            : Boolean(c.bookmarked),
        }));
      }

      return merged;
    } catch {
      return SEED_COMPANIES.map((c) => ({ ...c }));
    }
  },

  getCompanyById(id: string): Company | undefined {
    const target = (id || "").trim().toLowerCase();
    if (!target) return undefined;
    return this.getCompanies().find(
      (c) =>
        c.id.toLowerCase() === target ||
        c.slug.toLowerCase() === target ||
        c.name.toLowerCase() === target
    );
  },

  getCompanyBySlug(slug: string): Company | undefined {
    const target = (slug || "").trim().toLowerCase();
    return this.getCompanies().find((c) => c.slug.toLowerCase() === target || c.id.toLowerCase() === target);
  },

  getIndustries(): string[] {
    const companies = this.getCompanies();
    const set = new Set<string>();
    companies.forEach((c) => {
      if (c.industry) set.add(c.industry);
    });
    return ["All", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  },

  getRegions(): string[] {
    const companies = this.getCompanies();
    const set = new Set<string>();
    companies.forEach((c) => {
      extractCompanyRegion(c.headquarters).forEach((reg) => set.add(reg));
    });
    return ["All", ...Array.from(set).sort()];
  },

  getSizes(): string[] {
    const companies = this.getCompanies();
    const set = new Set<string>();
    companies.forEach((c) => {
      if (c.size) set.add(c.size);
    });
    return ["All", ...Array.from(set)];
  },

  toggleBookmark(id: string): Company[] {
    const current = this.getCompanies();
    const target = current.find((c) => c.id === id);
    const nextState = !(target?.bookmarked);

    const bookmarks = storage.get<Record<string, boolean>>(getBookmarksKey(), {});
    bookmarks[id] = nextState;
    storage.set(getBookmarksKey(), bookmarks);

    const updated = current.map((c) => (c.id === id ? { ...c, bookmarked: nextState } : c));
    storage.set(COMPANIES_KEY, updated);
    return updated;
  },

  setTargetCompany(companyName: string): string[] {
    const profile = profileService.getProfile();
    const cleanName = companyName.trim();
    if (!cleanName) return profile.careerGoals?.preferredCompanies || [];
    const existing = (profile.careerGoals?.preferredCompanies || []).filter(
      (c) => c.toLowerCase() !== cleanName.toLowerCase()
    );
    const updatedPreferred = [cleanName, ...existing].slice(0, 8);
    profileService.saveProfile({
      careerGoals: {
        ...profile.careerGoals,
        preferredCompanies: updatedPreferred,
      },
    });
    return updatedPreferred;
  },

  getTargetCompanies(): string[] {
    try {
      return profileService.getProfile().careerGoals?.preferredCompanies || [];
    } catch {
      return [];
    }
  },

  searchCompanies(query: string = "", industry: string = "All", difficulty: string = "All"): Company[] {
    return this.filterAndSortCompanies({ query, industry, difficulty });
  },

  filterAndSortCompanies(options: CompanyFilterOptions = {}, catalogedRoles: JobRole[] = []): Company[] {
    const q = (options.query || "").trim().toLowerCase();
    const industry = options.industry || "All";
    const difficulty = options.difficulty || "All";
    const size = options.size || "All";
    const region = options.region || "All";
    const bookmarkedOnly = Boolean(options.bookmarkedOnly);
    const sortBy = options.sortBy || "default";

    const roleCountByCompany = new Map<string, number>();
    catalogedRoles.forEach((r) => {
      roleCountByCompany.set(r.companyId, (roleCountByCompany.get(r.companyId) || 0) + 1);
    });

    const filtered = this.getCompanies().filter((c) => {
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q) ||
        c.tagline.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.headquarters.toLowerCase().includes(q) ||
        (c.techStack && c.techStack.some((t) => t.toLowerCase().includes(q))) ||
        c.popularRoles.some((r) => r.toLowerCase().includes(q)) ||
        c.interviewProcess.some((step) => step.toLowerCase().includes(q));

      const matchesIndustry = industry === "All" || c.industry === industry;
      const matchesDiff = difficulty === "All" || c.hiringDifficulty === difficulty;
      const matchesSize = size === "All" || c.size.toLowerCase() === size.toLowerCase();
      const matchesRegion = region === "All" || extractCompanyRegion(c.headquarters).includes(region);
      const matchesBookmarked = !bookmarkedOnly || Boolean(c.bookmarked);

      return matchesSearch && matchesIndustry && matchesDiff && matchesSize && matchesRegion && matchesBookmarked;
    });

    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
    return [...filtered].sort((a, b) => {
      if (sortBy === "name_asc") return collator.compare(a.name, b.name);
      if (sortBy === "name_desc") return collator.compare(b.name, a.name);
      if (sortBy === "roles_desc") {
        const diff = (roleCountByCompany.get(b.id) || 0) - (roleCountByCompany.get(a.id) || 0);
        return diff !== 0 ? diff : collator.compare(a.name, b.name);
      }
      if (sortBy === "difficulty_desc") {
        const diff = (DIFFICULTY_RANK[b.hiringDifficulty] || 0) - (DIFFICULTY_RANK[a.hiringDifficulty] || 0);
        return diff !== 0 ? diff : collator.compare(a.name, b.name);
      }
      if (sortBy === "founded_asc") {
        return (a.foundedYear || 9999) - (b.foundedYear || 9999);
      }
      if (sortBy === "bookmarked") {
        const diff = Number(Boolean(b.bookmarked)) - Number(Boolean(a.bookmarked));
        return diff !== 0 ? diff : collator.compare(a.name, b.name);
      }
      return 0;
    });
  },
};
