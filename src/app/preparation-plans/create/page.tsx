"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarCheck2,
  Sparkles,
  ArrowLeft,
  Building2,
  Briefcase,
  Clock,
  Target,
  Flame,
  CheckCircle2,
  Layers,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { preparationPlanService } from "@/lib/services/preparationPlanService";
import { companyService } from "@/lib/services/companyService";
import { jobRoleService } from "@/lib/services/jobRoleService";
import { Company, JobRole } from "@/types";

const POPULAR_SKILLS = [
  "Data Structures & Algorithms",
  "System Design & Scalability",
  "Dynamic Programming",
  "Object-Oriented Design",
  "SQL & Database Indexing",
  "Concurrency & Multithreading",
  "Behavioral & STAR Method",
  "Distributed Systems",
  "API Design & Microservices",
  "Frontend Architecture",
];

function CreatePlanContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlCompany = searchParams?.get("company");
  const urlRole = searchParams?.get("role");
  const urlDays = searchParams?.get("days");

  const [companies, setCompanies] = useState<Company[]>([]);
  const [availableRoles, setAvailableRoles] = useState<JobRole[]>([]);

  // Form states
  const [targetCompany, setTargetCompany] = useState<string>("Google");
  const [customCompany, setCustomCompany] = useState<string>("");
  const [jobRole, setJobRole] = useState<string>("Software Development Engineer I (SDE-1)");
  const [customRole, setCustomRole] = useState<string>("");
  const [totalDays, setTotalDays] = useState<number>(15);
  const [dailyHours, setDailyHours] = useState<number>(2.5);
  const [difficulty, setDifficulty] = useState<"Beginner" | "Intermediate" | "Intensive">("Intensive");
  const [selectedSkills, setSelectedSkills] = useState<string[]>([
    "Data Structures & Algorithms",
    "System Design & Scalability",
    "Behavioral & STAR Method",
  ]);
  const [customSkillInput, setCustomSkillInput] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const comps = companyService.getCompanies();
    setCompanies(comps);

    const initialCompany = urlCompany || "Google";
    setTargetCompany(initialCompany);

    const roles = jobRoleService.getJobRolesByCompany(initialCompany);
    setAvailableRoles(roles);

    if (urlRole) {
      setJobRole(urlRole);
    } else if (roles.length > 0) {
      setJobRole(roles[0].title);
    }

    if (urlDays) {
      setTotalDays(Math.max(7, Number(urlDays) || 15));
    }
  }, [urlCompany, urlRole, urlDays]);

  const handleCompanyChange = (c: string) => {
    setTargetCompany(c);
    if (c !== "custom") {
      const roles = jobRoleService.getJobRolesByCompany(c);
      setAvailableRoles(roles);
      if (roles.length > 0) {
        setJobRole(roles[0].title);
      }
    }
  };

  const handleToggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleAddCustomSkill = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && customSkillInput.trim()) {
      e.preventDefault();
      const trimmed = customSkillInput.trim();
      if (!selectedSkills.includes(trimmed)) {
        setSelectedSkills((prev) => [...prev, trimmed]);
      }
      setCustomSkillInput("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const finalCompany = targetCompany === "custom" ? customCompany.trim() || "Target Tech Company" : targetCompany;
    const finalRole = jobRole === "custom" ? customRole.trim() || "Software Engineer" : jobRole;
    const finalSkills = selectedSkills.length > 0 ? selectedSkills : ["Data Structures", "System Design"];

    const newPlan = preparationPlanService.createPlan({
      targetCompany: finalCompany,
      jobRole: finalRole,
      totalDays,
      dailyHours,
      difficulty,
      targetSkills: finalSkills,
    });

    router.push(`/preparation-plans/${newPlan.id}`);
  };

  const estimatedActivities = totalDays * 2;
  const estimatedQuestions = totalDays * 4;
  const startDate = new Date();
  const targetEndDate = new Date(Date.now() + totalDays * 86400000);
  const formattedEndDate = targetEndDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/dashboard" className="hover:text-emerald-700 transition-colors">
            Dashboard
          </Link>
          <span>/</span>
          <Link href="/preparation-plans" className="hover:text-emerald-700 transition-colors">
            Preparation Plans
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-800">Create Custom Roadmap</span>
        </div>

        {/* Page Header */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200/60">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            AI-Engineered Preparation Roadmap
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">
            Design Your Custom Preparation Plan
          </h1>
          <p className="text-xs text-slate-500 max-w-2xl">
            Configure your target company, job role, sprint duration, and core competencies. MockMate will generate a persistent daily syllabus with assigned questions and mock interviews.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            <form onSubmit={handleSubmit} className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-6">
              {/* Step 1: Target Company & Job Role */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Building2 className="w-4 h-4 text-emerald-600" /> 1. Target Company & Role
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Target Company
                    </label>
                    <select
                      value={targetCompany}
                      onChange={(e) => handleCompanyChange(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                    >
                      {companies.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name} ({c.industry})
                        </option>
                      ))}
                      <option value="custom">+ Other / Custom Company</option>
                    </select>

                    {targetCompany === "custom" && (
                      <input
                        type="text"
                        value={customCompany}
                        onChange={(e) => setCustomCompany(e.target.value)}
                        placeholder="Enter company name..."
                        className="mt-2 w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Target Job Role
                    </label>
                    {targetCompany !== "custom" && availableRoles.length > 0 ? (
                      <select
                        value={jobRole}
                        onChange={(e) => setJobRole(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                      >
                        {availableRoles.map((r) => (
                          <option key={r.id} value={r.title}>
                            {r.title}
                          </option>
                        ))}
                        <option value="custom">+ Custom Job Role</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={jobRole === "custom" ? customRole : jobRole}
                        onChange={(e) => {
                          setJobRole("custom");
                          setCustomRole(e.target.value);
                        }}
                        placeholder="e.g. Lead Full Stack Engineer"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                      />
                    )}

                    {jobRole === "custom" && targetCompany !== "custom" && (
                      <input
                        type="text"
                        value={customRole}
                        onChange={(e) => setCustomRole(e.target.value)}
                        placeholder="Enter custom role title..."
                        className="mt-2 w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Step 2: Duration, Hours, and Pacing */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Clock className="w-4 h-4 text-emerald-600" /> 2. Sprint Duration & Pacing
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Sprint Length
                    </label>
                    <select
                      value={totalDays}
                      onChange={(e) => setTotalDays(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                    >
                      <option value={7}>7 Days (Express Crash Course)</option>
                      <option value={15}>15 Days (Targeted Sprint)</option>
                      <option value={30}>30 Days (Standard Preparation)</option>
                      <option value={45}>45 Days (Comprehensive Mastery)</option>
                      <option value={60}>60 Days (Full Placement Bootcamp)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Daily Study Hours
                    </label>
                    <select
                      value={dailyHours}
                      onChange={(e) => setDailyHours(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                    >
                      <option value={1.0}>1.0 Hour / Day (Light)</option>
                      <option value={1.5}>1.5 Hours / Day (Moderate)</option>
                      <option value={2.0}>2.0 Hours / Day (Steady)</option>
                      <option value={2.5}>2.5 Hours / Day (Recommended)</option>
                      <option value={4.0}>4.0 Hours / Day (Intensive)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Pacing Difficulty
                    </label>
                    <select
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                    >
                      <option value="Beginner">Beginner (Foundational)</option>
                      <option value="Intermediate">Intermediate (Industry Ready)</option>
                      <option value="Intensive">Intensive (Bar Raiser)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Step 3: Target Technical & Behavioral Skills */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Target className="w-4 h-4 text-emerald-600" /> 3. Target Competencies & Focus Skills
                </h3>
                <p className="text-xs text-slate-500">
                  Select key topics to prioritize in daily tasks, coding challenges, and mock interview questions.
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  {POPULAR_SKILLS.map((skill) => {
                    const isSelected = selectedSkills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => handleToggleSkill(skill)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                          isSelected
                            ? "bg-emerald-50 text-emerald-800 border-emerald-300 ring-1 ring-emerald-400/40"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {isSelected && <span className="mr-1">✓</span>}
                        {skill}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <input
                    type="text"
                    value={customSkillInput}
                    onChange={(e) => setCustomSkillInput(e.target.value)}
                    onKeyDown={handleAddCustomSkill}
                    placeholder="Type custom skill and press Enter..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                  />
                </div>
              </div>

              {/* Form Action */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <Link
                  href="/preparation-plans"
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-colors"
                >
                  Cancel
                </Link>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shadow-emerald-600/30 transition-all active:scale-98 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  {isSubmitting ? "Generating Plan..." : "Generate Preparation Roadmap"}
                </button>
              </div>
            </form>
          </div>

          {/* Live Preview Sidebar (1 col) */}
          <div className="space-y-4">
            <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600" /> Roadmap Preview
                </h3>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800">
                  {difficulty}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Target Company</span>
                  <p className="font-bold text-slate-900 text-sm">
                    {targetCompany === "custom" ? customCompany || "Custom Company" : targetCompany}
                  </p>
                </div>

                <div>
                  <span className="text-slate-400 block text-[11px]">Role</span>
                  <p className="font-semibold text-slate-800">
                    {jobRole === "custom" ? customRole || "Custom Role" : jobRole}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px]">Sprint Length</span>
                    <span className="font-bold text-slate-900">{totalDays} Days</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px]">Study Pace</span>
                    <span className="font-bold text-slate-900">{dailyHours} hrs/day</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 bg-emerald-50/50 rounded-xl border border-emerald-200/50">
                    <span className="text-emerald-700 block text-[10px]">Scheduled Tasks</span>
                    <span className="font-bold text-emerald-900">~{estimatedActivities} Activities</span>
                  </div>
                  <div className="p-2.5 bg-emerald-50/50 rounded-xl border border-emerald-200/50">
                    <span className="text-emerald-700 block text-[10px]">Questions</span>
                    <span className="font-bold text-emerald-900">~{estimatedQuestions} Questions</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-1">
                  <span className="text-slate-400 block text-[11px]">Target Completion</span>
                  <p className="font-medium text-slate-800 flex items-center gap-1.5">
                    <CalendarCheck2 className="w-3.5 h-3.5 text-emerald-600" /> {formattedEndDate}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <span className="text-slate-400 block text-[11px] mb-1.5">Selected Competencies:</span>
                  <div className="flex flex-wrap gap-1">
                    {selectedSkills.map((s, idx) => (
                      <span key={idx} className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200/80 text-xs text-emerald-900 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-emerald-950">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Persistent Roadmap Guarantee
              </div>
              <p className="text-[11px] text-emerald-800 leading-relaxed">
                Every generated activity is pinned with persistent questions and full tracking. Progress updates synchronize across your dashboard, analytics, and interview history.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function CreatePlanPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="flex flex-col items-center gap-3">
              <Sparkles className="w-8 h-8 text-emerald-600 animate-spin" />
              <p className="text-sm font-medium text-slate-600">Loading Plan Studio...</p>
            </div>
          </div>
        </AppShell>
      }
    >
      <CreatePlanContent />
    </Suspense>
  );
}
