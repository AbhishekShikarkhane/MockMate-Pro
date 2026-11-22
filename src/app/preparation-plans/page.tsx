"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarCheck2,
  Plus,
  CheckCircle2,
  Circle,
  SkipForward,
  Clock,
  Trash2,
  Edit2,
  Flame,
  ChevronLeft,
  ChevronRight,
  Target,
  Sparkles,
  BookOpen,
  Video,
  ListTodo,
  Info,
  PlayCircle,
  AlertTriangle,
  ArrowRight,
  Layers,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { preparationPlanService } from "@/lib/services/preparationPlanService";
import { interviewService } from "@/lib/services/interviewService";
import { PreparationPlan, PlanActivity } from "@/types";

function PreparationPlansContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCompany = searchParams?.get("company");
  const urlRole = searchParams?.get("role");
  const urlDays = searchParams?.get("days");

  const [plans, setPlans] = useState<PreparationPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>("");
  const [selectedDay, setSelectedDay] = useState<number>(1);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [viewActivityDetail, setViewActivityDetail] = useState<PlanActivity | null>(null);

  // New plan form state
  const [targetCompany, setTargetCompany] = useState("Google");
  const [jobRole, setJobRole] = useState("Software Development Engineer I (SDE-1)");
  const [totalDays, setTotalDays] = useState<number>(15);
  const [dailyHours, setDailyHours] = useState<number>(2.5);
  const [difficulty, setDifficulty] = useState<"Beginner" | "Intermediate" | "Intensive">("Intensive");
  const [targetSkills, setTargetSkills] = useState("Dynamic Programming, Graphs, System Design, STAR");

  // Edit plan form state
  const [editTitle, setEditTitle] = useState("");
  const [editDailyHours, setEditDailyHours] = useState<number>(2.5);
  const [editDifficulty, setEditDifficulty] = useState<"Beginner" | "Intermediate" | "Intensive">("Intensive");

  useEffect(() => {
    const list = preparationPlanService.getPlans();
    setPlans(list);
    const active = list.find((p) => p.status === "active") || list[0];
    if (active) {
      setSelectedPlanId(active.id);
      setSelectedDay(active.currentDay || 1);
    }

    if (urlCompany) {
      setTargetCompany(urlCompany);
      if (urlRole) setJobRole(urlRole);
      if (urlDays) setTotalDays(Math.max(7, Number(urlDays) || 30));
      setShowCreateModal(true);
    }
  }, [urlCompany, urlRole, urlDays]);

  const activePlan = plans.find((p) => p.id === selectedPlanId) || plans[0];

  const handleToggleTask = (actId: string) => {
    if (!activePlan) return;
    const updated = preparationPlanService.toggleActivity(activePlan.id, actId);
    if (updated) {
      setPlans(preparationPlanService.getPlans());
    }
  };

  const handleSkipTask = (actId: string) => {
    if (!activePlan) return;
    const updated = preparationPlanService.skipActivity(activePlan.id, actId);
    if (updated) {
      setPlans(preparationPlanService.getPlans());
    }
  };

  const handleConfirmDeletePlan = () => {
    if (!activePlan) return;
    preparationPlanService.deletePlan(activePlan.id);
    const updated = preparationPlanService.getPlans();
    setPlans(updated);
    if (updated.length > 0) {
      setSelectedPlanId(updated[0].id);
      setSelectedDay(updated[0].currentDay || 1);
    }
    setShowDeleteModal(false);
  };

  const handleOpenEditModal = () => {
    if (!activePlan) return;
    setEditTitle(activePlan.title);
    setEditDailyHours(activePlan.dailyHours);
    setEditDifficulty(activePlan.difficulty);
    setShowEditModal(true);
  };

  const handleSaveEditPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlan) return;
    preparationPlanService.updatePlan(activePlan.id, {
      title: editTitle,
      dailyHours: editDailyHours,
      difficulty: editDifficulty,
    });
    setPlans(preparationPlanService.getPlans());
    setShowEditModal(false);
  };

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const skillsArray = targetSkills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const newPlan = preparationPlanService.createPlan({
      targetCompany,
      jobRole,
      totalDays,
      dailyHours,
      difficulty,
      targetSkills: skillsArray.length > 0 ? skillsArray : ["Data Structures", "System Design"],
    });

    setPlans(preparationPlanService.getPlans());
    setSelectedPlanId(newPlan.id);
    setSelectedDay(1);
    setShowCreateModal(false);
  };

  const handleLaunchActivitySession = (act: PlanActivity) => {
    if (!activePlan) return;
    // Launch practice session configured for this activity with linked plan and activity ID
    const newSession = interviewService.createSession({
      company: activePlan.targetCompany,
      jobRole: activePlan.jobRole,
      interviewType: act.category === "mock-interview" ? "mock" : act.category === "coding" ? "coding" : "technical",
      interactionMode: act.category === "mock-interview" ? "video" : "text",
      difficulty: activePlan.difficulty === "Beginner" ? "easy" : activePlan.difficulty === "Intensive" ? "hard" : "medium",
      planId: activePlan.id,
      activityId: act.id,
    });
    const targetUrl = act.category === "mock-interview"
      ? `/video-interview?sessionId=${newSession.id}`
      : `/practice?sessionId=${newSession.id}`;
    router.push(targetUrl);
  };

  const completionPercentage = activePlan
    ? Math.round((activePlan.completedCount / Math.max(1, activePlan.totalActivitiesCount)) * 100)
    : 0;

  const currentDayActivities = activePlan
    ? activePlan.activities.filter((a) => a.dayNumber === selectedDay)
    : [];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
              <CalendarCheck2 className="w-3.5 h-3.5 text-emerald-600" />
              Structured Syllabus & Sprint Planner
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
              Interview Preparation Plans
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Targeted daily roadmaps with technical tasks, coding exercises, and scheduled AI mock interviews that persist across sessions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              suppressHydrationWarning
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs shadow-emerald-600/30 transition-all active:scale-98"
            >
              <Plus className="w-4 h-4" /> Create New Plan
            </button>
          </div>
        </div>

        {/* Plan Selector & Progress Dashboard */}
        {activePlan ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Active Plan Overview Card */}
            <div className="lg:col-span-2 p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                      {activePlan.difficulty} Sprint
                    </span>
                    <span className="text-xs font-semibold text-slate-400 capitalize">
                      {activePlan.status}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-1">
                    {activePlan.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Target: <strong className="text-slate-800">{activePlan.targetCompany}</strong> ({activePlan.jobRole}) • {activePlan.dailyHours} hrs/day
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/preparation-plans/${activePlan.id}`}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs"
                  >
                    View Details <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <select
                    value={selectedPlanId}
                    onChange={(e) => {
                      setSelectedPlanId(e.target.value);
                      const p = plans.find((x) => x.id === e.target.value);
                      if (p) setSelectedDay(p.currentDay || 1);
                    }}
                    className="p-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={handleOpenEditModal}
                    className="p-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-50 transition-colors"
                    title="Edit Plan"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setShowDeleteModal(true)}
                    className="p-2 text-slate-400 hover:text-red-600 rounded-xl hover:bg-slate-50 transition-colors"
                    title="Delete Plan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Progress Bar & Day Stepper */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Sprint Roadmap Completion</span>
                  <span className="font-extrabold text-emerald-700">
                    {activePlan.completedCount} of {activePlan.totalActivitiesCount} tasks ({completionPercentage}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                    style={{ width: `${completionPercentage}%` }}
                  />
                </div>
              </div>

              {/* Day Selector Pills */}
              <div>
                <span className="block text-xs font-semibold text-slate-600 mb-2">
                  Roadmap Days (Viewing Day {selectedDay} of {activePlan.totalDays}):
                </span>
                <div className="flex items-center gap-2 overflow-x-auto pb-2">
                  {Array.from({ length: activePlan.totalDays }).map((_, idx) => {
                    const dayNum = idx + 1;
                    const isCurrent = dayNum === activePlan.currentDay;
                    const isSelected = dayNum === selectedDay;

                    return (
                      <button
                        key={dayNum}
                        onClick={() => setSelectedDay(dayNum)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                          isSelected
                            ? "bg-emerald-600 text-white shadow-xs shadow-emerald-600/30"
                            : isCurrent
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-300"
                            : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        Day {dayNum}
                        {isCurrent && <span className="ml-1 text-[9px] uppercase font-bold">• Active</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Quick Summary Card */}
            <div className="p-6 bg-gradient-to-br from-emerald-900 to-teal-950 text-white rounded-2xl shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-800/80 text-emerald-200 text-[11px] font-semibold border border-emerald-600/30">
                  <Flame className="w-3.5 h-3.5 text-amber-400" /> Day {selectedDay} Focus
                </div>
                <h3 className="text-base font-bold">
                  {activePlan.targetSkills[(selectedDay - 1) % activePlan.targetSkills.length] || "Core CS Mastery"}
                </h3>
                <p className="text-xs text-emerald-100/80 leading-relaxed">
                  Complete these structured modules today to build muscle memory before your scheduled mock interview round.
                </p>
              </div>

              <div className="pt-4 border-t border-emerald-800/80 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-emerald-300">Daily Target:</span>
                  <span className="font-semibold text-white">{activePlan.dailyHours} Hours</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-emerald-300">Total Activities:</span>
                  <span className="font-semibold text-white">{currentDayActivities.length} Tasks</span>
                </div>
              </div>

              <Link
                href="/video-interview"
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white text-emerald-950 font-bold text-xs hover:bg-emerald-50 transition-colors shadow-sm"
              >
                <Video className="w-4 h-4 text-emerald-700" /> Start Day {selectedDay} AI Mock
              </Link>
            </div>
          </div>
        ) : (
          <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
            <CalendarCheck2 className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">No preparation roadmap created yet</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Create a personalized 7 to 30 day preparation roadmap tailored specifically to your target company, role, and skills.
            </p>
            <div className="pt-2">
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Create Your First Plan
              </button>
            </div>
          </div>
        )}

        {/* Day Schedule Activities List */}
        {activePlan && (
          <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Day {selectedDay} Scheduled Activities ({currentDayActivities.length} Tasks)
                </h2>
                <p className="text-xs text-slate-500">
                  Tap checkbox to mark complete, click Start to begin, or view details.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedDay((prev) => Math.max(1, prev - 1))}
                  disabled={selectedDay === 1}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedDay((prev) => Math.min(activePlan.totalDays, prev + 1))}
                  disabled={selectedDay === activePlan.totalDays}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {currentDayActivities.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  No activities scheduled for this day. You can add questions from the AI Question Generator!
                </p>
              ) : (
                currentDayActivities.map((act) => (
                  <div
                    key={act.id}
                    className={`flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border transition-all ${
                      act.completed
                        ? "bg-emerald-50/40 border-emerald-200"
                        : act.skipped
                        ? "bg-slate-50/50 border-slate-200 opacity-60"
                        : "bg-white border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start gap-3 max-w-2xl">
                      <button
                        onClick={() => handleToggleTask(act.id)}
                        className="mt-0.5 text-emerald-600 shrink-0"
                      >
                        {act.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-300" />
                        )}
                      </button>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                            {act.category}
                          </span>
                          <span className="text-xs text-slate-400">•</span>
                          <span className="text-xs text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {act.estimatedDuration} mins
                          </span>
                        </div>
                        <h4
                          className={`text-sm font-semibold mt-1 ${
                            act.completed ? "line-through text-slate-400" : "text-slate-900"
                          }`}
                        >
                          {act.title}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                          {act.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <button
                        onClick={() => setViewActivityDetail(act)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        <Info className="w-3.5 h-3.5 text-slate-400" /> Details
                      </button>

                      {!act.completed && !act.skipped && (
                        <button
                          onClick={() => handleSkipTask(act.id)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
                        >
                          <SkipForward className="w-3.5 h-3.5" /> Skip
                        </button>
                      )}

                      <Link
                        href={`/preparation-plans/${activePlan.id}/activity/${act.id}`}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold border border-emerald-300 transition-colors"
                      >
                        <PlayCircle className="w-3.5 h-3.5" /> Start
                      </Link>

                      <button
                        onClick={() => handleToggleTask(act.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                          act.completed
                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                            : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs"
                        }`}
                      >
                        {act.completed ? "Completed ✓" : "Mark as Done"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* All Plans Directory */}
        {plans.length > 1 && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600" /> All Saved Roadmaps ({plans.length})
                </h3>
                <p className="text-xs text-slate-500">Access, switch, or view deep breakdown for all your target plans</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {plans.map((p) => {
                const pPct = p.totalActivitiesCount > 0 ? Math.round((p.completedCount / p.totalActivitiesCount) * 100) : 0;
                const isSelected = p.id === activePlan?.id;
                return (
                  <div
                    key={p.id}
                    className={`p-4 rounded-xl border transition-all ${
                      isSelected
                        ? "border-emerald-500 bg-emerald-50/30 ring-2 ring-emerald-500/20"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {p.targetCompany} • {p.jobRole}
                      </span>
                      {isSelected && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                          Active
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs font-bold text-slate-900 mb-1 line-clamp-1">{p.title}</h4>
                    <p className="text-[11px] text-slate-500 mb-3">{p.totalDays} Days Sprint • Day {p.currentDay} Current</p>

                    <div className="space-y-1 mb-3">
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>Progress</span>
                        <span className="font-bold text-slate-800">{pPct}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pPct}%` }} />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <Link
                        href={`/preparation-plans/${p.id}`}
                        className="flex-1 text-center py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                      >
                        View Details
                      </Link>
                      <button
                        onClick={() => {
                          setSelectedPlanId(p.id);
                          setSelectedDay(p.currentDay || 1);
                        }}
                        className="py-1.5 px-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium"
                      >
                        Select
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Create Plan Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CalendarCheck2 className="w-4 h-4 text-emerald-600" /> Create Custom Preparation Plan
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleCreatePlan} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Target Company</label>
                  <select
                    value={targetCompany}
                    onChange={(e) => setTargetCompany(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium"
                  >
                    <option value="Google">Google</option>
                    <option value="Microsoft">Microsoft</option>
                    <option value="Amazon">Amazon</option>
                    <option value="Atlassian">Atlassian</option>
                    <option value="Uber">Uber</option>
                    <option value="Adobe">Adobe</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Job Role</label>
                  <input
                    type="text"
                    value={jobRole}
                    onChange={(e) => setJobRole(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Duration</label>
                  <select
                    value={totalDays}
                    onChange={(e) => setTotalDays(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium"
                  >
                    <option value={7}>7 Days (Express)</option>
                    <option value={15}>15 Days (Sprint)</option>
                    <option value={30}>30 Days (Standard)</option>
                    <option value={45}>45 Days (Comprehensive)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Daily Prep Time</label>
                  <select
                    value={dailyHours}
                    onChange={(e) => setDailyHours(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium"
                  >
                    <option value={1}>1.0 Hour</option>
                    <option value={1.5}>1.5 Hours</option>
                    <option value={2.5}>2.5 Hours</option>
                    <option value={4}>4.0 Hours</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Pacing Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Intensive">Intensive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Target Technical & Behavioral Skills (comma separated)
                </label>
                <input
                  type="text"
                  value={targetSkills}
                  onChange={(e) => setTargetSkills(e.target.value)}
                  placeholder="e.g. Dynamic Programming, Trees, System Design, STAR"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs shadow-emerald-600/30"
                >
                  Generate Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Plan Modal */}
      {showEditModal && activePlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-emerald-600" /> Edit Preparation Plan Details
              </h3>
              <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-700">
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleSaveEditPlan} className="space-y-4">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Plan Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Daily Prep Time</label>
                  <select
                    value={editDailyHours}
                    onChange={(e) => setEditDailyHours(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                  >
                    <option value={1}>1.0 Hour</option>
                    <option value={1.5}>1.5 Hours</option>
                    <option value={2.5}>2.5 Hours</option>
                    <option value={4}>4.0 Hours</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Difficulty</label>
                  <select
                    value={editDifficulty}
                    onChange={(e) => setEditDifficulty(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Intensive">Intensive</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Plan Confirmation Modal */}
      {showDeleteModal && activePlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0 border border-red-200">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Preparation Plan?</h3>
                <p className="text-slate-500">This action will remove "{activePlan.title}".</p>
              </div>
            </div>

            <p className="text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
              Are you sure you want to delete this plan? All logged activity completion progress for this roadmap will be removed.
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-50 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeletePlan}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow-xs"
              >
                Yes, Delete Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Activity Detail Modal */}
      {viewActivityDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800">
                {viewActivityDetail.category} Activity
              </span>
              <button
                type="button"
                onClick={() => setViewActivityDetail(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕ Close
              </button>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900">{viewActivityDetail.title}</h3>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" /> Estimated Duration: {viewActivityDetail.estimatedDuration} minutes
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-slate-700 leading-relaxed">
              <strong className="block text-slate-900 mb-1">Syllabus Overview:</strong>
              {viewActivityDetail.description}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setViewActivityDetail(null)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-50 font-semibold"
              >
                Close
              </button>
              <Link
                href={`/preparation-plans/${activePlan.id}/activity/${viewActivityDetail.id}`}
                onClick={() => setViewActivityDetail(null)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs flex items-center gap-1.5"
              >
                <PlayCircle className="w-4 h-4" /> Start Exercise Now
              </Link>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function PreparationPlansPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="flex flex-col items-center gap-3">
              <Sparkles className="w-8 h-8 text-emerald-600 animate-spin" />
              <p className="text-sm font-medium text-slate-600">Loading Preparation Roadmaps...</p>
            </div>
          </div>
        </AppShell>
      }
    >
      <PreparationPlansContent />
    </Suspense>
  );
}
