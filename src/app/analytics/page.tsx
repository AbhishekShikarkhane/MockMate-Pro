"use client";

import React, { useState, useEffect } from "react";
import {
  BarChart3,
  TrendingUp,
  Award,
  CheckCircle2,
  FileQuestion,
  Clock,
  Target,
  Sparkles,
  AlertTriangle,
  Lightbulb,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { analyticsService } from "@/lib/services/analyticsService";
import { AnalyticsSummary } from "@/types";

function getCandidatePercentile(score: number): string {
  if (score >= 95) return "Top 1% Candidate Percentile";
  if (score >= 90) return "Top 5% Candidate Percentile";
  if (score >= 85) return "Top 10% Candidate Percentile";
  if (score >= 80) return "Top 15% Candidate Percentile";
  if (score >= 75) return "Top 25% Candidate Percentile";
  if (score >= 70) return "Top 35% Candidate Percentile";
  if (score >= 60) return "Top 50% Candidate Percentile";
  if (score > 0) return "Top 75% Candidate Percentile";
  return "Baseline Calibration Pending";
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);

  useEffect(() => {
    setAnalytics(analyticsService.getAnalyticsSummary());
  }, []);

  if (!analytics) return null;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
            <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
            Performance Intelligence
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
            Candidate Analytics & Skill Diagnostic
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time evaluation analytics tracking technical competency, behavioral structure, and interview scoring trajectories.
          </p>
        </div>

        {/* 4 Hero KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
            <span className="text-xs font-semibold text-slate-400">Cumulative Score</span>
            <p className="text-2xl font-extrabold text-slate-900">{analytics.overallAverageScore}%</p>
            <span className="text-[11px] font-semibold text-emerald-700">{getCandidatePercentile(analytics.overallAverageScore)}</span>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
            <span className="text-xs font-semibold text-slate-400">Technical Score</span>
            <p className="text-2xl font-extrabold text-slate-900">{analytics.technicalAverage}%</p>
            <span className="text-[11px] font-semibold text-emerald-700">Algorithms & Architecture</span>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
            <span className="text-xs font-semibold text-slate-400">HR / Behavioral Score</span>
            <p className="text-2xl font-extrabold text-slate-900">{analytics.hrAverage}%</p>
            <span className="text-[11px] font-semibold text-emerald-700">STAR Method & Communication</span>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
            <span className="text-xs font-semibold text-slate-400">Total Practice Time</span>
            <p className="text-2xl font-extrabold text-slate-900">
              {Math.round(analytics.totalPracticeTimeMinutes / 60)}h {analytics.totalPracticeTimeMinutes % 60}m
            </p>
            <span className="text-[11px] font-semibold text-emerald-700">{analytics.totalQuestionsPracticed} Questions Evaluated</span>
          </div>
        </div>

        {/* Charts Row: Monthly Progression & Category Radar */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Monthly Score Growth */}
          <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-600" /> Monthly Readiness Trajectory
                </h3>
                <p className="text-[11px] text-slate-400">Score growth across practice months</p>
              </div>
            </div>

            <div className="h-60 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.monthlyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0F172A", borderRadius: "0.75rem", color: "#FFF", fontSize: "12px", border: "none" }}
                    formatter={(val: any) => [`${val}% Score`, "Readiness"]}
                  />
                  <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                    {analytics.monthlyTrend.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === analytics.monthlyTrend.length - 1 ? "#059669" : "#34D399"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Competency Radar Chart */}
          <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-emerald-600" /> Evaluation Dimension Breakdown
                </h3>
                <p className="text-[11px] text-slate-400">Relevance, accuracy, clarity, and pacing</p>
              </div>
            </div>

            <div className="h-60 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={analytics.categoryPerformance}>
                  <PolarGrid stroke="#E2E8F0" />
                  <PolarAngleAxis dataKey="category" tick={{ fill: "#64748B", fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 100]} stroke="#CBD5E1" fontSize={10} />
                  <Radar name="Candidate" dataKey="score" stroke="#059669" fill="#10B981" fillOpacity={0.4} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Skill-wise Breakdown */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            Skill-by-Skill Proficiency
          </h3>

          <div className="space-y-3">
            {analytics.skillBreakdown.map((sk, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{sk.skill}</span>
                  <span className="font-bold text-emerald-700">{sk.score}% ({sk.count} questions)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                    style={{ width: `${sk.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Diagnostic Insights: Strengths, Weaknesses, Recommendations */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-5 bg-emerald-50/50 rounded-2xl border border-emerald-200/60 space-y-2">
            <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5 uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Key Strengths
            </h4>
            <ul className="space-y-2 text-xs text-emerald-900/90 leading-relaxed">
              {analytics.strengths.map((s, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-5 bg-amber-50/50 rounded-2xl border border-amber-200/60 space-y-2">
            <h4 className="text-xs font-bold text-amber-950 flex items-center gap-1.5 uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4 text-amber-600" /> Focus Areas
            </h4>
            <ul className="space-y-2 text-xs text-amber-900/90 leading-relaxed">
              {analytics.weaknesses.map((w, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
              <Lightbulb className="w-4 h-4 text-emerald-600" /> Actionable Recommendations
            </h4>
            <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
              {analytics.recommendations.map((r, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
