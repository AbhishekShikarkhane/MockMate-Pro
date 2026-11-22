"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Search,
  Bookmark,
  BookmarkCheck,
  Award,
  Video,
  PlayCircle,
  Layers,
  ChevronRight,
  Sparkles,
  CalendarPlus,
  BookOpen,
  DollarSign,
  Clock,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { jobRoleService } from "@/lib/services/jobRoleService";
import { interviewService } from "@/lib/services/interviewService";
import { JobRole } from "@/types";

export default function JobRolesPage() {
  const router = useRouter();
  const [jobRoles, setJobRoles] = useState<JobRole[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [selectedRoleModal, setSelectedRoleModal] = useState<JobRole | null>(null);

  useEffect(() => {
    setJobRoles(jobRoleService.getJobRoles());
  }, []);

  const handleToggleBookmark = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = jobRoleService.toggleBookmark(id);
    setJobRoles(updated);
  };

  const handleStartPrep = (role: JobRole) => {
    interviewService.createSession({
      company: role.companyName,
      jobRole: role.title,
      interviewType: "technical",
      interactionMode: "video",
      difficulty: role.difficulty.toLowerCase() as any,
    });
    router.push(`/video-interview?company=${encodeURIComponent(role.companyName)}&role=${encodeURIComponent(role.title)}&difficulty=${encodeURIComponent(role.difficulty.toLowerCase())}`);
  };

  const categories = jobRoleService.getCategories();
  const difficulties = ["All", "Easy", "Medium", "Hard"];

  const filteredRoles = jobRoles.filter((r) => {
    const matchesSearch =
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.requiredSkills.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (r.department && r.department.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (r.interviewTopics && r.interviewTopics.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())));
    const matchesCat = selectedCategory === "All" || r.category === selectedCategory;
    const matchesDiff = selectedDifficulty === "All" || r.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();
    return matchesSearch && matchesCat && matchesDiff;
  });

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
                <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                Target Opportunities ({jobRoles.length} Roles Cataloged)
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
                Explore Job Roles & Career Profiles
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Review skill prerequisites, core responsibilities, key interview topics, and salary bands. Practice targeted mock interviews with one click.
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
                placeholder="Search job titles, required skills, interview topics, company..."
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
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl font-medium shrink-0 transition-all ${
                    selectedCategory === cat
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Roles List Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRoles.map((role) => (
            <div
              key={role.id}
              onClick={() => setSelectedRoleModal(role)}
              className="flex flex-col justify-between p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 hover:shadow-sm transition-all space-y-4 cursor-pointer group"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                      {role.companyName}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 mt-1.5 leading-snug group-hover:text-emerald-800 transition-colors">
                      {role.title}
                    </h3>
                    {role.department && (
                      <p className="text-[11px] text-slate-400 mt-0.5">{role.department}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleToggleBookmark(role.id, e)}
                    className="p-1 text-slate-400 hover:text-emerald-600 transition-colors"
                  >
                    {role.bookmarked ? (
                      <BookmarkCheck className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                    ) : (
                      <Bookmark className="w-5 h-5" />
                    )}
                  </button>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 mt-2 leading-relaxed">
                  {role.description}
                </p>

                {/* Meta details */}
                <div className="mt-3 space-y-1 text-xs text-slate-500">
                  <div className="flex items-center justify-between">
                    <span>Average Compensation:</span>
                    <strong className="text-slate-800">{role.averageSalary}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Interview Difficulty:</span>
                    <strong
                      className={
                        role.difficulty === "Hard"
                          ? "text-red-600"
                          : role.difficulty === "Medium"
                          ? "text-amber-600"
                          : "text-emerald-600"
                      }
                    >
                      {role.difficulty}
                    </strong>
                  </div>
                </div>

                {/* Required Skills Chips */}
                <div className="mt-3">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block mb-1.5">
                    Core Prerequisites:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {role.requiredSkills.slice(0, 4).map((sk, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700"
                      >
                        {sk}
                      </span>
                    ))}
                    {role.requiredSkills.length > 4 && (
                      <span className="text-[11px] px-1 py-0.5 text-slate-400">
                        +{role.requiredSkills.length - 4}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-xs">
                <Link
                  href={`/preparation-plans?company=${encodeURIComponent(role.companyName)}&role=${encodeURIComponent(role.title)}&days=${role.suggestedPreparationDays || 30}`}
                  onClick={(e) => e.stopPropagation()}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold transition-colors"
                >
                  <CalendarPlus className="w-3.5 h-3.5 text-slate-400" /> Plan ({role.suggestedPreparationDays || 30}d)
                </Link>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleStartPrep(role);
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs shadow-emerald-600/30 transition-all active:scale-98"
                >
                  <Video className="w-3.5 h-3.5" /> AI Mock
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Role Details Modal */}
      {selectedRoleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                  {selectedRoleModal.companyName} • {selectedRoleModal.category}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">{selectedRoleModal.title}</h3>
                <p className="text-xs text-slate-400">
                  {selectedRoleModal.department ? `${selectedRoleModal.department} • ` : ""}
                  Experience: {selectedRoleModal.experienceLevel} • Compensation: {selectedRoleModal.averageSalary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoleModal(null)}
                className="text-slate-400 hover:text-slate-700 font-semibold"
              >
                ✕ Close
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {selectedRoleModal.description}
            </p>

            {/* Core Responsibilities */}
            {selectedRoleModal.responsibilities && selectedRoleModal.responsibilities.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-1.5 uppercase tracking-wider">
                  Core Responsibilities:
                </h4>
                <ul className="space-y-1 text-xs text-slate-600 list-disc list-inside">
                  {selectedRoleModal.responsibilities.map((resp, idx) => (
                    <li key={idx}>{resp}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Key Interview Topics */}
            {selectedRoleModal.interviewTopics && selectedRoleModal.interviewTopics.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-1.5 uppercase tracking-wider">
                  Key Interview Topics & Evaluation Focus:
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedRoleModal.interviewTopics.map((topic, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium text-xs">
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Skills */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 mb-1.5 uppercase tracking-wider">
                Required Technical Prerequisites:
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedRoleModal.requiredSkills.map((sk, idx) => (
                  <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-xs">
                    {sk}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <Link
                href={`/preparation-plans?company=${encodeURIComponent(selectedRoleModal.companyName)}&role=${encodeURIComponent(selectedRoleModal.title)}&days=${selectedRoleModal.suggestedPreparationDays || 30}`}
                onClick={() => setSelectedRoleModal(null)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-colors"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-slate-500" /> Create {selectedRoleModal.suggestedPreparationDays || 30}-Day Plan
              </Link>

              <button
                type="button"
                onClick={() => {
                  const role = selectedRoleModal;
                  setSelectedRoleModal(null);
                  handleStartPrep(role);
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
