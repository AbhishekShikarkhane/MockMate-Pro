"use client";

import React from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Sparkles,
  ArrowRight,
  FileText,
} from "lucide-react";
import { ProfileCompletenessReport, ProfileValidationReport, ProfileValidationIssue } from "@/types";

interface Props {
  completeness: ProfileCompletenessReport;
  validation: ProfileValidationReport;
  onJumpToSection: (sectionKey: ProfileValidationIssue["section"]) => void;
}

export function ProfileIntelligencePanel({ completeness, validation, onJumpToSection }: Props) {
  return (
    <div className="space-y-4">
      {/* Completeness Overview Card */}
      <div
        data-testid="profile-completeness-card"
        className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                Profile Completeness
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 capitalize">
                {completeness.careerStage} track
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-900">
              {completeness.overallPercentage}% Resume-Ready Score
            </h2>
            <p className="text-xs text-slate-500">
              Calculated meaningfully across core career categories — optional fields cannot mask missing essentials.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div
                data-testid="profile-completeness-pct"
                className="text-2xl font-extrabold text-emerald-700"
              >
                {completeness.overallPercentage}%
              </div>
              <div className="text-[11px] text-slate-400">Weighted readiness</div>
            </div>
            <Link
              href="/resume?tab=generate"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              Build Resume
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, completeness.overallPercentage))}%` }}
          />
        </div>

        {/* 7 Category Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {completeness.categories.map((cat) => (
            <button
              key={cat.category}
              type="button"
              onClick={() => onJumpToSection(cat.sectionKey)}
              className="text-left p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-white hover:border-emerald-300 transition-all space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800 truncate">{cat.category}</span>
                <span
                  className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                    cat.status === "complete"
                      ? "bg-emerald-100 text-emerald-800"
                      : cat.status === "partial"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {cat.percentage}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full ${
                    cat.status === "complete"
                      ? "bg-emerald-600"
                      : cat.status === "partial"
                      ? "bg-amber-500"
                      : "bg-slate-400"
                  }`}
                  style={{ width: `${cat.percentage}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-2">{cat.reason}</p>
            </button>
          ))}
        </div>

        {/* Next Actions */}
        {completeness.recommendedNextActions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Quick Actions:
            </span>
            {completeness.recommendedNextActions.map((act, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onJumpToSection(act.sectionKey)}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors"
              >
                {act.label} →
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Validation Diagnostics Panel (Errors / Warnings / Suggestions) */}
      {(validation.errors.length > 0 || validation.warnings.length > 0 || validation.suggestions.length > 0) && (
        <div
          data-testid="profile-validation-panel"
          className="p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-3 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Profile Validation & Readiness Checks</h3>
            <div className="flex items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                  validation.errors.length > 0 ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {validation.errors.length} Errors
              </span>
              <span className="px-2 py-0.5 rounded-md font-bold text-[11px] bg-amber-100 text-amber-800">
                {validation.warnings.length} Warnings
              </span>
              <span className="px-2 py-0.5 rounded-md font-bold text-[11px] bg-slate-100 text-slate-700">
                {validation.suggestions.length} Suggestions
              </span>
            </div>
          </div>

          {validation.errors.length > 0 && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 space-y-1.5">
              <div className="font-bold text-red-900 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-red-600" /> Errors (Must fix before saving or generating resume)
              </div>
              <ul className="space-y-1 text-red-800 pl-5 list-disc">
                {validation.errors.map((err) => (
                  <li key={err.id}>
                    <button
                      type="button"
                      onClick={() => onJumpToSection(err.section)}
                      className="text-left hover:underline font-medium"
                    >
                      {err.message}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {validation.warnings.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
              <div className="font-bold text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" /> Warnings (Recommended to improve; does not block resume generation)
              </div>
              <ul className="space-y-1 text-amber-900 pl-5 list-disc">
                {validation.warnings.slice(0, 5).map((warn) => (
                  <li key={warn.id}>
                    <button
                      type="button"
                      onClick={() => onJumpToSection(warn.section)}
                      className="text-left hover:underline"
                    >
                      {warn.message}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {validation.suggestions.length > 0 && validation.errors.length === 0 && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-semibold text-slate-700 flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-emerald-600" /> Optional Profile Suggestions
              </div>
              <ul className="space-y-1 text-slate-600 pl-5 list-disc">
                {validation.suggestions.map((sug) => (
                  <li key={sug.id}>{sug.message}</li>
                ))}
              </ul>
            </div>
          )}

          {validation.errors.length === 0 && validation.warnings.length === 0 && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              No validation errors or warnings. Profile is ready for tailored resume generation.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
