"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck2,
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
  PlayCircle,
  AlertTriangle,
  ArrowLeft,
  Eye,
  EyeOff,
  Layers,
  HelpCircle,
  Award,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { preparationPlanService } from "@/lib/services/preparationPlanService";
import { interviewService } from "@/lib/services/interviewService";
import { PreparationPlan, PlanActivity, PlanDayProgress, DayStatus } from "@/types";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function PlanDetailPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const planId = resolvedParams.id;
  const router = useRouter();

  const [plan, setPlan] = useState<PreparationPlan | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [daysProgress, setDaysProgress] = useState<PlanDayProgress[]>([]);
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});

  // Modals
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Edit plan state
  const [editTitle, setEditTitle] = useState("");
  const [editDailyHours, setEditDailyHours] = useState<number>(2.5);
  const [editDifficulty, setEditDifficulty] = useState<"Beginner" | "Intermediate" | "Intensive">("Intensive");

  const reloadPlanData = () => {
    const found = preparationPlanService.getPlanById(planId);
    if (found) {
      setPlan(found);
      setDaysProgress(preparationPlanService.getAllDaysProgress(found));
    } else {
      setPlan(null);
    }
  };

  useEffect(() => {
    const found = preparationPlanService.getPlanById(planId);
    if (found) {
      setPlan(found);
      setSelectedDay(found.currentDay || 1);
      setDaysProgress(preparationPlanService.getAllDaysProgress(found));
      setEditTitle(found.title);
      setEditDailyHours(found.dailyHours);
      setEditDifficulty(found.difficulty);
    }
    setLoading(false);
  }, [planId]);

  if (loading) {
    return (
      <AppShell>
        <div className="max-w-5xl mx-auto p-12 text-center text-xs text-slate-500 space-y-3">
          <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-semibold text-slate-700">Loading preparation plan details...</p>
        </div>
      </AppShell>
    );
  }

  if (!plan) {
    return (
      <AppShell>
        <div className="max-w-4xl mx-auto space-y-6">
          <Link
            href="/preparation-plans"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to All Plans
          </Link>
          <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
            <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
            <h2 className="text-base font-bold text-slate-800">Preparation Plan Not Found</h2>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              The plan you requested could not be located in your account. It may have been deleted or reset.
            </p>
            <div className="pt-2">
              <Link
                href="/preparation-plans"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
              >
                View Available Plans
              </Link>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  const handleToggleTask = (actId: string) => {
    const updated = preparationPlanService.toggleActivity(plan.id, actId);
    if (updated) {
      reloadPlanData();
    }
  };

  const handleSkipTask = (actId: string) => {
    const updated = preparationPlanService.skipActivity(plan.id, actId);
    if (updated) {
      reloadPlanData();
    }
  };

  const handleSaveEditPlan = (e: React.FormEvent) => {
    e.preventDefault();
    preparationPlanService.updatePlan(plan.id, {
      title: editTitle,
      dailyHours: editDailyHours,
      difficulty: editDifficulty,
    });
    reloadPlanData();
    setShowEditModal(false);
  };

  const handleConfirmDelete = () => {
    preparationPlanService.deletePlan(plan.id);
    router.push("/preparation-plans");
  };

  const toggleQuestionExpansion = (actId: string) => {
    setExpandedQuestions((prev) => ({ ...prev, [actId]: !prev[actId] }));
  };

  // Derived metrics
  const completedActivities = plan.activities.filter((a) => a.completed);
  const skippedActivities = plan.activities.filter((a) => a.skipped);
  const pendingActivities = plan.activities.filter((a) => !a.completed && !a.skipped);
  const completionPercentage = Math.round(
    (completedActivities.length / Math.max(1, plan.totalActivitiesCount)) * 100
  );

  const currentDayProgress = preparationPlanService.getDayProgress(plan, selectedDay);
  const currentDayActivities = plan.activities.filter((a) => a.dayNumber === selectedDay);

  // Formatted dates
  const startDateFormatted = new Date(plan.startDate).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const targetEndDate = new Date(new Date(plan.startDate).getTime() + plan.totalDays * 86400000);
  const targetEndDateFormatted = targetEndDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <AppShell>
      <div className="space-y-6">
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
          <span className="font-semibold text-slate-800 truncate max-w-xs">{plan.title}</span>
        </div>

        {/* Plan Header Card */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200/60">
                  {plan.targetCompany} • {plan.difficulty}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md capitalize ${
                    plan.status === "completed"
                      ? "bg-emerald-100 text-emerald-800"
                      : plan.status === "active"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {plan.status}
                </span>
                <span className="text-xs text-slate-400">
                  Sprint Duration: {plan.totalDays} Days ({startDateFormatted} – {targetEndDateFormatted})
                </span>
              </div>

              <h1 className="text-xl md:text-2xl font-bold text-slate-900">{plan.title}</h1>

              <p className="text-xs text-slate-500">
                Target Role: <strong className="text-slate-800 font-semibold">{plan.jobRole}</strong> • Study Pace:{" "}
                <strong className="text-slate-800 font-semibold">{plan.dailyHours} hrs/day</strong>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowEditModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5 text-slate-500" /> Edit Plan
              </button>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-red-50 text-slate-500 hover:text-red-700 text-xs font-semibold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>

          {/* 4 Metrics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
              <span className="text-slate-500 font-medium">Roadmap Progress</span>
              <p className="text-lg font-bold text-emerald-800">{completionPercentage}%</p>
              <span className="text-[11px] text-slate-400">
                {completedActivities.length} of {plan.totalActivitiesCount} tasks done
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
              <span className="text-slate-500 font-medium">Current Milestone</span>
              <p className="text-lg font-bold text-slate-900">
                Day {plan.currentDay} of {plan.totalDays}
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

        {/* Daily Schedule Stepper with Dynamic Statuses */}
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

          {/* Day Selector Pills with Computed Status Badges */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {daysProgress.map((dp) => {
              const dayNum = dp.dayNumber;
              const isSelected = dayNum === selectedDay;
              const isCurrent = dayNum === plan.currentDay;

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
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {currentDayProgress.completedActivities} of {currentDayProgress.totalActivities} activities completed •{" "}
                {currentDayProgress.answeredQuestions} of {currentDayProgress.totalQuestions} questions answered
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
                onClick={() => setSelectedDay((prev) => Math.min(plan.totalDays, prev + 1))}
                disabled={selectedDay === plan.totalDays}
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
                          href={`/preparation-plans/${plan.id}/activity/${act.id}`}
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
      </div>

      {/* Edit Plan Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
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
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Daily Hours</label>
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

      {/* Delete Plan Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0 border border-red-200">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Preparation Plan?</h3>
                <p className="text-slate-500">This action will remove "{plan.title}".</p>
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
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow-xs"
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
