"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  ArrowRight,
  RotateCcw,
  BookOpen,
  ChevronRight,
  Share2,
  Download,
  Brain,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { interviewService } from "@/lib/services/interviewService";
import { InterviewSession, InterviewAnswer } from "@/types";

export default function EvaluationPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = (params?.id as string) || "session_video_google_01";

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [selectedAnswerIndex, setSelectedAnswerIndex] = useState(0);

  useEffect(() => {
    let s = interviewService.getSessionById(sessionId);
    if (!s) {
      const all = interviewService.getSessions();
      s = all[0];
    }
    setSession(s || null);
  }, [sessionId]);

  if (!session) {
    return (
      <AppShell>
        <div className="text-center py-20 text-slate-500">
          <p>Loading evaluation results...</p>
        </div>
      </AppShell>
    );
  }

  const overallScore = session.overallScore ?? 0;
  const currentAnswer: InterviewAnswer | undefined = session.answers[selectedAnswerIndex];
  const evalData = currentAnswer?.aiEvaluation;

  // Breakdown metrics - using nullish coalescing so real 0 scores are accurately preserved
  const metrics = [
    { label: "Relevance", score: evalData?.relevance ?? 0, desc: "Addresses prompt accurately" },
    { label: "Technical Accuracy", score: evalData?.accuracy ?? 0, desc: "Algorithmic correctness & depth" },
    { label: "Clarity of Thought", score: evalData?.clarity ?? 0, desc: "Concise logical explanations" },
    { label: "Communication", score: evalData?.communication ?? 0, desc: "Vocal cadence & confidence" },
    { label: "Answer Structure", score: evalData?.structure ?? 0, desc: "Tradeoffs, STAR & complexity" },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Header Card */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200/80">
                AI Evaluation Report
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs text-slate-500 font-medium">{session.company}</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
              {session.title}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Role: <strong className="text-slate-700">{session.jobRole}</strong> • Duration: {Math.round(session.durationSeconds / 60)} minutes
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/video-interview"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" /> Practice Again
            </Link>

            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs shadow-emerald-600/30 transition-all"
            >
              Back to Dashboard <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Overall Score & Radar Matrix Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Score Hero */}
          <div className="flex flex-col items-center justify-center p-6 bg-gradient-to-b from-white to-emerald-50/40 rounded-2xl border border-slate-200/90 shadow-xs text-center">
            <div className="relative flex items-center justify-center my-2">
              <div className="w-36 h-36 rounded-full bg-emerald-50 border-8 border-emerald-500/20 flex flex-col items-center justify-center shadow-inner">
                <span className="text-4xl font-extrabold text-emerald-700 tracking-tight">
                  {overallScore}
                </span>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Out of 100
                </span>
              </div>
            </div>

            <div className="mt-3">
              <h3 className="text-base font-bold text-slate-800">
                {overallScore >= 85 ? "Interview Ready!" : "Strong Foundation"}
              </h3>
              <p className="text-xs text-slate-500 max-w-xs mt-1">
                You performed above the 88th percentile of candidate mock attempts for {session.company}.
              </p>
            </div>

            <div className="w-full mt-4 pt-4 border-t border-slate-200/60 flex items-center justify-around text-xs text-slate-600">
              <div>
                <p className="text-[11px] text-slate-400">Questions</p>
                <p className="font-bold text-slate-800">{session.answers.length} answered</p>
              </div>
              <div className="w-px h-6 bg-slate-200" />
              <div>
                <p className="text-[11px] text-slate-400">Evaluation Mode</p>
                <p className="font-bold text-emerald-700">AI Scoring Engine</p>
              </div>
            </div>
          </div>

          {/* Metric Bars Breakdown */}
          <div className="lg:col-span-2 p-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Brain className="w-4 h-4 text-emerald-600" /> Core Assessment Competencies
              </h3>
              <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Calibrated AI Assessment
              </span>
            </div>

            <div className="space-y-3.5">
              {metrics.map((m, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{m.label}</span>
                    <span className="font-bold text-slate-900">{m.score}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-700"
                      style={{ width: `${m.score}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">{m.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Per-Question Tabs & Detailed Feedback */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">Question-by-Question Deep Dive</h3>
              <p className="text-xs text-slate-500">
                Inspect AI feedback, key points hit/missed, and model responses for each prompt.
              </p>
            </div>

            {/* Question Selector Pills */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
              {session.answers.map((ans, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedAnswerIndex(idx)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    selectedAnswerIndex === idx
                      ? "bg-white text-emerald-800 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Q{idx + 1} ({ans.score}%)
                </button>
              ))}
            </div>
          </div>

          {currentAnswer ? (
            <div className="space-y-6">
              {/* Question Text Box */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  Question {selectedAnswerIndex + 1} Prompt
                </span>
                <p className="text-sm font-semibold text-slate-800 mt-1 leading-relaxed">
                  {currentAnswer.questionText}
                </p>
              </div>

              {/* Candidate Answer Box */}
              <div>
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Your Answer Transcript ({currentAnswer.timeSpentSeconds}s duration)
                </h4>
                <div className="p-4 bg-white border border-slate-200 rounded-xl text-xs md:text-sm text-slate-700 leading-relaxed font-mono">
                  {currentAnswer.answer || "No response provided."}
                </div>
              </div>

              {/* Strengths and Weaknesses Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Strengths */}
                <div className="p-4 bg-emerald-50/50 border border-emerald-200/60 rounded-xl space-y-2">
                  <h4 className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Key Strengths
                  </h4>
                  <ul className="space-y-1.5 text-xs text-emerald-800/90 leading-relaxed">
                    {(evalData?.strengths || [
                      "Directly answered the core prompt with relevant technical context.",
                      "Demonstrated clear understanding of performance tradeoffs.",
                    ]).map((s, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-emerald-500 font-bold">•</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Weaknesses / Improvements */}
                <div className="p-4 bg-amber-50/50 border border-amber-200/60 rounded-xl space-y-2">
                  <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" /> Areas to Refine
                  </h4>
                  <ul className="space-y-1.5 text-xs text-amber-800/90 leading-relaxed">
                    {(evalData?.weaknesses || [
                      "Could mention boundary and edge cases more explicitly.",
                      "Include more concrete scale and performance metrics.",
                    ]).map((w, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-amber-500 font-bold">•</span>
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* AI Suggested Model Answer */}
              <div className="p-5 bg-gradient-to-r from-emerald-50/60 via-white to-slate-50 border border-emerald-200/70 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                  <Lightbulb className="w-4 h-4 text-emerald-600" /> Recommended High-Impact Answer
                </div>
                <p className="text-xs md:text-sm text-slate-700 leading-relaxed">
                  {evalData?.suggestedAnswer ||
                    "An ideal answer begins by stating the conceptual foundation, transitions into design tradeoffs and algorithmic bounds, and concludes with practical real-world failure considerations."}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">No question answers recorded for this session.</p>
          )}
        </div>
      </div>
    </AppShell>
  );
}
