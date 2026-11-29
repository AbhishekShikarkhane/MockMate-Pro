"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  Search,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Briefcase,
  Users,
  MapPin,
  Calendar,
  Layers,
  ChevronRight,
  Video,
  PlayCircle,
  CalendarPlus,
  Target,
  CheckCircle2,
  X,
  RotateCcw,
  LayoutGrid,
  Table2,
  ArrowUpDown,
  Info,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { CompanyLogo } from "@/components/career/CompanyLogo";
import { AccessibleCareerDialog } from "@/components/career/AccessibleCareerDialog";
import {
  companyService,
  CompanySortOption,
} from "@/lib/services/companyService";
import { jobRoleService } from "@/lib/services/jobRoleService";
import { Company, JobRole } from "@/types";

const DIFFICULTY_STYLES: Record<string, string> = {
  "Very High": "bg-rose-50 text-rose-800 border-rose-200",
  High: "bg-amber-50 text-amber-800 border-amber-200",
  Challenging: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Moderate: "bg-slate-100 text-slate-700 border-slate-200",
};

function CompaniesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCompany = searchParams?.get("company") || "";

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [jobRoles, setJobRoles] = useState<JobRole[]>([]);
  const [targetCompanies, setTargetCompanies] = useState<string[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Filters & view state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIndustry, setSelectedIndustry] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [selectedRegion, setSelectedRegion] = useState("All");
  const [selectedSize, setSelectedSize] = useState("All");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<CompanySortOption>("default");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Modal state
  const [selectedCompanyModal, setSelectedCompanyModal] = useState<Company | null>(null);

  useEffect(() => {
    try {
      const loadedCompanies = companyService.getCompanies();
      const loadedRoles = jobRoleService.getJobRoles();
      const preferred = companyService.getTargetCompanies();

      setCompanies(loadedCompanies);
      setJobRoles(loadedRoles);
      setTargetCompanies(preferred);

      if (urlCompany) {
        const matched = companyService.getCompanyById(urlCompany);
        if (matched) {
          setSelectedCompanyModal(matched);
        }
      }
      setLoadError(null);
    } catch {
      setLoadError("Unable to load company directory data. Please refresh and try again.");
    } finally {
      setIsLoading(false);
    }
  }, [urlCompany]);

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleToggleBookmark = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = companies.find((c) => c.id === id);
    const updated = companyService.toggleBookmark(id);
    setCompanies(updated);
    if (selectedCompanyModal?.id === id) {
      const refreshed = updated.find((c) => c.id === id) || null;
      setSelectedCompanyModal(refreshed);
    }
    if (target) {
      showToast(
        target.bookmarked
          ? `Removed ${target.name} from bookmarked companies.`
          : `Saved ${target.name} to your bookmarked companies.`
      );
    }
  };

  const handleSetTargetCompany = (companyName: string) => {
    const updated = companyService.setTargetCompany(companyName);
    setTargetCompanies(updated);
    showToast(`${companyName} set as your primary target company in Career Goals.`);
  };

  const industries = useMemo(() => companyService.getIndustries(), [companies]);
  const regions = useMemo(() => companyService.getRegions(), [companies]);
  const sizes = useMemo(() => companyService.getSizes(), [companies]);
  const difficulties = ["All", "Moderate", "Challenging", "High", "Very High"];

  const rolesByCompanyId = useMemo(() => {
    const map = new Map<string, JobRole[]>();
    companies.forEach((c) => {
      map.set(
        c.id,
        jobRoles.filter((r) => r.companyId === c.id || r.companyName.toLowerCase() === c.name.toLowerCase())
      );
    });
    return map;
  }, [companies, jobRoles]);

  const filteredCompanies = useMemo(() => {
    return companyService.filterAndSortCompanies(
      {
        query: searchQuery,
        industry: selectedIndustry,
        difficulty: selectedDifficulty,
        region: selectedRegion,
        size: selectedSize,
        bookmarkedOnly,
        sortBy,
      },
      jobRoles
    );
  }, [
    companies,
    jobRoles,
    searchQuery,
    selectedIndustry,
    selectedDifficulty,
    selectedRegion,
    selectedSize,
    bookmarkedOnly,
    sortBy,
  ]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedIndustry !== "All" ||
    selectedDifficulty !== "All" ||
    selectedRegion !== "All" ||
    selectedSize !== "All" ||
    bookmarkedOnly ||
    sortBy !== "default";

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedIndustry("All");
    setSelectedDifficulty("All");
    setSelectedRegion("All");
    setSelectedSize("All");
    setBookmarkedOnly(false);
    setSortBy("default");
  };

  const bookmarkedCount = useMemo(() => companies.filter((c) => c.bookmarked).length, [companies]);
  const primaryTargetCompany = targetCompanies[0] || "";
  const totalUniqueIndustries = Math.max(0, industries.length - 1);

  const selectedModalRoles = useMemo(() => {
    if (!selectedCompanyModal) return [];
    return rolesByCompanyId.get(selectedCompanyModal.id) || [];
  }, [selectedCompanyModal, rolesByCompanyId]);

  const handleTableSort = (targetSort: CompanySortOption, altSort?: CompanySortOption) => {
    if (sortBy === targetSort && altSort) {
      setSortBy(altSort);
    } else {
      setSortBy(targetSort);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-full overflow-x-hidden">
        {/* Success Feedback Banner */}
        {feedbackMsg && (
          <div
            role="status"
            data-testid="companies-feedback-banner"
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

        {/* Error State Banner */}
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

        {/* Header & Metrics Card */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
                  <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                  Career Directory ({companies.length} Companies)
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium border border-slate-200">
                  <Info className="w-3 h-3 text-slate-500" />
                  Curated Interview Reference Catalog
                </span>
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900">
                Target Companies & Hiring Intelligence
              </h1>
              <p className="text-xs text-slate-500 max-w-2xl">
                Research interview round structures, engineering tech stacks, culture signals, and open career paths across {totalUniqueIndustries} technology industries.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/job-roles"
                data-testid="explore-all-roles-link"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                Browse Job Roles ({jobRoles.length})
              </Link>
              <Link
                href={
                  primaryTargetCompany
                    ? `/practice?company=${encodeURIComponent(primaryTargetCompany)}`
                    : "/practice"
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors"
              >
                <PlayCircle className="w-3.5 h-3.5" />
                {primaryTargetCompany ? `Practice: ${primaryTargetCompany}` : "Start Practice"}
              </Link>
            </div>
          </div>

          {/* 4-column Summary Metrics Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/70">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Total Companies
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-lg font-bold text-slate-900" data-testid="companies-total-count">
                  {companies.length}
                </span>
                <span className="text-[11px] text-slate-500">
                  {filteredCompanies.length} matching
                </span>
              </div>
            </div>

            <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/70">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Linked Career Roles
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-lg font-bold text-slate-900" data-testid="companies-roles-count">
                  {jobRoles.length}
                </span>
                <span className="text-[11px] text-slate-500">across catalog</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/70">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Saved Bookmarks
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-lg font-bold text-emerald-700" data-testid="companies-bookmarked-count">
                  {bookmarkedCount}
                </span>
                <span className="text-[11px] text-slate-500">shortlisted</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/70">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Primary Target
              </span>
              <span
                className="text-sm font-bold text-slate-900 mt-1 block truncate"
                data-testid="companies-active-target"
              >
                {primaryTargetCompany || "None selected"}
              </span>
            </div>
          </div>

          {/* Search, Multi-Filter & Sort Toolbar */}
          <div className="space-y-3 pt-4 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Search Box */}
              <div className="relative flex-1 min-w-[240px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="companies-search-input"
                  placeholder="Search companies by name, industry, location, tech stack, role..."
                  className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear company search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Sort Select */}
              <div className="flex items-center gap-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                <select
                  aria-label="Sort companies"
                  data-testid="companies-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as CompanySortOption)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="default">Sort: Featured</option>
                  <option value="name_asc">Name (A–Z)</option>
                  <option value="name_desc">Name (Z–A)</option>
                  <option value="roles_desc">Most Cataloged Roles</option>
                  <option value="difficulty_desc">Hiring Bar (High–Low)</option>
                  <option value="founded_asc">Founded (Oldest First)</option>
                  <option value="bookmarked">Bookmarked First</option>
                </select>
              </div>

              {/* View Mode Switch */}
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  data-testid="companies-view-grid"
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
                  data-testid="companies-view-table"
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

            {/* Structured Multi-Filter Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter by industry"
                data-testid="companies-filter-industry"
                value={selectedIndustry}
                onChange={(e) => setSelectedIndustry(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:bg-white"
              >
                {industries.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind === "All" ? "Industry: All" : ind}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by hiring difficulty"
                data-testid="companies-filter-difficulty"
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:bg-white"
              >
                {difficulties.map((d) => (
                  <option key={d} value={d}>
                    {d === "All" ? "Hiring Bar: All" : `Bar: ${d}`}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by region"
                data-testid="companies-filter-region"
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:bg-white"
              >
                {regions.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg === "All" ? "Location: All Regions" : reg}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by company size"
                data-testid="companies-filter-size"
                value={selectedSize}
                onChange={(e) => setSelectedSize(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:bg-white capitalize"
              >
                {sizes.map((sz) => (
                  <option key={sz} value={sz} className="capitalize">
                    {sz === "All" ? "Size: All" : `Size: ${sz}`}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setBookmarkedOnly((prev) => !prev)}
                data-testid="companies-filter-bookmarked"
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
                  data-testid="companies-clear-filters"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Loading Skeleton State */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="p-6 bg-white rounded-2xl border border-slate-200/80 space-y-4 animate-pulse"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-200" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-1/2 bg-slate-200 rounded" />
                    <div className="h-3 w-1/3 bg-slate-100 rounded" />
                  </div>
                </div>
                <div className="h-10 bg-slate-100 rounded-lg" />
                <div className="h-6 bg-slate-100 rounded-lg" />
              </div>
            ))}
          </div>
        ) : companies.length === 0 ? (
          /* Empty Catalog State */
          <div className="p-12 bg-white rounded-2xl border border-slate-200/90 text-center space-y-3">
            <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
            <h2 className="text-base font-bold text-slate-900">No companies in directory</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              The company directory is currently empty. Reload the workspace or start an interview with a custom company on the Practice page.
            </p>
            <Link
              href="/practice"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Open Practice Session
            </Link>
          </div>
        ) : filteredCompanies.length === 0 ? (
          /* Search / Filter Empty State */
          <div
            data-testid="companies-empty-state"
            className="p-12 bg-white rounded-2xl border border-slate-200/90 text-center space-y-3"
          >
            <Search className="w-10 h-10 text-slate-300 mx-auto" />
            <h2 className="text-base font-bold text-slate-900">
              No companies match your criteria
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {searchQuery.trim()
                ? `No companies matched "${searchQuery.trim()}" with the current active filters.`
                : "Try broadening your industry, difficulty, location, or bookmark filters to explore more employers."}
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
              aria-labelledby="companies-table-caption"
              className="overflow-x-auto max-w-full focus:outline-none"
            >
              <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                <caption id="companies-table-caption" className="sr-only">
                  Target technology companies comparison table
                </caption>
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th
                      scope="col"
                      aria-sort={
                        sortBy === "name_asc"
                          ? "ascending"
                          : sortBy === "name_desc"
                          ? "descending"
                          : undefined
                      }
                      className="p-0"
                    >
                      <button
                        type="button"
                        onClick={() => handleTableSort("name_asc", "name_desc")}
                        className="w-full px-4 py-3 text-left flex items-center gap-1.5 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-600"
                      >
                        Company <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="px-4 py-3">Industry & Size</th>
                    <th scope="col" className="px-4 py-3">Location</th>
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
                        Hiring Bar <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="px-4 py-3">Top Tech Stack</th>
                    <th
                      scope="col"
                      aria-sort={sortBy === "roles_desc" ? "descending" : undefined}
                      className="p-0"
                    >
                      <button
                        type="button"
                        onClick={() => handleTableSort("roles_desc")}
                        className="w-full px-4 py-3 text-left flex items-center gap-1.5 hover:text-slate-800"
                      >
                        Roles <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCompanies.map((c) => {
                    const rolesForCompany = rolesByCompanyId.get(c.id) || [];
                    const isTarget = targetCompanies.some(
                      (tc) => tc.toLowerCase() === c.name.toLowerCase()
                    );
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedCompanyModal(c)}
                        className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                      >
                        <th scope="row" className="px-4 py-3.5 font-normal text-left">
                          <div className="flex items-center gap-2.5">
                            <CompanyLogo name={c.name} logoUrl={c.logoUrl} size="sm" />
                            <div>
                              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                {c.name}
                                {isTarget && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                                    Target
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400">Est. {c.foundedYear}</div>
                            </div>
                          </div>
                        </th>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-slate-800">{c.industry}</div>
                          <div className="text-[11px] text-slate-400 capitalize">{c.size}</div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 max-w-[180px] truncate" title={c.headquarters}>
                          {c.headquarters}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                              DIFFICULTY_STYLES[c.hiringDifficulty] || DIFFICULTY_STYLES.Moderate
                            }`}
                          >
                            {c.hiringDifficulty}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {(c.techStack || []).slice(0, 3).map((tech, i) => (
                              <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                {tech}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-emerald-700">
                          {rolesForCompany.length} roles
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCompanyModal(c);
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-white"
                          >
                            Inspect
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
          /* Company Cards Grid (.grid.grid-cols-1 > div preserved for verification compatibility) */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCompanies.map((c) => {
              const rolesForCompany = rolesByCompanyId.get(c.id) || [];
              const isTarget = targetCompanies.some(
                (tc) => tc.toLowerCase() === c.name.toLowerCase()
              );

              return (
                <div
                  key={c.id}
                  data-testid={`company-card-${c.slug}`}
                  onClick={() => setSelectedCompanyModal(c)}
                  className="flex flex-col justify-between p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:border-emerald-300/80 hover:shadow-sm transition-all cursor-pointer group"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 pb-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <CompanyLogo name={c.name} logoUrl={c.logoUrl} size="md" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-800 transition-colors truncate">
                              {c.name}
                            </h3>
                            {isTarget && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Target
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">{c.industry}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleToggleBookmark(c.id, e)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50/60 transition-colors shrink-0"
                        aria-label={c.bookmarked ? `Remove ${c.name} bookmark` : `Bookmark ${c.name}`}
                        title={c.bookmarked ? "Bookmarked" : "Bookmark company"}
                      >
                        {c.bookmarked ? (
                          <BookmarkCheck className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                        ) : (
                          <Bookmark className="w-5 h-5" />
                        )}
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {c.description}
                    </p>

                    {/* Tech stack chips */}
                    {c.techStack && c.techStack.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {c.techStack.slice(0, 4).map((tech, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium"
                          >
                            {tech}
                          </span>
                        ))}
                        {c.techStack.length > 4 && (
                          <span className="text-[10px] px-1.5 py-0.5 text-slate-400 font-medium">
                            +{c.techStack.length - 4}
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="mt-3 text-[11px] text-slate-400 italic">Tech stack metadata unavailable</p>
                    )}

                    {/* Location, Founded/Size, Difficulty */}
                    <div className="mt-3.5 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{c.headquarters}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 capitalize">
                          <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {c.size} • Est. {c.foundedYear}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                            DIFFICULTY_STYLES[c.hiringDifficulty] || DIFFICULTY_STYLES.Moderate
                          }`}
                        >
                          {c.hiringDifficulty}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">
                      {rolesForCompany.length} Linked {rolesForCompany.length === 1 ? "Role" : "Roles"} • {c.interviewProcess.length} Rounds
                    </span>
                    <span className="flex items-center gap-1 font-bold text-emerald-700 group-hover:translate-x-0.5 transition-transform">
                      Details <ChevronRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Native Accessible Company Details Dialog */}
      <AccessibleCareerDialog
        open={Boolean(selectedCompanyModal)}
        onClose={() => setSelectedCompanyModal(null)}
        labelledBy="company-modal-title"
        maxWidthClass="max-w-2xl"
      >
        {selectedCompanyModal && (
          <div className="p-6 space-y-5" data-testid="company-detail-modal">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-start gap-3.5">
                <CompanyLogo
                  name={selectedCompanyModal.name}
                  logoUrl={selectedCompanyModal.logoUrl}
                  size="lg"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 id="company-modal-title" className="text-lg font-bold text-slate-900">
                      {selectedCompanyModal.name}
                    </h3>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                        DIFFICULTY_STYLES[selectedCompanyModal.hiringDifficulty] ||
                        DIFFICULTY_STYLES.Moderate
                      }`}
                    >
                      Bar: {selectedCompanyModal.hiringDifficulty}
                    </span>
                    {selectedCompanyModal.isSyntheticDemo && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                        Reference Profile
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium text-emerald-800 mt-0.5">
                    {selectedCompanyModal.tagline}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-1.5">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="w-3 h-3" /> {selectedCompanyModal.industry}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {selectedCompanyModal.headquarters}
                    </span>
                    <span className="inline-flex items-center gap-1 capitalize">
                      <Calendar className="w-3 h-3" /> Est. {selectedCompanyModal.foundedYear} • {selectedCompanyModal.size}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCompanyModal(null)}
                data-testid="close-company-modal"
                className="px-2.5 py-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 font-semibold transition-colors shrink-0"
              >
                ✕ Close
              </button>
            </div>

            {/* Quick Target & Careers Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSetTargetCompany(selectedCompanyModal.name)}
                  data-testid="set-target-company-btn"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    targetCompanies.some(
                      (tc) => tc.toLowerCase() === selectedCompanyModal.name.toLowerCase()
                    )
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <Target className="w-3.5 h-3.5 text-emerald-600" />
                  {targetCompanies[0]?.toLowerCase() === selectedCompanyModal.name.toLowerCase()
                    ? "Primary Target Company ✓"
                    : "Set as Target Company"}
                </button>

                <button
                  type="button"
                  onClick={(e) => handleToggleBookmark(selectedCompanyModal.id, e)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-100"
                >
                  {selectedCompanyModal.bookmarked ? (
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

              {selectedCompanyModal.website && (
                <a
                  href={selectedCompanyModal.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-emerald-700 font-semibold hover:bg-emerald-50 transition-colors"
                >
                  Careers Site <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            {/* About */}
            <div>
              <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Company Overview
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed">
                {selectedCompanyModal.description}
              </p>
            </div>

            {/* Tech Stack & Culture Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 bg-slate-50/70 rounded-xl border border-slate-200/70 space-y-2">
                <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Core Engineering Stack
                </h4>
                {selectedCompanyModal.techStack && selectedCompanyModal.techStack.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCompanyModal.techStack.map((tech, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-white text-slate-800 border border-slate-200 font-medium text-[11px]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">Not specified for this company.</p>
                )}
              </div>

              <div className="p-3.5 bg-slate-50/70 rounded-xl border border-slate-200/70 space-y-2">
                <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Culture & Evaluation Signals
                </h4>
                {selectedCompanyModal.cultureNotes && selectedCompanyModal.cultureNotes.length > 0 ? (
                  <ul className="space-y-1 text-[11px] text-slate-600 list-disc list-inside">
                    {selectedCompanyModal.cultureNotes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">No culture highlights recorded.</p>
                )}
              </div>
            </div>

            {/* Hiring & Interview Stages (COMP-002) */}
            <div>
              <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2">
                Typical Hiring & Interview Process ({selectedCompanyModal.interviewProcess.length} Stages)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedCompanyModal.interviewProcess.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-700"
                  >
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-[10px] shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-medium">{step}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Linked Job Roles Section (Bidirectional Integration) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Cataloged Job Roles at {selectedCompanyModal.name} ({selectedModalRoles.length})
                </h4>
                <Link
                  href={`/job-roles?company=${encodeURIComponent(selectedCompanyModal.name)}`}
                  data-testid="company-view-all-roles-link"
                  onClick={() => setSelectedCompanyModal(null)}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
                >
                  Open in Job Roles <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {selectedModalRoles.length > 0 ? (
                <div className="space-y-2">
                  {selectedModalRoles.map((role) => (
                    <div
                      key={role.id}
                      data-testid={`company-linked-role-${role.id}`}
                      className="p-3 rounded-xl border border-slate-200/90 bg-white flex flex-wrap items-center justify-between gap-2 hover:border-emerald-200 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-slate-900 truncate">{role.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {role.category} • {role.difficulty} • {role.averageSalary}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Link
                          href={`/job-roles?company=${encodeURIComponent(selectedCompanyModal.name)}&role=${encodeURIComponent(role.id)}`}
                          onClick={() => setSelectedCompanyModal(null)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
                        >
                          Role Details
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            const compName = selectedCompanyModal.name;
                            setSelectedCompanyModal(null);
                            router.push(
                              `/practice?company=${encodeURIComponent(compName)}&role=${encodeURIComponent(role.title)}&category=technical`
                            );
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold hover:bg-emerald-100"
                        >
                          Practice
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
                  No full role profiles cataloged yet. Common tracks: {selectedCompanyModal.popularRoles.join(", ")}.
                </div>
              )}
            </div>

            {/* Footer Launch Actions (No phantom session creation!) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-100">
              <Link
                href={`/preparation-plans/create?company=${encodeURIComponent(selectedCompanyModal.name)}${
                  selectedModalRoles[0] ? `&role=${encodeURIComponent(selectedModalRoles[0].title)}` : ""
                }`}
                onClick={() => setSelectedCompanyModal(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-colors"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-slate-500" /> Create Study Plan
              </Link>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const comp = selectedCompanyModal;
                    const defaultRole =
                      selectedModalRoles[0]?.title || comp.popularRoles[0] || "Software Development Engineer I (SDE-1)";
                    setSelectedCompanyModal(null);
                    router.push(
                      `/practice?company=${encodeURIComponent(comp.name)}&role=${encodeURIComponent(defaultRole)}&category=technical`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Start Practice
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const comp = selectedCompanyModal;
                    const defaultRole =
                      selectedModalRoles[0]?.title || comp.popularRoles[0] || "Software Development Engineer I (SDE-1)";
                    setSelectedCompanyModal(null);
                    router.push(
                      `/video-interview?company=${encodeURIComponent(comp.name)}&role=${encodeURIComponent(defaultRole)}`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs transition-colors"
                >
                  <Video className="w-3.5 h-3.5" /> AI Video Mock
                </button>
              </div>
            </div>
          </div>
        )}
      </AccessibleCareerDialog>
    </AppShell>
  );
}

export default function CompaniesPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="p-6 bg-white rounded-2xl border border-slate-200 text-xs text-slate-500">
            Loading companies directory...
          </div>
        </AppShell>
      }
    >
      <CompaniesContent />
    </Suspense>
  );
}
