"use client";

import React, { useState } from "react";
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  Edit3,
  AlertTriangle,
  ShieldCheck,
  Target,
  BarChart3,
  RefreshCw,
} from "lucide-react";
import { Resume } from "@/types";

interface ResumeAnalysisPanelProps {
  resume: Resume;
  onReanalyze: (opts: { targetRole: string; targetCompany?: string; jobDescription?: string }) => void;
  onAcceptRec: (recId: string, applyToDoc: boolean) => void;
  onRejectRec: (recId: string) => void;
  onManualEditRec: (recId: string, customText: string) => void;
  onFetchAiSuggestions: () => Promise<void>;
  isFetchingAi?: boolean;
  aiStatusMessage?: string | null;
}

export function ResumeAnalysisPanel({
  resume,
  onReanalyze,
  onAcceptRec,
  onRejectRec,
  onManualEditRec,
  onFetchAiSuggestions,
  isFetchingAi = false,
  aiStatusMessage,
}: ResumeAnalysisPanelProps) {
  const [targetRole, setTargetRole] = useState(resume.targetRole || "Software Development Engineer (SDE-1)");
  const [targetCompany, setTargetCompany] = useState(resume.targetCompany || "");
  const [jobDescription, setJobDescription] = useState("");
  const [editingRecId, setEditingRecId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");

  const report = resume.analysisReport;
  if (!report) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-600">
        No analysis report available yet. Click Re-analyze to evaluate this resume.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Three Separated Core Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div data-testid="score-card-quality" className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Resume Quality Score</span>
            <BarChart3 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold text-slate-900">{report.resumeQualityScore}</span>
            <span className="text-xs text-slate-400">/ 100</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Weighted across content, skills, projects, experience & impact</p>
        </div>

        <div data-testid="score-card-ats" className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>ATS Compatibility Score</span>
            <ShieldCheck className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold text-slate-900">{report.atsCompatibilityScore}</span>
            <span className="text-xs text-slate-400">/ 100</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Parseability, standard headings, contact fields & format safety</p>
        </div>

        <div data-testid="score-card-relevance" className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Job Relevance Score</span>
            <Target className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold text-slate-900">
              {typeof report.jobRelevanceScore === "number" ? report.jobRelevanceScore : "—"}
            </span>
            {typeof report.jobRelevanceScore === "number" && <span className="text-xs text-slate-400">/ 100</span>}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Role & JD alignment for {report.jobOptimization?.targetRole || targetRole}
          </p>
        </div>
      </div>

      {/* Role & Job Description Matcher Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-slate-900">Target Role & Job Description Matcher</h4>
          <button
            type="button"
            onClick={() => onReanalyze({ targetRole, targetCompany, jobDescription })}
            data-testid="reanalyze-jd-btn"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Evaluate Alignment
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="Target Job Role (e.g., Backend Engineer)"
            className="px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="text"
            value={targetCompany}
            onChange={(e) => setTargetCompany(e.target.value)}
            placeholder="Target Company (optional)"
            className="px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <textarea
          rows={2}
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          data-testid="analysis-jd-textarea"
          placeholder="Paste target job description here to compare evidenced resume skills vs unused profile skills vs skill gaps..."
          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />

        {report.jobOptimization && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
              <div className="font-semibold text-emerald-900 mb-1">
                Evidenced in Resume ({report.jobOptimization.evidencedInResumeSkills.length})
              </div>
              <div className="flex flex-wrap gap-1">
                {report.jobOptimization.evidencedInResumeSkills.length > 0 ? (
                  report.jobOptimization.evidencedInResumeSkills.map((s) => (
                    <span key={s} className="px-2 py-0.5 bg-white text-emerald-800 rounded border border-emerald-200 text-[11px]">
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-emerald-700 text-[11px]">No matching JD keywords found in resume yet.</span>
                )}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
              <div className="font-semibold text-blue-900 mb-1">
                In Profile, Not in Resume ({report.jobOptimization.profileSkillsNotInResume.length})
              </div>
              <div className="flex flex-wrap gap-1">
                {report.jobOptimization.profileSkillsNotInResume.length > 0 ? (
                  report.jobOptimization.profileSkillsNotInResume.map((s) => (
                    <span key={s} className="px-2 py-0.5 bg-white text-blue-800 rounded border border-blue-200 text-[11px]">
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-blue-700 text-[11px]">All relevant profile skills are included.</span>
                )}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
              <div className="font-semibold text-amber-900 mb-1">
                Missing Skill Gaps ({report.jobOptimization.missingFromProfileAndResume.length})
              </div>
              <div className="flex flex-wrap gap-1">
                {report.jobOptimization.missingFromProfileAndResume.length > 0 ? (
                  report.jobOptimization.missingFromProfileAndResume.map((s) => (
                    <span key={s} className="px-2 py-0.5 bg-white text-amber-800 rounded border border-amber-200 text-[11px]">
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-amber-700 text-[11px]">No critical keyword gaps flagged.</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 8-Category Breakdown */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <h4 className="text-sm font-semibold text-slate-900">8-Category Evaluation Breakdown</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {report.categories.map((cat) => (
            <div key={cat.category} className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-900">{cat.category}</span>
                <span className={cat.percentage >= 70 ? "text-emerald-700" : cat.percentage >= 45 ? "text-amber-700" : "text-rose-700"}>
                  {cat.percentage}% ({cat.score}/{cat.maxScore})
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    cat.percentage >= 70 ? "bg-emerald-600" : cat.percentage >= 45 ? "bg-amber-500" : "bg-rose-500"
                  }`}
                  style={{ width: `${cat.percentage}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-600">{cat.explanation}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ATS & Language Warnings */}
      {(report.atsIssues.length > 0 || report.languageIssues.length > 0) && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-2 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            ATS & Writing Diagnostics
          </div>
          {report.atsIssues.map((issue, idx) => (
            <div key={`ats_${idx}`} className="text-amber-800">• ATS: {issue}</div>
          ))}
          {report.languageIssues.map((issue, idx) => (
            <div key={`lang_${idx}`} className="text-amber-800">
              • Language: {issue.issue} <span className="italic text-amber-700">(&ldquo;{issue.excerpt}&rdquo;)</span>
            </div>
          ))}
        </div>
      )}

      {/* Grounded Recommendations + Gemini Enhancement */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">Improvement Recommendations</h4>
            <p className="text-xs text-slate-500">Accept, reject, or manually refine suggestions. Real facts only — placeholders are never fabricated.</p>
          </div>
          <button
            type="button"
            disabled={isFetchingAi}
            onClick={onFetchAiSuggestions}
            data-testid="fetch-ai-suggestions-btn"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isFetchingAi ? "Analyzing with AI..." : "Fetch AI Suggestions"}
          </button>
        </div>

        {aiStatusMessage && (
          <div className="px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700">
            {aiStatusMessage}
          </div>
        )}

        {report.recommendations.length === 0 ? (
          <p className="text-xs text-slate-500">No urgent improvements flagged for this resume.</p>
        ) : (
          <div className="space-y-3">
            {report.recommendations.map((rec) => {
              const isEditing = editingRecId === rec.id;
              return (
                <div
                  key={rec.id}
                  data-testid={`rec-card-${rec.id}`}
                  className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                    rec.status === "accepted"
                      ? "border-emerald-300 bg-emerald-50/40"
                      : rec.status === "rejected"
                      ? "border-slate-200 bg-slate-50 opacity-70"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {rec.category}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 uppercase text-[10px]">
                        {rec.source}
                      </span>
                      {rec.requiresUserMetric && (
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-medium">
                          Requires your verified metric
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold capitalize text-slate-600">
                      Status: {rec.status}
                    </span>
                  </div>

                  <p className="font-medium text-slate-900">{rec.problem}</p>
                  {rec.originalContent && (
                    <div className="p-2 rounded bg-slate-50 border border-slate-200 text-slate-600">
                      <span className="font-semibold text-slate-700">Original: </span>
                      {rec.originalContent}
                    </div>
                  )}
                  <div className="p-2 rounded bg-emerald-50/60 border border-emerald-200 text-emerald-950">
                    <span className="font-semibold">Suggested: </span>
                    {rec.suggestedImprovement}
                  </div>
                  <p className="text-[11px] text-slate-500">{rec.reason}</p>

                  {isEditing ? (
                    <div className="space-y-2 pt-1">
                      <textarea
                        rows={2}
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onManualEditRec(rec.id, editingText);
                            setEditingRecId(null);
                          }}
                          className="px-3 py-1 rounded bg-emerald-600 text-white font-semibold"
                        >
                          Save & Apply Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingRecId(null)}
                          className="px-3 py-1 rounded border border-slate-200 text-slate-600"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onAcceptRec(rec.id, true)}
                        data-testid={`accept-rec-${rec.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Accept & Apply
                      </button>
                      <button
                        type="button"
                        onClick={() => onRejectRec(rec.id)}
                        data-testid={`reject-rec-${rec.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 font-medium"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRecId(rec.id);
                          setEditingText(rec.suggestedImprovement);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 font-medium"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
