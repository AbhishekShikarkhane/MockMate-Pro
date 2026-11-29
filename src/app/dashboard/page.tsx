"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  Video,
  PlayCircle,
  CalendarCheck2,
  Briefcase,
  TrendingUp,
  Award,
  CheckCircle2,
  Clock,
  ArrowRight,
  Flame,
  ChevronRight,
  Target,
  FileQuestion,
  Building2,
  CircleCheck,
  Circle,
  Plus,
  Compass,
  AlertCircle,
  Lightbulb,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { authService } from "@/lib/services/authService";
import { preparationPlanService } from "@/lib/services/preparationPlanService";
import { interviewService } from "@/lib/services/interviewService";
import { analyticsService } from "@/lib/services/analyticsService";
import { useAI } from "@/context/AIContext";
import { User, PreparationPlan, InterviewSession, AnalyticsSummary } from "@/types";

export default function DashboardPage() {
  const { isGeminiAvailable, isLoading: isAiLoading } = useAI();
  const [mounted, setMounted] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activePlan, setActivePlan] = useState<PreparationPlan | undefined>(undefined);
  const [recentSessions, setRecentSessions] = useState<InterviewSession[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);

  useEffect(() => {
    setMounted(true);
    const user = authService.getCurrentUser();
    setCurrentUser(user);
    setActivePlan(preparationPlanService.getActivePlan());
    setRecentSessions(interviewService.getSessions().slice(0, 3));
    setAnalytics(analyticsService.getAnalyticsSummary());
  }, []);

  const handleToggleTask = (activityId: string) => {
    if (!activePlan) return;
    const updated = preparationPlanService.toggleActivity(activePlan.id, activityId);
    if (updated) {
      setActivePlan(updated);
      setAnalytics(analyticsService.getAnalyticsSummary());
    }
  };

  const todayActivities = activePlan?.activities.filter((a) => a.dayNumber === activePlan.currentDay) || [];
  const completedToday = todayActivities.filter((a) => a.completed).length;

  const planCompletionPct = activePlan && activePlan.totalActivitiesCount > 0
    ? Math.round((activePlan.completedCount / activePlan.totalActivitiesCount) * 100)
    : 0;

  const remainingPlanDays = activePlan ? Math.max(0, activePlan.totalDays - activePlan.currentDay + 1) : 0;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Welcome Section Banner */}
        <div className="relative overflow-hidden p-6 md:p-8 bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 rounded-3xl text-white shadow-md">
          {/* Subtle ambient lighting */}
          <div className="absolute right-0 top-0 -translate-y-12 translate-x-12 w-64 h-64 rounded-full bg-emerald-500/20 blur-2xl pointer-events-none" />
          <div className="absolute right-40 bottom-0 translate-y-10 w-48 h-48 rounded-full bg-teal-400/20 blur-xl pointer-events-none" />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-900/60 border border-emerald-400/30 text-emerald-200 text-xs font-semibold backdrop-blur-xs">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {analytics && analytics.practiceStreakDays > 0
                      ? `${analytics.practiceStreakDays} Day Preparation Streak Active`
                      : "Consistent Practice Momentum"}
                  </span>
                </div>
                {mounted && (
                  <div
                    data-testid="dashboard-ai-status"
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border backdrop-blur-xs ${
                      isGeminiAvailable
                        ? "bg-white/15 border-emerald-300/40 text-white"
                        : "bg-slate-900/40 border-white/20 text-emerald-100/90"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                    <span>
                      {isAiLoading
                        ? "Detecting AI Engine..."
                        : isGeminiAvailable
                        ? "Live Gemini AI Active"
                        : "Local Curated Mode"}
                    </span>
                  </div>
                )}
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                Welcome back, {mounted && currentUser?.name ? currentUser.name.split(" ")[0] : "Candidate"}!
              </h1>
              <p className="text-xs md:text-sm text-emerald-100/90 leading-relaxed">
                {activePlan ? (
                  <>
                    You are actively preparing for <strong className="text-white font-semibold">{activePlan.targetCompany}</strong> ({activePlan.jobRole}). Complete today's Day {activePlan.currentDay} scheduled activities to stay on track.
                  </>
                ) : (
                  "Create a structured preparation plan or launch an AI video mock interview to start building your verified benchmark."
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/video-interview"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 font-bold text-xs md:text-sm shadow-md transition-all active:scale-98"
              >
                <Video className="w-4 h-4 text-emerald-700" /> Start AI Mock Video
              </Link>
              <Link
                href={activePlan ? `/preparation-plans/${activePlan.id}` : "/preparation-plans"}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-900/60 hover:bg-emerald-900/80 text-white border border-emerald-400/40 font-semibold text-xs md:text-sm backdrop-blur-xs transition-all"
              >
                {activePlan ? `Continue Day ${activePlan.currentDay} Plan` : "Manage Preparation Plans"} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Active Preparation Plan Progress Strip (when active plan exists) */}
        {activePlan && (
          <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs md:text-sm font-bold text-slate-900">
                      Active Plan: {activePlan.title}
                    </h3>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wider">
                      {activePlan.difficulty}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Target: {activePlan.targetCompany} • {activePlan.jobRole} • Day {activePlan.currentDay} of {activePlan.totalDays} ({remainingPlanDays} days left)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs font-semibold">
                <div className="text-right">
                  <span className="text-base font-extrabold text-emerald-700">{planCompletionPct}%</span>
                  <p className="text-[10px] text-slate-400">Completed ({activePlan.completedCount}/{activePlan.totalActivitiesCount} tasks)</p>
                </div>
                <Link
                  href={`/preparation-plans/${activePlan.id}`}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors shadow-2xs"
                >
                  View Plan Roadmap
                </Link>
              </div>
            </div>

            {/* Linear Progress Bar */}
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${planCompletionPct}%` }}
              />
            </div>
          </div>
        )}

        {/* 4 Statistics Cards: Strictly derived from stored application records */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Interviews Completed</span>
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900">{analytics?.completedInterviews ?? 0}</p>
            <p className="text-[11px] text-emerald-700 font-medium">Derived from stored sessions</p>
          </div>

          <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Questions Practiced</span>
              <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                <FileQuestion className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900">{analytics?.totalQuestionsPracticed ?? 0}</p>
            <p className="text-[11px] text-teal-700 font-medium">Candidate submitted answers</p>
          </div>

          <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Average Evaluation</span>
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900">
              {analytics && analytics.completedInterviews > 0 ? `${analytics.overallAverageScore}%` : "N/A"}
            </p>
            <p className="text-[11px] text-emerald-700 font-medium">Across evaluated rounds</p>
          </div>

          <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Practice Streak</span>
              <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                <Flame className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900">{analytics?.practiceStreakDays ?? 0} Days</p>
            <p className="text-[11px] text-amber-700 font-medium">Consecutive practice activity</p>
          </div>
        </div>

        {/* Middle Section: Daily Preparation Schedule & Weekly Score Trajectory */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Daily Preparation Tasks Checklist */}
          <div className="p-5 md:p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <CalendarCheck2 className="w-4 h-4 text-emerald-600" />
                  Day {activePlan?.currentDay || 1} Schedule
                </h3>
                <p className="text-[11px] text-slate-400">
                  {completedToday} of {todayActivities.length} tasks completed today
                </p>
              </div>

              <Link
                href={activePlan ? `/preparation-plans/${activePlan.id}` : "/preparation-plans"}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                View Plan →
              </Link>
            </div>

            {/* Task list with real toggle */}
            <div className="space-y-2.5">
              {!activePlan ? (
                <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs space-y-2">
                  <p>No active preparation roadmap yet.</p>
                  <Link
                    href="/preparation-plans/create"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold text-xs hover:bg-emerald-100 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Create Your First Plan
                  </Link>
                </div>
              ) : todayActivities.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No tasks scheduled for today.</p>
              ) : (
                todayActivities.map((task) => (
                  <div
                    key={task.id}
                    className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${
                      task.completed
                        ? "bg-emerald-50/40 border-emerald-200 text-slate-500"
                        : "bg-slate-50/70 border-slate-200 hover:bg-slate-50 text-slate-800"
                    }`}
                  >
                    <button
                      onClick={() => handleToggleTask(task.id)}
                      className="mt-0.5 text-emerald-600 shrink-0 cursor-pointer"
                      aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
                      title={task.completed ? "Mark as pending" : "Mark as completed"}
                    >
                      {task.completed ? (
                        <CircleCheck className="w-4 h-4 text-emerald-600 fill-emerald-100" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-300" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0" onClick={() => handleToggleTask(task.id)}>
                      <p
                        className={`text-xs font-medium leading-snug cursor-pointer ${
                          task.completed ? "line-through text-slate-400" : "text-slate-800"
                        }`}
                      >
                        {task.title}
                      </p>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-1">
                        <Clock className="w-3 h-3" /> {task.estimatedDuration} mins • {task.category}
                      </span>
                    </div>
                    {activePlan && (
                      <Link
                        href={`/preparation-plans/${activePlan.id}/activity/${task.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold transition-colors"
                      >
                        <PlayCircle className="w-3 h-3" />
                        {task.completed ? "Review" : "Start"}
                      </Link>
                    )}
                  </div>
                ))
              )}
            </div>

            <Link
              href={activePlan ? `/preparation-plans/${activePlan.id}` : "/preparation-plans"}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold transition-colors"
            >
              Manage Full {activePlan?.totalDays || 15}-Day Roadmap
            </Link>
          </div>

          {/* Performance: Weekly Score Trend Graph */}
          <div className="lg:col-span-2 p-5 md:p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  Weekly Performance Trajectory
                </h3>
                <p className="text-[11px] text-slate-400">
                  Scores calculated from candidate practice evaluations
                </p>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 text-slate-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Average Score (%)
                </span>
              </div>
            </div>

            {/* Recharts Area Chart or Empty State */}
            {!analytics || analytics.completedInterviews === 0 ? (
              <div className="h-56 w-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-200 rounded-xl space-y-2 text-xs text-slate-400">
                <TrendingUp className="w-8 h-8 text-slate-300" />
                <p className="font-semibold text-slate-600">No interview sessions recorded yet</p>
                <p className="max-w-xs text-slate-400 text-[11px]">
                  Complete your first technical mock interview or practice question to see your weekly performance trajectory.
                </p>
                <Link
                  href="/practice"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700 transition-colors shadow-2xs"
                >
                  Start First Practice Session →
                </Link>
              </div>
            ) : (
              <div className="h-56 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={analytics?.weeklyTrend || []}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#059669" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="day"
                      stroke="#94A3B8"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      ticks={[0, 25, 50, 75, 100]}
                      stroke="#94A3B8"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0F172A",
                        borderRadius: "0.75rem",
                        color: "#FFFFFF",
                        fontSize: "12px",
                        border: "none",
                      }}
                      formatter={(val: any) => [`${val}% Score`, "Score"]}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#059669"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#scoreGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Diagnostic Insights & Recommended Next Step Section */}
        {analytics && (
          <div className="p-5 md:p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-emerald-600" />
                AI Diagnostic Insights & Targeted Action
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">
                {analytics.completedInterviews > 0 ? "Derived from candidate performance evaluations" : "Baseline guidance"}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 bg-emerald-50/50 border border-emerald-200/80 rounded-xl space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Key Strength</span>
                <p className="text-slate-700 font-medium">
                  {analytics.strengths[0] || "Active participation in interview rounds."}
                </p>
              </div>

              <div className="p-3.5 bg-amber-50/50 border border-amber-200/80 rounded-xl space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Priority Focus</span>
                <p className="text-slate-700 font-medium">
                  {analytics.weaknesses[0] || "No recorded weaknesses yet."}
                </p>
              </div>

              <div className="p-3.5 bg-teal-50/50 border border-teal-200/80 rounded-xl space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800">Recommended Next Step</span>
                <p className="text-slate-700 font-medium">
                  {analytics.recommendations[0] || "Start a 3-question practice round to benchmark pacing."}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Section: Quick Actions & Recent Sessions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quick Action Tiles */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-800">Quick Actions</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              <Link
                href="/video-interview"
                className="flex items-center gap-3 p-3.5 bg-white hover:bg-emerald-50/40 rounded-xl border border-slate-200/90 shadow-2xs group transition-all"
              >
                <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Video className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-800 group-hover:text-emerald-800">
                    AI Video Interview
                  </h4>
                  <p className="text-[11px] text-slate-400">Live camera, AI orb & scoring</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700" />
              </Link>

              <Link
                href="/question-generator"
                className="flex items-center gap-3 p-3.5 bg-white hover:bg-emerald-50/40 rounded-xl border border-slate-200/90 shadow-2xs group transition-all"
              >
                <div className="w-9 h-9 rounded-lg bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-800 group-hover:text-teal-800">
                    Generate Questions
                  </h4>
                  <p className="text-[11px] text-slate-400">Target role, tech stack & company</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700" />
              </Link>

              <Link
                href="/preparation-plans/create"
                className="flex items-center gap-3 p-3.5 bg-white hover:bg-emerald-50/40 rounded-xl border border-slate-200/90 shadow-2xs group transition-all"
              >
                <div className="w-9 h-9 rounded-lg bg-slate-800 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <CalendarCheck2 className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-800 group-hover:text-slate-900">
                    Create Preparation Plan
                  </h4>
                  <p className="text-[11px] text-slate-400">7 to 45 day structured roadmap</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />
              </Link>

              <Link
                href="/job-roles"
                className="flex items-center gap-3 p-3.5 bg-white hover:bg-emerald-50/40 rounded-xl border border-slate-200/90 shadow-2xs group transition-all"
              >
                <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-800 group-hover:text-emerald-900">
                    Explore Job Roles
                  </h4>
                  <p className="text-[11px] text-slate-400">Skill prerequisites & salary bands</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700" />
              </Link>
            </div>
          </div>

          {/* Recent Mock Interviews List */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">Recent Interview Sessions</h3>
              <Link href="/history" className="text-xs font-semibold text-emerald-700 hover:text-emerald-800">
                View all history →
              </Link>
            </div>

            <div className="space-y-2.5">
              {recentSessions.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs bg-white rounded-2xl border border-slate-200 space-y-2">
                  <p className="font-semibold text-slate-600">No interview sessions recorded yet.</p>
                  <p className="text-[11px]">Start your first practice session or launch the AI Video Mock above!</p>
                  <Link
                    href="/video-interview"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700 transition-colors shadow-2xs"
                  >
                    <Video className="w-3.5 h-3.5" /> Start First Video Mock
                  </Link>
                </div>
              ) : (
                recentSessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 font-bold flex items-center justify-center shrink-0 text-sm">
                        {s.company ? s.company.charAt(0) : "M"}
                      </div>
                      <div>
                        <h4 className="text-xs md:text-sm font-bold text-slate-900">{s.title}</h4>
                        <p className="text-[11px] text-slate-400">
                          {s.company} • {s.interactionMode.toUpperCase()} • {Math.round((s.durationSeconds || 180) / 60)} mins
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-xs font-extrabold text-emerald-700">
                          {s.overallScore ? `${s.overallScore}%` : "In Progress"}
                        </span>
                        <p className="text-[10px] text-slate-400">
                          {s.status === "completed" ? "AI Score" : "Status"}
                        </p>
                      </div>
                      <Link
                        href={s.status === "completed" ? `/evaluation/${s.id}` : `/video-interview?sessionId=${s.id}`}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 text-xs font-semibold transition-colors"
                      >
                        {s.status === "completed" ? "Evaluation" : "Resume"}
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
