import { storage } from "@/lib/storage";
import { SEED_COMPANIES } from "@/lib/mock-data";
import { Company } from "@/types";

const COMPANIES_KEY = "companies_catalog";

export const companyService = {
  getCompanies(): Company[] {
    const list = storage.get<Company[]>(COMPANIES_KEY, SEED_COMPANIES);
    // Upgrade if legacy seed (6 or fewer) was stored
    if (!list || list.length <= 6) {
      storage.set(COMPANIES_KEY, SEED_COMPANIES);
      return SEED_COMPANIES;
    }
    return list;
  },

  getCompanyById(id: string): Company | undefined {
    return this.getCompanies().find((c) => c.id === id || c.slug === id || c.name.toLowerCase() === id.toLowerCase());
  },

  getCompanyBySlug(slug: string): Company | undefined {
    return this.getCompanies().find((c) => c.slug === slug || c.id === slug);
  },

  getIndustries(): string[] {
    const companies = this.getCompanies();
    const set = new Set<string>();
    companies.forEach((c) => {
      if (c.industry) set.add(c.industry);
    });
    return ["All", ...Array.from(set).sort()];
  },

  toggleBookmark(id: string): Company[] {
    const companies = this.getCompanies().map((c) =>
      c.id === id ? { ...c, bookmarked: !c.bookmarked } : c
    );
    storage.set(COMPANIES_KEY, companies);
    return companies;
  },

  searchCompanies(query: string = "", industry: string = "All", difficulty: string = "All"): Company[] {
    const q = query.trim().toLowerCase();
    return this.getCompanies().filter((c) => {
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.headquarters.toLowerCase().includes(q) ||
        (c.techStack && c.techStack.some((t: string) => t.toLowerCase().includes(q))) ||
        c.popularRoles.some((r) => r.toLowerCase().includes(q));

      const matchesIndustry = industry === "All" || c.industry === industry;
      const matchesDiff = difficulty === "All" || c.hiringDifficulty === difficulty;

      return matchesSearch && matchesIndustry && matchesDiff;
    });
  },
};
