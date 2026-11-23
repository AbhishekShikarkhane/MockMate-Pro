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
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { preparationPlanService } from "@/lib/services/preparationPlanService";
import { interviewService } from "@/lib/services/interviewService";
import { PreparationPlan, PlanActivity, PlanDayProgress } from "@/types";

function PreparationPlansContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCompany = searchParams?.get("company");
  const urlRole = searchParams?.get("role");
  const urlDays = searchParams?.get("days");

  const [plans, setPlans] = useState<PreparationPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>("");
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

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

  const toggleQuestionExpansion = (actId: string) => {
    setExpandedQuestions((prev) => ({ ...prev, [actId]: !prev[actId] }));
  };

  // Metrics & Progress Calculations
  const daysProgress: PlanDayProgress[] = activePlan
    ? preparationPlanService.getAllDaysProgress(activePlan)
    : [];
  const currentDayProgress: PlanDayProgress | null = activePlan
    ? preparationPlanService.getDayProgress(activePlan, selectedDay)
    : null;
  const completedActivities = activePlan ? activePlan.activities.filter((a) => a.completed) : [];
  const skippedActivities = activePlan ? activePlan.activities.filter((a) => a.skipped) : [];
  const pendingActivities = activePlan
    ? activePlan.activities.filter((a) => !a.completed && !a.skipped)
    : [];
  const completionPercentage = activePlan
    ? Math.round((completedActivities.length / Math.max(1, activePlan.totalActivitiesCount)) * 100)
    : 0;

  const currentDayActivities = activePlan
    ? activePlan.activities.filter((a) => a.dayNumber === selectedDay)
    : [];

  const startDateFormatted = activePlan
    ? new Date(activePlan.startDate).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";
  const targetEndDate = activePlan
    ? new Date(new Date(activePlan.startDate).getTime() + activePlan.totalDays * 86400000)
    : null;
  const targetEndDateFormatted = targetEndDate
    ? targetEndDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200/60">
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

          <div className="flex items-center gap-2">
            <Link
              href="/preparation-plans/create"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Plan Studio
            </Link>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              suppressHydrationWarning
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shadow-emerald-600/30 transition-all active:scale-98"
            >
              <Plus className="w-4 h-4" /> Create New Plan
            </button>
          </div>
        </div>

        {/* Plan Selector & Progress Dashboard */}
        {activePlan ? (
          <div className="space-y-6">
            {/* Active Plan Overview Card (Matches [id] design standard) */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200/60">
                      {activePlan.targetCompany} • {activePlan.difficulty}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md capitalize ${
                        activePlan.status === "completed"
                          ? "bg-emerald-100 text-emerald-800"
                          : activePlan.status === "active"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {activePlan.status}
                    </span>
                    <span className="text-xs text-slate-400">
                      Sprint Duration: {activePlan.totalDays} Days ({startDateFormatted} – {targetEndDateFormatted})
                    </span>
                  </div>

                  <h2 className="text-xl md:text-2xl font-bold text-slate-900">{activePlan.title}</h2>

                  <p className="text-xs text-slate-500">
                    Target Role: <strong className="text-slate-800 font-semibold">{activePlan.jobRole}</strong> • Study Pace:{" "}
                    <strong className="text-slate-800 font-semibold">{activePlan.dailyHours} hrs/day</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/preparation-plans/${activePlan.id}`}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs shadow-emerald-600/20"
                  >
                    View Roadmap Details <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <select
                    value={selectedPlanId}
                    onChange={(e) => {
                      setSelectedPlanId(e.target.value);
                      const p = plans.find((x) => x.id === e.target.value);
                      if (p) setSelectedDay(p.currentDay || 1);
                    }}
                    className="p-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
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
                    title="Edit Plan Details"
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

              {/* 4 Metrics Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                  <span className="text-slate-500 font-medium">Roadmap Progress</span>
                  <p className="text-lg font-bold text-emerald-800">{completionPercentage}%</p>
                  <span className="text-[11px] text-slate-400">
                    {completedActivities.length} of {activePlan.totalActivitiesCount} tasks done
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                  <span className="text-slate-500 font-medium">Current Milestone</span>
                  <p className="text-lg font-bold text-slate-900">
                    Day {activePlan.currentDay} of {activePlan.totalDays}
                  </p>
                  <span className="text-[11px] text-slate-400">Active Study Day</span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                  <span className="text-slate-500 font-medium">Task Breakdown</span>
                  <p className="text-lg font-bold text-slate-900">
                    {pendingActivities.length} Pending
                  </p>
                  <span className="text-[11px] text-slate-400">
                    {skippedActivities.length} Skipped • {completedActivities.length} Completed
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                  <span className="text-slate-500 font-medium">Questions Practiced</span>
                  <p className="text-lg font-bold text-teal-700">
                    {daysProgress.reduce((acc, d) => acc + d.answeredQuestions, 0)} Answered
                  </p>
                  <span className="text-[11px] text-slate-400">
                    {daysProgress.reduce((acc, d) => acc + d.totalQuestions, 0)} Total Assigned
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Overall Syllabus Completion</span>
                  <span className="font-extrabold text-emerald-700">{completionPercentage}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                    style={{ width: `${completionPercentage}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Daily Roadmap Schedule & 2-Tier Day Stepper with Live Badges */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <CalendarCheck2 className="w-4 h-4 text-emerald-600" /> Daily Roadmap Schedule & Progress
                  </h2>
                  <p className="text-xs text-slate-500">
                    Each preparation day computes its live status from actual activity completion records.
                  </p>
                </div>
              </div>

              {/* 2-Tier Day Selector Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {daysProgress.map((dp) => {
                  const dayNum = dp.dayNumber;
                  const isSelected = dayNum === selectedDay;
                  const isCurrent = dayNum === activePlan.currentDay;

                  return (
                    <button
                      key={dayNum}
                      onClick={() => setSelectedDay(dayNum)}
                      className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold shrink-0 transition-all border ${
                        isSelected
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                          : isCurrent
                          ? "bg-emerald-50 text-emerald-900 border-emerald-300"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        <span>Day {dayNum}</span>
                        {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                      </div>

                      <span
                        className={`text-[9px] uppercase px-1.5 py-0.2 rounded font-bold ${
                          dp.status === "COMPLETED"
                            ? isSelected
                              ? "bg-white/20 text-white"
                              : "bg-emerald-100 text-emerald-800"
                            : dp.status === "IN_PROGRESS"
                            ? isSelected
                              ? "bg-amber-400 text-slate-900"
                              : "bg-amber-100 text-amber-800"
                            : dp.status === "SKIPPED"
                            ? isSelected
                              ? "bg-white/20 text-white"
                              : "bg-slate-200 text-slate-600"
                            : isSelected
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        {dp.status === "NOT_STARTED" ? "Not Started" : dp.status === "IN_PROGRESS" ? "In Progress" : dp.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Day Activities List */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200/60">
                      Day {selectedDay} Schedule
                    </span>
                    {currentDayProgress && (
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-md uppercase ${
                          currentDayProgress.status === "COMPLETED"
                            ? "bg-emerald-100 text-emerald-800"
                            : currentDayProgress.status === "IN_PROGRESS"
                            ? "bg-amber-100 text-amber-800"
                            : currentDayProgress.status === "SKIPPED"
                            ? "bg-slate-200 text-slate-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        Status: {currentDayProgress.status}
                      </span>
                    )}
                  </div>
                  {currentDayProgress && (
                    <p className="text-xs text-slate-500 mt-1">
                      {currentDayProgress.completedActivities} of {currentDayProgress.totalActivities} activities completed •{" "}
                      {currentDayProgress.answeredQuestions} of {currentDayProgress.totalQuestions} questions answered
                    </p>
                  )}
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

              <div className="space-y-4">
                {currentDayActivities.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    No activities scheduled for Day {selectedDay}.
                  </p>
                ) : (
                  currentDayActivities.map((act) => {
                    const questions = act.questions || [];
                    const answersMap = act.answers || {};
                    const answeredCount = questions.filter(
                      (q) => answersMap[q.id] && !answersMap[q.id].skipped && answersMap[q.id].answer.trim().length > 0
                    ).length;
                    const skippedCount = questions.filter((q) => answersMap[q.id]?.skipped).length;
                    const remainingCount = Math.max(0, questions.length - answeredCount - skippedCount);
                    const isExpanded = !!expandedQuestions[act.id];

                    return (
                      <div
                        key={act.id}
                        className={`p-5 rounded-2xl border transition-all space-y-4 ${
                          act.completed
                            ? "bg-emerald-50/30 border-emerald-200"
                            : act.skipped
                            ? "bg-slate-50/50 border-slate-200 opacity-70"
                            : "bg-white border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-start gap-3 max-w-2xl">
                            <button
                              onClick={() => handleToggleTask(act.id)}
                              className="mt-0.5 text-emerald-600 shrink-0"
                              title={act.completed ? "Mark incomplete" : "Mark complete"}
                            >
                              {act.completed ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                              ) : (
                                <Circle className="w-5 h-5 text-slate-300" />
                              )}
                            </button>
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                                  {act.category}
                                </span>
                                <span className="text-xs text-slate-400">•</span>
                                <span className="text-xs text-slate-500 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-slate-400" /> {act.estimatedDuration} mins
                                </span>
                                <span className="text-xs text-slate-400">•</span>
                                <span className="text-xs font-semibold text-emerald-700">
                                  {questions.length} Assigned Questions
                                </span>
                              </div>
                              <h3
                                className={`text-sm font-bold ${
                                  act.completed ? "line-through text-slate-400" : "text-slate-900"
                                }`}
                              >
                                {act.title}
                              </h3>
                              <p className="text-xs text-slate-600 leading-relaxed">{act.description}</p>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => toggleQuestionExpansion(act.id)}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-medium"
                            >
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              {isExpanded ? "Hide Questions" : "View Questions"}
                            </button>

                            {!act.completed && !act.skipped && (
                              <button
                                type="button"
                                onClick={() => handleSkipTask(act.id)}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 font-medium"
                              >
                                <SkipForward className="w-3.5 h-3.5" /> Skip
                              </button>
                            )}

                            <Link
                              href={`/preparation-plans/${activePlan.id}/activity/${act.id}`}
                              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all shadow-xs"
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                              {act.completed ? "Review Activity" : answeredCount > 0 ? "Continue" : "Start"}
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleToggleTask(act.id)}
                              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                                act.completed
                                  ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                              }`}
                            >
                              {act.completed ? "Completed ✓" : "Mark Done"}
                            </button>
                          </div>
                        </div>

                        {/* Question Breakdown Pills */}
                        <div className="flex flex-wrap items-center gap-3 pt-2 text-[11px] text-slate-600 border-t border-slate-100">
                          <span className="font-semibold text-slate-700">Question Metrics:</span>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-medium border border-emerald-200/50">
                            {answeredCount} Answered
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-medium border border-amber-200/50">
                            {skippedCount} Skipped
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                            {remainingCount} Remaining
                          </span>
                          {act.score !== undefined && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-bold ml-auto">
                              Activity Score: {act.score}/100
                            </span>
                          )}
                        </div>

                        {/* Expandable Assigned Questions List */}
                        {isExpanded && (
                          <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-3 animate-fade-in text-xs">
                            <div className="flex items-center justify-between pb-1 border-b border-slate-200">
                              <span className="font-bold text-slate-800">
                                Assigned Questions for this Activity ({questions.length})
                              </span>
                              <span className="text-[11px] text-slate-500">Persistent across sessions</span>
                            </div>

                            {questions.length === 0 ? (
                              <p className="text-slate-400">No questions attached to this activity.</p>
                            ) : (
                              questions.map((q, qIdx) => {
                                const ans = answersMap[q.id];
                                const isAnswered = ans && !ans.skipped && ans.answer.trim().length > 0;
                                const isSkipped = ans?.skipped;

                                return (
                                  <div
                                    key={q.id}
                                    className="p-3 bg-white rounded-lg border border-slate-200/80 space-y-2"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded text-[11px]">
                                          Q{qIdx + 1}
                                        </span>
                                        <span className="text-slate-500 uppercase text-[10px] font-semibold">
                                          {q.category}
                                        </span>
                                        <span className="text-slate-400 text-[10px]">• {q.difficulty}</span>
                                      </div>
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                          isAnswered
                                            ? "bg-emerald-100 text-emerald-800"
                                            : isSkipped
                                            ? "bg-amber-100 text-amber-800"
                                            : "bg-slate-100 text-slate-500"
                                        }`}
                                      >
                                        {isAnswered ? "Answered ✓" : isSkipped ? "Skipped" : "Unattempted"}
                                      </span>
                                    </div>

                                    <p className="text-slate-800 font-medium leading-relaxed">{q.text}</p>

                                    {isAnswered && (
                                      <div className="p-2.5 bg-slate-50 rounded-md border border-slate-100 text-[11px] text-slate-700">
                                        <span className="font-bold block text-slate-900 mb-0.5">Your Saved Answer:</span>
                                        {ans.answer}
                                      </div>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* All Saved Roadmaps Directory */}
            {plans.length > 1 && (
              <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-emerald-600" /> All Saved Preparation Roadmaps ({plans.length})
                    </h3>
                    <p className="text-xs text-slate-500">Access, switch, or inspect comprehensive schedules across your target companies</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {plans.map((p) => {
                    const pPct = p.totalActivitiesCount > 0 ? Math.round((p.completedCount / p.totalActivitiesCount) * 100) : 0;
                    const isSelected = p.id === activePlan?.id;
                    return (
                      <div
                        key={p.id}
                        className={`p-5 rounded-2xl border transition-all space-y-3 ${
                          isSelected
                            ? "border-emerald-500 bg-emerald-50/20 ring-2 ring-emerald-500/20"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                            {p.targetCompany} • {p.jobRole}
                          </span>
                          {isSelected && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                              Active
                            </span>
                          )}
                        </div>

                        <div>
                          <h4 className="text-xs font-bold text-slate-900 line-clamp-1">{p.title}</h4>
                          <p className="text-[11px] text-slate-500 mt-0.5">{p.totalDays} Days Sprint • Day {p.currentDay} Current</p>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] text-slate-600">
                            <span>Roadmap Progress</span>
                            <span className="font-bold text-slate-800">{pPct}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pPct}%` }} />
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                          <Link
                            href={`/preparation-plans/${p.id}`}
                            className="flex-1 text-center py-1.5 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                          >
                            View Details
                          </Link>
                          {!isSelected && (
                            <button
                              onClick={() => {
                                setSelectedPlanId(p.id);
                                setSelectedDay(p.currentDay || 1);
                              }}
                              className="py-1.5 px-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium transition-colors"
                            >
                              Select
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
            <CalendarCheck2 className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No preparation roadmap created yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Create a personalized 7 to 30 day preparation roadmap tailored specifically to your target company, role, and skills.
            </p>
            <div className="pt-2">
              <Link
                href="/preparation-plans/create"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Create Your First Plan
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Create Plan Modal (Unified Standard Form) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200/90 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CalendarCheck2 className="w-4 h-4 text-emerald-600" /> Create Preparation Plan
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
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                  >
                    <option value="Google">Google</option>
                    <option value="Microsoft">Microsoft</option>
                    <option value="Amazon">Amazon</option>
                    <option value="Atlassian">Atlassian</option>
                    <option value="Uber">Uber</option>
                    <option value="Adobe">Adobe</option>
                    <option value="Meta">Meta</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Job Role</label>
                  <input
                    type="text"
                    value={jobRole}
                    onChange={(e) => setJobRole(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Duration</label>
                  <select
                    value={totalDays}
                    onChange={(e) => setTotalDays(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                  >
                    <option value={7}>7 Days (Express)</option>
                    <option value={15}>15 Days (Sprint)</option>
                    <option value={30}>30 Days (Standard)</option>
                    <option value={45}>45 Days (Comprehensive)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Daily Study</label>
                  <select
                    value={dailyHours}
                    onChange={(e) => setDailyHours(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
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
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as any)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Intensive">Intensive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Target Competencies & Focus Skills
                </label>
                <input
                  type="text"
                  value={targetSkills}
                  onChange={(e) => setTargetSkills(e.target.value)}
                  placeholder="e.g. Dynamic Programming, Trees, System Design, STAR"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <Link
                  href="/preparation-plans/create"
                  onClick={() => setShowCreateModal(false)}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Open Full Studio
                </Link>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs shadow-emerald-600/30 transition-all active:scale-98"
                  >
                    Generate Plan
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Plan Modal (Unified Standard Form) */}
      {showEditModal && activePlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200/90 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-emerald-600" /> Edit Plan Details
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
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Daily Study Hours</label>
                  <select
                    value={editDailyHours}
                    onChange={(e) => setEditDailyHours(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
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
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Intensive">Intensive</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs shadow-emerald-600/30 transition-all active:scale-98"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Plan Confirmation Modal (Unified Standard Form) */}
      {showDeleteModal && activePlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200/90 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0 border border-red-200">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Preparation Plan?</h3>
                <p className="text-slate-500">This action will permanently remove "{activePlan.title}".</p>
              </div>
            </div>

            <p className="text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-100 leading-relaxed">
              Are you sure you want to delete this plan? All logged activity completion progress and assigned question records for this roadmap will be removed.
            </p>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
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
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow-xs transition-colors"
              >
                Yes, Delete Plan
              </button>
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
