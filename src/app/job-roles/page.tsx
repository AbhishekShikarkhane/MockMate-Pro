"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Briefcase,
  Search,
  Bookmark,
  BookmarkCheck,
  Video,
  PlayCircle,
  ChevronRight,
  Sparkles,
  CalendarPlus,
  Building2,
  Target,
  CheckCircle2,
  X,
  RotateCcw,
  LayoutGrid,
  Table2,
  ArrowUpDown,
  Info,
  Clock,
  FileQuestion,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { CompanyLogo } from "@/components/career/CompanyLogo";
import { AccessibleCareerDialog } from "@/components/career/AccessibleCareerDialog";
import { companyService } from "@/lib/services/companyService";
import { jobRoleService, JobRoleSortOption } from "@/lib/services/jobRoleService";
import { Company, JobRole } from "@/types";

const DIFFICULTY_STYLES: Record<string, string> = {
  Hard: "bg-rose-50 text-rose-800 border-rose-200",
  Medium: "bg-amber-50 text-amber-800 border-amber-200",
  Easy: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

const EXP_LABELS: Record<string, string> = {
  entry: "Entry Level",
  mid: "Mid-Level",
  senior: "Senior",
  internship: "Internship",
};

function JobRolesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCompany = searchParams?.get("company") || "";
  const urlRole = searchParams?.get("role") || "";
  const urlCategory = searchParams?.get("category") || "";
  const urlSkill = searchParams?.get("skill") || "";

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [jobRoles, setJobRoles] = useState<JobRole[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [targetRole, setTargetRole] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Filters & view state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedCompany, setSelectedCompany] = useState("All");
  const [selectedExperience, setSelectedExperience] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [selectedSkill, setSelectedSkill] = useState("All");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<JobRoleSortOption>("default");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Detail dialog state
  const [selectedRoleModal, setSelectedRoleModal] = useState<JobRole | null>(null);

  useEffect(() => {
    try {
      const loadedRoles = jobRoleService.getJobRoles();
      const loadedCompanies = companyService.getCompanies();
      const savedTarget = jobRoleService.getTargetRole();

      setJobRoles(loadedRoles);
      setCompanies(loadedCompanies);
      setTargetRole(savedTarget);

      if (urlCompany) {
        const compMatch = companyService.getCompanyById(urlCompany);
        setSelectedCompany(compMatch ? compMatch.name : urlCompany);
      }
      if (urlCategory) {
        setSelectedCategory(urlCategory);
      }
      if (urlSkill) {
        setSelectedSkill(urlSkill);
      }
      if (urlRole) {
        const roleMatch = jobRoleService.getJobRoleById(urlRole);
        if (roleMatch) {
          setSelectedRoleModal(roleMatch);
        }
      }
      setLoadError(null);
    } catch {
      setLoadError("Unable to load job roles catalog. Please refresh and try again.");
    } finally {
      setIsLoading(false);
    }
  }, [urlCompany, urlRole, urlCategory, urlSkill]);

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleToggleBookmark = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = jobRoles.find((r) => r.id === id);
    const updated = jobRoleService.toggleBookmark(id);
    setJobRoles(updated);
    if (selectedRoleModal?.id === id) {
      setSelectedRoleModal(updated.find((r) => r.id === id) || null);
    }
    if (target) {
      showToast(
        target.bookmarked
          ? `Removed ${target.title} from bookmarked roles.`
          : `Saved ${target.title} at ${target.companyName} to bookmarks.`
      );
    }
  };

  const handleSetTargetRole = (role: JobRole) => {
    const updatedRole = jobRoleService.setTargetRole(role.title, role.companyName);
    setTargetRole(updatedRole);
    showToast(`${role.title} (${role.companyName}) saved as your Target Role in Career Goals.`);
  };

  const companyByIdOrName = useMemo(() => {
    const map = new Map<string, Company>();
    companies.forEach((c) => {
      map.set(c.id.toLowerCase(), c);
      map.set(c.name.toLowerCase(), c);
    });
    return map;
  }, [companies]);

  const categories = useMemo(() => jobRoleService.getCategories(), [jobRoles]);
  const companyNames = useMemo(() => jobRoleService.getCompanyNames(), [jobRoles]);
  const skillsList = useMemo(() => jobRoleService.getSkillsList(30), [jobRoles]);
  const difficulties = ["All", "Easy", "Medium", "Hard"];
  const experienceLevels = ["All", "entry", "mid", "senior", "internship"];

  const filteredRoles = useMemo(() => {
    return jobRoleService.filterAndSortRoles({
      query: searchQuery,
      category: selectedCategory,
      company: selectedCompany,
      experienceLevel: selectedExperience,
      difficulty: selectedDifficulty,
      skill: selectedSkill,
      bookmarkedOnly,
      sortBy,
    });
  }, [
    jobRoles,
    searchQuery,
    selectedCategory,
    selectedCompany,
    selectedExperience,
    selectedDifficulty,
    selectedSkill,
    bookmarkedOnly,
    sortBy,
  ]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedCategory !== "All" ||
    selectedCompany !== "All" ||
    selectedExperience !== "All" ||
    selectedDifficulty !== "All" ||
    selectedSkill !== "All" ||
    bookmarkedOnly ||
    sortBy !== "default";

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
    setSelectedCompany("All");
    setSelectedExperience("All");
    setSelectedDifficulty("All");
    setSelectedSkill("All");
    setBookmarkedOnly(false);
    setSortBy("default");
    if (urlCompany || urlRole || urlCategory || urlSkill) {
      router.replace("/job-roles");
    }
  };

  const bookmarkedCount = useMemo(() => jobRoles.filter((r) => r.bookmarked).length, [jobRoles]);
  const coveredCompaniesCount = Math.max(0, companyNames.length - 1);

  const handleTableSort = (primarySort: JobRoleSortOption, altSort?: JobRoleSortOption) => {
    if (sortBy === primarySort && altSort) {
      setSortBy(altSort);
    } else {
      setSortBy(primarySort);
    }
  };

  const getPracticeTrackCategory = (role: JobRole) => {
    const catLower = role.category.toLowerCase();
    if (catLower.includes("cloud") || role.title.toLowerCase().includes("system")) {
      return "system-design";
    }
    return "technical";
  };

  const selectedModalCompany = useMemo(() => {
    if (!selectedRoleModal) return undefined;
    return (
      companyByIdOrName.get(selectedRoleModal.companyId.toLowerCase()) ||
      companyByIdOrName.get(selectedRoleModal.companyName.toLowerCase())
    );
  }, [selectedRoleModal, companyByIdOrName]);

  return (
    <AppShell>
      <div className="space-y-6 max-w-full overflow-x-hidden">
        {/* Success Feedback Banner */}
        {feedbackMsg && (
          <div
            role="status"
            data-testid="roles-feedback-banner"
            className="flex items-center justify-between gap-3 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 shadow-2xs"
          >
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feedbackMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackMsg(null)}
              className="p-1 text-emerald-700 hover:text-emerald-950 rounded-md"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Error Banner */}
        {loadError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 px-4 py-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3 py-1 bg-white border border-rose-200 rounded-lg font-semibold hover:bg-rose-100"
            >
              Retry
            </button>
          </div>
        )}

        {/* Header & KPI Card */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
                  <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                  Role Intelligence ({jobRoles.length} Roles)
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium border border-slate-200">
                  <Info className="w-3 h-3 text-slate-500" />
                  Curated Interview Reference Catalog
                </span>
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900">
                Job Roles & Preparation Benchmarks
              </h1>
              <p className="text-xs text-slate-500 max-w-2xl">
                Compare technical prerequisites, responsibilities, compensation bands, and interview topics across {coveredCompaniesCount} employers—then launch targeted mock interviews or study roadmaps.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/companies"
                data-testid="browse-companies-link"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                Companies Directory ({companies.length})
              </Link>
              <Link
                href={
                  targetRole
                    ? `/practice?role=${encodeURIComponent(targetRole)}`
                    : "/practice"
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors"
              >
                <PlayCircle className="w-3.5 h-3.5" />
                {targetRole ? "Practice Target Role" : "Start Practice"}
              </Link>
            </div>
          </div>

          {/* 4-column KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/70">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Total Job Roles
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-lg font-bold text-slate-900" data-testid="roles-total-count">
                  {jobRoles.length}
                </span>
                <span className="text-[11px] text-slate-500">
                  {filteredRoles.length} matching
                </span>
              </div>
            </div>

            <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/70">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Employer Coverage
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-lg font-bold text-slate-900" data-testid="roles-companies-count">
                  {coveredCompaniesCount}
                </span>
                <span className="text-[11px] text-slate-500">
                  {Math.max(0, categories.length - 1)} tracks
                </span>
              </div>
            </div>

            <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/70">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Saved Bookmarks
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-lg font-bold text-emerald-700" data-testid="roles-bookmarked-count">
                  {bookmarkedCount}
                </span>
                <span className="text-[11px] text-slate-500">shortlisted</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/70">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Primary Target Role
              </span>
              <span
                className="text-sm font-bold text-slate-900 mt-1 block truncate"
                data-testid="roles-active-target"
                title={targetRole || "None selected"}
              >
                {targetRole || "None selected"}
              </span>
            </div>
          </div>

          {/* Search, Sort & View Controls */}
          <div className="space-y-3 pt-4 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="roles-search-input"
                  placeholder="Search roles by title, company, skill, topic, department..."
                  className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear role search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                <select
                  aria-label="Sort job roles"
                  data-testid="roles-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as JobRoleSortOption)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:bg-white"
                >
                  <option value="default">Sort: Featured</option>
                  <option value="title_asc">Role Title (A–Z)</option>
                  <option value="salary_desc">Compensation (High–Low)</option>
                  <option value="salary_asc">Compensation (Low–High)</option>
                  <option value="difficulty_desc">Difficulty (Hard–Easy)</option>
                  <option value="prep_asc">Shortest Prep Time</option>
                  <option value="questions_desc">Most Interview Questions</option>
                  <option value="bookmarked">Bookmarked First</option>
                </select>
              </div>

              <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  data-testid="roles-view-grid"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    viewMode === "grid"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Cards
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  data-testid="roles-view-table"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    viewMode === "table"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Table2 className="w-3.5 h-3.5" /> Table
                </button>
              </div>
            </div>

            {/* Category Quick Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl font-medium shrink-0 transition-all ${
                    selectedCategory === cat
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "bg-slate-50 text-slate-600 border border-slate-200/70 hover:bg-slate-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Multi-Attribute Dropdown Filters */}
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter by company"
                data-testid="roles-filter-company"
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:bg-white"
              >
                {companyNames.map((comp) => (
                  <option key={comp} value={comp}>
                    {comp === "All" ? "Company: All" : comp}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by experience level"
                data-testid="roles-filter-experience"
                value={selectedExperience}
                onChange={(e) => setSelectedExperience(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:bg-white"
              >
                {experienceLevels.map((exp) => (
                  <option key={exp} value={exp}>
                    {exp === "All" ? "Experience: All" : EXP_LABELS[exp] || exp}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by difficulty"
                data-testid="roles-filter-difficulty"
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:bg-white"
              >
                {difficulties.map((d) => (
                  <option key={d} value={d}>
                    {d === "All" ? "Difficulty: All" : `Difficulty: ${d}`}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by required skill"
                data-testid="roles-filter-skill"
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:bg-white max-w-[230px]"
              >
                {skillsList.map((sk) => (
                  <option key={sk} value={sk}>
                    {sk === "All" ? "Skill: All Prerequisites" : sk}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setBookmarkedOnly((prev) => !prev)}
                data-testid="roles-filter-bookmarked"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold border transition-all ${
                  bookmarkedOnly
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <BookmarkCheck className="w-3.5 h-3.5" />
                Bookmarked ({bookmarkedCount})
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  data-testid="roles-clear-filters"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
                </button>
              )}
            </div>

            {/* Active Company Context Bar when navigated from Companies */}
            {selectedCompany !== "All" && (
              <div
                data-testid="roles-company-context-banner"
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-xs"
              >
                <span className="font-medium text-emerald-900">
                  Showing career tracks at <strong>{selectedCompany}</strong> ({filteredRoles.length} {filteredRoles.length === 1 ? "role" : "roles"})
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/companies?company=${encodeURIComponent(selectedCompany)}`}
                    data-testid="view-selected-company-profile"
                    className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:text-emerald-900"
                  >
                    <Building2 className="w-3.5 h-3.5" /> View {selectedCompany} Profile
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedCompany("All")}
                    className="px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-emerald-800 font-semibold hover:bg-emerald-100"
                  >
                    Show All Companies
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="p-6 bg-white rounded-2xl border border-slate-200/80 space-y-4 animate-pulse"
              >
                <div className="h-4 w-1/3 bg-slate-200 rounded" />
                <div className="h-5 w-3/4 bg-slate-200 rounded" />
                <div className="h-10 bg-slate-100 rounded-lg" />
                <div className="h-8 bg-slate-100 rounded-lg" />
              </div>
            ))}
          </div>
        ) : jobRoles.length === 0 ? (
          /* Empty Catalog State */
          <div className="p-12 bg-white rounded-2xl border border-slate-200/90 text-center space-y-3">
            <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
            <h2 className="text-base font-bold text-slate-900">No job roles available</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              No roles are currently loaded in the catalog. Start a custom role practice session on the Practice page.
            </p>
            <Link
              href="/practice"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Open Practice Session
            </Link>
          </div>
        ) : filteredRoles.length === 0 ? (
          /* Search / Filter Empty State */
          <div
            data-testid="roles-empty-state"
            className="p-12 bg-white rounded-2xl border border-slate-200/90 text-center space-y-3"
          >
            <Search className="w-10 h-10 text-slate-300 mx-auto" />
            <h2 className="text-base font-bold text-slate-900">No job roles match your filters</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {searchQuery.trim()
                ? `No job roles matched "${searchQuery.trim()}" with your active filter combination.`
                : "Try adjusting your selected category, company, experience level, skill, or difficulty filters."}
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Search & Filters
            </button>
          </div>
        ) : viewMode === "table" ? (
          /* Responsive Sortable Comparison Table */
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="roles-table-caption"
              className="overflow-x-auto max-w-full focus:outline-none"
            >
              <table className="w-full min-w-[880px] border-collapse text-left text-xs">
                <caption id="roles-table-caption" className="sr-only">
                  Job roles comparison table
                </caption>
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th
                      scope="col"
                      aria-sort={sortBy === "title_asc" ? "ascending" : undefined}
                      className="p-0"
                    >
                      <button
                        type="button"
                        onClick={() => handleTableSort("title_asc")}
                        className="w-full px-4 py-3 text-left flex items-center gap-1.5 hover:text-slate-800"
                      >
                        Role & Company <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="px-4 py-3">Level & Track</th>
                    <th
                      scope="col"
                      aria-sort={
                        sortBy === "salary_desc"
                          ? "descending"
                          : sortBy === "salary_asc"
                          ? "ascending"
                          : undefined
                      }
                      className="p-0"
                    >
                      <button
                        type="button"
                        onClick={() => handleTableSort("salary_desc", "salary_asc")}
                        className="w-full px-4 py-3 text-left flex items-center gap-1.5 hover:text-slate-800"
                      >
                        Compensation <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th
                      scope="col"
                      aria-sort={sortBy === "difficulty_desc" ? "descending" : undefined}
                      className="p-0"
                    >
                      <button
                        type="button"
                        onClick={() => handleTableSort("difficulty_desc")}
                        className="w-full px-4 py-3 text-left flex items-center gap-1.5 hover:text-slate-800"
                      >
                        Difficulty <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="px-4 py-3">Required Skills</th>
                    <th
                      scope="col"
                      aria-sort={sortBy === "prep_asc" ? "ascending" : undefined}
                      className="p-0"
                    >
                      <button
                        type="button"
                        onClick={() => handleTableSort("prep_asc")}
                        className="w-full px-4 py-3 text-left flex items-center gap-1.5 hover:text-slate-800"
                      >
                        Prep Plan <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRoles.map((role) => {
                    const compObj = companyByIdOrName.get(role.companyName.toLowerCase());
                    return (
                      <tr
                        key={role.id}
                        onClick={() => setSelectedRoleModal(role)}
                        className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                      >
                        <th scope="row" className="px-4 py-3.5 font-normal text-left">
                          <div className="flex items-center gap-2.5">
                            <CompanyLogo name={role.companyName} logoUrl={compObj?.logoUrl} size="sm" />
                            <div>
                              <div className="font-bold text-slate-900">{role.title}</div>
                              <div className="text-[11px] text-slate-500">{role.companyName}</div>
                            </div>
                          </div>
                        </th>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-slate-800">
                            {EXP_LABELS[role.experienceLevel] || role.experienceLevel}
                          </div>
                          <div className="text-[11px] text-slate-400">{role.category}</div>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-800 whitespace-nowrap">
                          {role.averageSalary}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                              DIFFICULTY_STYLES[role.difficulty] || DIFFICULTY_STYLES.Medium
                            }`}
                          >
                            {role.difficulty}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1 max-w-[210px]">
                            {role.requiredSkills.slice(0, 3).map((sk, i) => (
                              <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                {sk}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                          {role.suggestedPreparationDays || 30}d • {role.questionCount} Qs
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedRoleModal(role);
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-white"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Roles Cards Grid (.grid.grid-cols-1 > div preserved for verification compatibility) */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRoles.map((role) => {
              const compObj = companyByIdOrName.get(role.companyName.toLowerCase());
              const isTarget =
                Boolean(targetRole) && targetRole.toLowerCase() === role.title.toLowerCase();

              return (
                <div
                  key={role.id}
                  data-testid={`role-card-${role.id}`}
                  onClick={() => setSelectedRoleModal(role)}
                  className="flex flex-col justify-between p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:border-emerald-300/80 hover:shadow-sm transition-all space-y-4 cursor-pointer group"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link
                            href={`/companies?company=${encodeURIComponent(role.companyId || role.companyName)}`}
                            onClick={(e) => e.stopPropagation()}
                            data-testid={`role-company-link-${role.id}`}
                            className="inline-flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-200/70 transition-colors"
                          >
                            <Building2 className="w-3 h-3 text-emerald-600" />
                            {role.companyName}
                          </Link>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                            {EXP_LABELS[role.experienceLevel] || role.experienceLevel}
                          </span>
                          {isTarget && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                              Target Role
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-bold text-slate-900 mt-2 leading-snug group-hover:text-emerald-800 transition-colors">
                          {role.title}
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {role.department || role.category}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleToggleBookmark(role.id, e)}
                        aria-label={role.bookmarked ? `Remove ${role.title} bookmark` : `Bookmark ${role.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50/60 transition-colors shrink-0"
                      >
                        {role.bookmarked ? (
                          <BookmarkCheck className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                        ) : (
                          <Bookmark className="w-5 h-5" />
                        )}
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2 mt-2.5 leading-relaxed">
                      {role.description}
                    </p>

                    {/* Salary, Difficulty & Benchmarks */}
                    <div className="mt-3.5 p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center justify-between gap-2">
                        <span>Benchmark Comp:</span>
                        <strong className="text-slate-900">{role.averageSalary}</strong>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Prep & Question Bank:</span>
                        <span className="font-semibold text-slate-800">
                          {role.suggestedPreparationDays || 30}d • {role.questionCount} Qs
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Interview Bar:</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                            DIFFICULTY_STYLES[role.difficulty] || DIFFICULTY_STYLES.Medium
                          }`}
                        >
                          {role.difficulty}
                        </span>
                      </div>
                    </div>

                    {/* Required Skills Chips */}
                    <div className="mt-3">
                      <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block mb-1.5">
                        Required Prerequisites
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {role.requiredSkills.slice(0, 4).map((sk, idx) => (
                          <span
                            key={idx}
                            className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium"
                          >
                            {sk}
                          </span>
                        ))}
                        {role.requiredSkills.length > 4 && (
                          <span className="text-[11px] px-1 py-0.5 text-slate-400 font-medium">
                            +{role.requiredSkills.length - 4}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Direct Career Preparation Actions */}
                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-xs">
                    <Link
                      href={`/preparation-plans/create?company=${encodeURIComponent(role.companyName)}&role=${encodeURIComponent(role.title)}&days=${role.suggestedPreparationDays || 30}`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold transition-colors"
                    >
                      <CalendarPlus className="w-3.5 h-3.5 text-slate-500" /> Plan ({role.suggestedPreparationDays || 30}d)
                    </Link>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(
                          `/practice?company=${encodeURIComponent(role.companyName)}&role=${encodeURIComponent(role.title)}&category=${getPracticeTrackCategory(role)}`
                        );
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs transition-all"
                    >
                      <PlayCircle className="w-3.5 h-3.5" /> Practice Role
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Native Accessible Role Details Dialog */}
      <AccessibleCareerDialog
        open={Boolean(selectedRoleModal)}
        onClose={() => setSelectedRoleModal(null)}
        labelledBy="role-modal-title"
        maxWidthClass="max-w-2xl"
      >
        {selectedRoleModal && (
          <div className="p-6 space-y-5" data-testid="role-detail-modal">
            {/* Dialog Header */}
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-start gap-3.5">
                <CompanyLogo
                  name={selectedRoleModal.companyName}
                  logoUrl={selectedModalCompany?.logoUrl}
                  size="lg"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/70">
                      {selectedRoleModal.companyName} • {selectedRoleModal.category}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                        DIFFICULTY_STYLES[selectedRoleModal.difficulty] || DIFFICULTY_STYLES.Medium
                      }`}
                    >
                      {selectedRoleModal.difficulty} Bar
                    </span>
                    {selectedRoleModal.isSyntheticDemo && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                        Reference Profile
                      </span>
                    )}
                  </div>
                  <h3 id="role-modal-title" className="text-lg font-bold text-slate-900 mt-1.5">
                    {selectedRoleModal.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-1">
                    {selectedRoleModal.department && <span>{selectedRoleModal.department}</span>}
                    <span>
                      Level: <strong className="text-slate-700">{EXP_LABELS[selectedRoleModal.experienceLevel] || selectedRoleModal.experienceLevel}</strong>
                    </span>
                    <span>
                      Comp: <strong className="text-slate-700">{selectedRoleModal.averageSalary}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRoleModal(null)}
                data-testid="close-role-modal"
                className="px-2.5 py-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 font-semibold transition-colors shrink-0"
              >
                ✕ Close
              </button>
            </div>

            {/* Target Role & Bidirectional Company Links */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSetTargetRole(selectedRoleModal)}
                  data-testid="set-target-role-btn"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    targetRole.toLowerCase() === selectedRoleModal.title.toLowerCase()
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <Target className="w-3.5 h-3.5 text-emerald-600" />
                  {targetRole.toLowerCase() === selectedRoleModal.title.toLowerCase()
                    ? "Target Role Active ✓"
                    : "Set as Target Role"}
                </button>

                <button
                  type="button"
                  onClick={(e) => handleToggleBookmark(selectedRoleModal.id, e)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-100"
                >
                  {selectedRoleModal.bookmarked ? (
                    <>
                      <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600" /> Bookmarked
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-3.5 h-3.5 text-slate-500" /> Bookmark
                    </>
                  )}
                </button>
              </div>

              <Link
                href={`/companies?company=${encodeURIComponent(selectedRoleModal.companyId || selectedRoleModal.companyName)}`}
                data-testid="role-modal-company-profile-link"
                onClick={() => setSelectedRoleModal(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-emerald-700 font-semibold hover:bg-emerald-50 transition-colors"
              >
                <Building2 className="w-3.5 h-3.5" /> View {selectedRoleModal.companyName} Profile <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Benchmarks Row */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[10px] font-semibold uppercase text-slate-400 block">
                  Question Bank
                </span>
                <span className="text-sm font-bold text-slate-900 inline-flex items-center gap-1 mt-0.5">
                  <FileQuestion className="w-3.5 h-3.5 text-emerald-600" /> {selectedRoleModal.questionCount} prompts
                </span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[10px] font-semibold uppercase text-slate-400 block">
                  Suggested Roadmap
                </span>
                <span className="text-sm font-bold text-slate-900 inline-flex items-center gap-1 mt-0.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-600" /> {selectedRoleModal.suggestedPreparationDays || 30} days
                </span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[10px] font-semibold uppercase text-slate-400 block">
                  Employer Bar
                </span>
                <span className="text-sm font-bold text-slate-900 block mt-0.5">
                  {selectedModalCompany?.hiringDifficulty || selectedRoleModal.difficulty}
                </span>
              </div>
            </div>

            {/* Overview */}
            <div>
              <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Role Description
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed">
                {selectedRoleModal.description}
              </p>
            </div>

            {/* Core Responsibilities */}
            <div>
              <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Core Responsibilities
              </h4>
              {selectedRoleModal.responsibilities && selectedRoleModal.responsibilities.length > 0 ? (
                <ul className="space-y-1 text-xs text-slate-600 list-disc list-inside leading-relaxed">
                  {selectedRoleModal.responsibilities.map((resp, idx) => (
                    <li key={idx}>{resp}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-400 italic">No specific responsibilities listed.</p>
              )}
            </div>

            {/* Required vs Preferred Skills */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 bg-slate-50/70 rounded-xl border border-slate-200/70 space-y-2">
                <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Required Technical Prerequisites
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedRoleModal.requiredSkills.map((sk, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-white text-slate-800 border border-slate-200 font-medium text-[11px]"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3.5 bg-slate-50/70 rounded-xl border border-slate-200/70 space-y-2">
                <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Preferred / Bonus Technologies
                </h4>
                {selectedRoleModal.preferredSkills && selectedRoleModal.preferredSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRoleModal.preferredSkills.map((sk, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-white text-slate-700 border border-slate-200 font-medium text-[11px]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">None specified beyond core requirements.</p>
                )}
              </div>
            </div>

            {/* Key Interview Topics */}
            {selectedRoleModal.interviewTopics && selectedRoleModal.interviewTopics.length > 0 && (
              <div>
                <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Key Interview Topics & Evaluation Focus
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedRoleModal.interviewTopics.map((topic, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium text-[11px]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Career Preparation Integrations (real functional routes, zero phantom sessions) */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Preparation Workflows
              </span>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/preparation-plans/create?company=${encodeURIComponent(selectedRoleModal.companyName)}&role=${encodeURIComponent(selectedRoleModal.title)}&days=${selectedRoleModal.suggestedPreparationDays || 30}`}
                    data-testid="role-create-plan-link"
                    onClick={() => setSelectedRoleModal(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-colors"
                  >
                    <CalendarPlus className="w-3.5 h-3.5 text-slate-500" />
                    {selectedRoleModal.suggestedPreparationDays || 30}-Day Study Plan
                  </Link>

                  <Link
                    href="/question-generator"
                    data-testid="role-question-generator-link"
                    onClick={() => setSelectedRoleModal(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    Generate Questions
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="role-start-practice-btn"
                    onClick={() => {
                      const role = selectedRoleModal;
                      setSelectedRoleModal(null);
                      router.push(
                        `/practice?company=${encodeURIComponent(role.companyName)}&role=${encodeURIComponent(role.title)}&category=${getPracticeTrackCategory(role)}`
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold transition-colors"
                  >
                    <PlayCircle className="w-3.5 h-3.5" /> Start Practice
                  </button>

                  <button
                    type="button"
                    data-testid="role-start-video-mock-btn"
                    onClick={() => {
                      const role = selectedRoleModal;
                      setSelectedRoleModal(null);
                      router.push(
                        `/video-interview?company=${encodeURIComponent(role.companyName)}&role=${encodeURIComponent(role.title)}&difficulty=${encodeURIComponent(role.difficulty.toLowerCase())}`
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" /> AI Video Mock
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </AccessibleCareerDialog>
    </AppShell>
  );
}

export default function JobRolesPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="p-6 bg-white rounded-2xl border border-slate-200 text-xs text-slate-500">
            Loading job roles catalog...
          </div>
        </AppShell>
      }
    >
      <JobRolesContent />
    </Suspense>
  );
}
