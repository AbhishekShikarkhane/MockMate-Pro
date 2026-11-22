"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  CalendarPlus,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { companyService } from "@/lib/services/companyService";
import { jobRoleService } from "@/lib/services/jobRoleService";
import { interviewService } from "@/lib/services/interviewService";
import { Company, JobRole } from "@/types";

export default function CompaniesPage() {
  const router = useRouter();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [jobRoles, setJobRoles] = useState<JobRole[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIndustry, setSelectedIndustry] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [selectedCompanyModal, setSelectedCompanyModal] = useState<Company | null>(null);

  useEffect(() => {
    setCompanies(companyService.getCompanies());
    setJobRoles(jobRoleService.getJobRoles());
  }, []);

  const handleToggleBookmark = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = companyService.toggleBookmark(id);
    setCompanies(updated);
  };

  const industries = companyService.getIndustries();
  const difficulties = ["All", "Moderate", "Challenging", "High", "Very High"];

  const filteredCompanies = companies.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.headquarters.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.techStack && c.techStack.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())));
    const matchesIndustry = selectedIndustry === "All" || c.industry === selectedIndustry;
    const matchesDiff = selectedDifficulty === "All" || c.hiringDifficulty === selectedDifficulty;
    return matchesSearch && matchesIndustry && matchesDiff;
  });

  const handleStartInterviewForCompany = (compName: string, roleName?: string) => {
    interviewService.createSession({
      company: compName,
      jobRole: roleName || "Software Development Engineer (SDE-1)",
      interviewType: "technical",
      interactionMode: "video",
      difficulty: "medium",
    });
    router.push(`/video-interview?company=${encodeURIComponent(compName)}&role=${encodeURIComponent(roleName || "Software Development Engineer (SDE-1)")}`);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
                <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                Target Employers Directory ({companies.length} Companies)
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
                Explore Tech Companies
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Understand hiring difficulty, interview processes, tech stacks, and active career tracks across 10 industries.
              </p>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-3 mt-4 pt-4 border-t border-slate-100 text-xs">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search companies by name, tech stack, headquarters..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-semibold">Difficulty:</span>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700"
              >
                {difficulties.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
              {industries.map((ind) => (
                <button
                  key={ind}
                  type="button"
                  onClick={() => setSelectedIndustry(ind)}
                  className={`px-3 py-1.5 rounded-xl font-medium shrink-0 transition-all ${
                    selectedIndustry === ind
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {ind}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Company Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCompanies.map((c) => {
            const rolesForCompany = jobRoles.filter((r) => r.companyId === c.id || r.companyName === c.name);

            return (
              <div
                key={c.id}
                onClick={() => setSelectedCompanyModal(c)}
                className="flex flex-col justify-between p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-800 font-extrabold flex items-center justify-center text-lg border border-slate-200 shrink-0">
                        {c.name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                          {c.name}
                        </h3>
                        <p className="text-[11px] text-slate-400">{c.industry}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleToggleBookmark(c.id, e)}
                      className="p-1 text-slate-400 hover:text-emerald-600 transition-colors"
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
                  {c.techStack && c.techStack.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {c.techStack.slice(0, 4).map((tech, idx) => (
                        <span key={idx} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                          {tech}
                        </span>
                      ))}
                      {c.techStack.length > 4 && (
                        <span className="text-[10px] px-1 py-0.5 text-slate-400">
                          +{c.techStack.length - 4}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="mt-3 space-y-1.5 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{c.headquarters}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Difficulty: <strong className="text-emerald-800">{c.hiringDifficulty}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-500">
                    {rolesForCompany.length} Roles Cataloged
                  </span>
                  <span className="flex items-center gap-1 font-bold text-emerald-700 group-hover:translate-x-1 transition-transform">
                    Explore Details <ChevronRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Company Details Modal */}
      {selectedCompanyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-900 font-bold flex items-center justify-center text-base">
                  {selectedCompanyModal.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{selectedCompanyModal.name}</h3>
                  <p className="text-xs text-slate-400">{selectedCompanyModal.industry} • HQ: {selectedCompanyModal.headquarters}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCompanyModal(null)}
                className="text-slate-400 hover:text-slate-700 font-semibold"
              >
                ✕ Close
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {selectedCompanyModal.description}
            </p>

            {/* Tech Stack */}
            {selectedCompanyModal.techStack && (
              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-1.5 uppercase tracking-wider">
                  Primary Technology Stack:
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCompanyModal.techStack.map((tech, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium text-xs">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Hiring Process Rounds */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 mb-2 uppercase tracking-wider">
                Hiring & Interview Stages:
              </h4>
              <div className="space-y-1.5">
                {selectedCompanyModal.interviewProcess.map((step, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-slate-700">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-[10px]">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Available roles with action buttons */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 mb-2 uppercase tracking-wider">
                Popular Roles (Click to launch preparation):
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedCompanyModal.popularRoles.map((role, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const comp = selectedCompanyModal;
                      setSelectedCompanyModal(null);
                      handleStartInterviewForCompany(comp.name, role);
                    }}
                    className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors flex items-center gap-1"
                  >
                    <Video className="w-3 h-3 text-emerald-600" /> {role}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <Link
                href={`/preparation-plans?company=${encodeURIComponent(selectedCompanyModal.name)}`}
                onClick={() => setSelectedCompanyModal(null)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-colors"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-slate-500" /> Create Plan
              </Link>

              <button
                type="button"
                onClick={() => {
                  const comp = selectedCompanyModal;
                  setSelectedCompanyModal(null);
                  handleStartInterviewForCompany(comp.name);
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs"
              >
                <Video className="w-3.5 h-3.5" /> Start Mock Interview
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
