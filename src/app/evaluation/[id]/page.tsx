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
  Printer,
  FileQuestion,
  HelpCircle,
  Clock,
  Sparkles,
  BarChart3,
  Layers,
  ArrowLeft,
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
  const [isLoaded, setIsLoaded] = useState(false);
  const [strictnessMode, setStrictnessMode] = useState<string>("Balanced (Senior Interviewer)");

  useEffect(() => {
    // Only search for the specific session ID
    const s = interviewService.getSessionById(sessionId);
    setSession(s || null);
    setIsLoaded(true);

    if (typeof window !== "undefined") {
      try {
        const strict = localStorage.getItem("mockmate_ai_strictness");
        if (strict) setStrictnessMode(strict);
      } catch {
        // ignore
      }
    }
  }, [sessionId]);

  // Loading state
  if (!isLoaded) {
    return (
      <AppShell>
        <div className="text-center py-24 text-slate-500">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium">Loading evaluation results...</p>
        </div>
      </AppShell>
    );
  }

  // EVAL-015: Clean error card when evaluation session does not exist
  if (!session) {
    return (
      <AppShell>
        <div className="max-w-xl mx-auto my-16 p-8 bg-white rounded-2xl border border-slate-200 shadow-sm text-center">
          <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-amber-200">
            <FileQuestion className="w-8 h-8" />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-100/70 px-2.5 py-0.5 rounded-full">
            Session Not Found
          </span>
          <h1 className="text-2xl font-bold text-slate-900 mt-3 mb-2">
            Evaluation Report Not Found
          </h1>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            We could not locate an evaluation report for session ID <code className="text-xs bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded font-mono">{sessionId}</code>.
            The interview may have been removed, expired, or was never completed.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/history"
              data-testid="return-to-history-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-all"
            >
              <RotateCcw className="w-4 h-4" /> Return to History
            </Link>
            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition-all"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Dashboard
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const isSkippedAnswer = (ans?: InterviewAnswer) =>
    Boolean(ans && (ans.skipped || ans.status === "SKIPPED" || !ans.answer || !ans.answer.trim()));

  const overallScore = session.overallScore ?? 0;
  const questionEntries = (session.questions && session.questions.length > 0)
    ? session.questions.map((q, idx) => ({
        question: q,
        index: idx,
        answer: session.answers.find((a) => a.questionId === q.id),
      }))
    : session.answers.map((ans, idx) => ({
        question: {
          id: ans.questionId,
          text: ans.questionText,
          category: ans.category,
          expectedAnswer: ans.aiEvaluation?.suggestedAnswer,
        },
        index: idx,
        answer: ans,
      }));

  const safeIndex = Math.min(selectedAnswerIndex, Math.max(0, questionEntries.length - 1));
  const currentEntry = questionEntries[safeIndex];
  const currentQuestion = currentEntry?.question;
  const currentAnswer: InterviewAnswer | undefined = currentEntry?.answer;
  const isCurrentSkipped = !currentAnswer || isSkippedAnswer(currentAnswer);
  const evalData = !isCurrentSkipped ? currentAnswer?.aiEvaluation : undefined;

  const evaluatedCount = questionEntries.filter((e) => e.answer && !isSkippedAnswer(e.answer)).length;
  const skippedCount = questionEntries.length - evaluatedCount;
  const heroEvalData =
    evalData ||
    questionEntries.find((e) => e.answer && !isSkippedAnswer(e.answer) && e.answer.aiEvaluation)?.answer?.aiEvaluation;

  // Breakdown metrics - using nullish coalescing so real 0 scores are accurately preserved (EVAL-007)
  const metrics = [
    { label: "Technical Accuracy", score: heroEvalData?.accuracy ?? heroEvalData?.technicalAccuracy ?? 0, desc: "Algorithmic correctness & depth (35%)" },
    { label: "Topic Relevance", score: heroEvalData?.relevance ?? heroEvalData?.topicRelevance ?? 0, desc: "Directly addresses prompt (25%)" },
    { label: "Conceptual Depth", score: heroEvalData?.conceptualUnderstanding ?? heroEvalData?.depth ?? 0, desc: "Tradeoffs & mechanics (20%)" },
    { label: "Completeness", score: heroEvalData?.completeness ?? 0, desc: "Breadth & implementation detail (10%)" },
    { label: "Clarity & Structure", score: heroEvalData?.structure ?? heroEvalData?.clarity ?? 0, desc: "Logical narrative & STAR flow (10%)" },
  ];

  // SVG Radar coordinates for the 5 dimensions (EVAL-014)
  const radarRadius = 80;
  const center = 100;
  const numAxes = metrics.length;
  const getCoordinates = (index: number, valueRatio: number) => {
    const angle = (Math.PI * 2 / numAxes) * index - Math.PI / 2;
    const r = radarRadius * valueRatio;
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    };
  };

  const radarPoints = metrics.map((m, idx) => {
    const ratio = Math.max(0.1, Math.min(1.0, m.score / 100));
    const coord = getCoordinates(idx, ratio);
    return `${coord.x},${coord.y}`;
  }).join(" ");

  const coveredConcepts = evalData?.keyPointsCovered || [];
  const missingConcepts = evalData?.missingConcepts || evalData?.keyPointsMissed || [];
  const incorrectStatements = evalData?.incorrectStatements || (evalData?.whyIncorrect ? [evalData.whyIncorrect] : []);
  const hasNumericScore = !isCurrentSkipped && typeof currentAnswer?.score === "number" && !isNaN(currentAnswer.score);
  const scoreOutOf10 = hasNumericScore
    ? (evalData?.scoreOutOf10 ?? Number(((currentAnswer!.score as number) / 10).toFixed(1)))
    : null;
  const evaluationMethodLabel =
    evalData?.evaluationMethod === "gemini" || evalData?.evaluatedBy === "gemini"
      ? "Gemini AI Rubric"
      : evalData?.evaluationMethod === "local-validation"
        ? "Local Validation Gate"
        : "Local Semantic Engine";
  const relevanceOk = evalData?.isRelevant ?? (evalData?.relevance ?? 0) >= 25;
  const correctnessOk = relevanceOk && (evalData?.isTechnicallyCorrect ?? (evalData?.accuracy ?? 0) >= 45);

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
              <span className="text-xs text-slate-400">•</span>
              <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                Mode: {strictnessMode}
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
              {session.title}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Role: <strong className="text-slate-700">{session.jobRole}</strong> • Difficulty: <strong className="capitalize text-slate-700">{session.difficulty}</strong> • Duration: {Math.round(session.durationSeconds / 60)} minutes
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* EVAL-024: Print / Export Report button */}
            <button
              onClick={() => window.print()}
              data-testid="print-export-btn"
              title="Print or export PDF report"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" /> Print / Export Report
            </button>

            <Link
              href="/video-interview"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" /> New Session
            </Link>

            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs shadow-emerald-600/30 transition-all"
            >
              Back to Dashboard <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Overall Score & Radar Matrix Grid (EVAL-014) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Score Hero */}
          <div className="flex flex-col items-center justify-center p-6 bg-gradient-to-b from-white to-emerald-50/40 rounded-2xl border border-slate-200/90 shadow-xs text-center">
            <div className="relative flex items-center justify-center my-2">
              <div className="w-36 h-36 rounded-full bg-emerald-50 border-8 border-emerald-500/20 flex flex-col items-center justify-center shadow-inner">
                <span className="text-4xl font-extrabold text-emerald-700 tracking-tight" data-testid="overall-score-display">
                  {overallScore}
                </span>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Out of 100
                </span>
              </div>
            </div>

            <div className="mt-3">
              <h3 className="text-base font-bold text-slate-800">
                {overallScore >= 85 ? "Interview Ready (Top Decile)" : overallScore >= 70 ? "Strong Foundation" : overallScore >= 45 ? "Developing Competency" : "Needs Targeted Preparation"}
              </h3>
              <p className="text-xs text-slate-500 max-w-xs mt-1">
                {overallScore >= 85
                  ? `Exceptional demonstration of architectural and theoretical mastery for ${session.company}.`
                  : `Structured evaluation across 5 weighted engineering competencies for ${session.company}.`}
              </p>
            </div>

            <div className="w-full mt-4 pt-4 border-t border-slate-200/60 flex items-center justify-around text-xs text-slate-600">
              <div>
                <p className="text-[11px] text-slate-400">Questions</p>
                <p className="font-bold text-slate-800" data-testid="hero-question-counts">
                  {evaluatedCount} answered{skippedCount > 0 ? ` • ${skippedCount} skipped` : ""}
                </p>
              </div>
              <div className="w-px h-6 bg-slate-200" />
              <div>
                <p className="text-[11px] text-slate-400">Classification</p>
                <p className="font-bold text-emerald-700 uppercase text-[11px]">
                  {evaluatedCount === 0 ? "NOT EVALUATED" : (heroEvalData?.qualityClassification || "EVALUATED")}
                </p>
              </div>
            </div>
          </div>

          {/* Metric Bars & Radar Chart Breakdown (EVAL-014) */}
          <div className="lg:col-span-2 p-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Brain className="w-4 h-4 text-emerald-600" /> Multi-Dimensional Assessment Breakdown
              </h3>
              <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Calibrated 35/25/20/10/10 Model
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              {/* Radar Chart SVG Graphic */}
              <div className="flex flex-col items-center justify-center p-2 bg-slate-50/60 rounded-xl border border-slate-100">
                <svg width="180" height="180" viewBox="0 0 200 200" className="overflow-visible" data-testid="radar-chart-svg">
                  {/* Background grid rings */}
                  {[0.25, 0.5, 0.75, 1.0].map((level, i) => (
                    <polygon
                      key={i}
                      points={metrics.map((_, idx) => {
                        const coord = getCoordinates(idx, level);
                        return `${coord.x},${coord.y}`;
                      }).join(" ")}
                      fill={level === 1.0 ? "#f8fafc" : "none"}
                      stroke="#cbd5e1"
                      strokeWidth="1"
                      strokeDasharray={level < 1.0 ? "2,2" : undefined}
                    />
                  ))}
                  {/* Axis lines */}
                  {metrics.map((_, idx) => {
                    const coord = getCoordinates(idx, 1.0);
                    return (
                      <line
                        key={idx}
                        x1={center}
                        y1={center}
                        x2={coord.x}
                        y2={coord.y}
                        stroke="#cbd5e1"
                        strokeWidth="1"
                      />
                    );
                  })}
                  {/* Candidate evaluation polygon */}
                  <polygon
                    points={radarPoints}
                    fill="rgba(16, 185, 129, 0.25)"
                    stroke="#10b981"
                    strokeWidth="2.5"
                  />
                  {/* Dimension vertex dots */}
                  {metrics.map((m, idx) => {
                    const ratio = Math.max(0.1, Math.min(1.0, m.score / 100));
                    const coord = getCoordinates(idx, ratio);
                    return (
                      <circle
                        key={idx}
                        cx={coord.x}
                        cy={coord.y}
                        r="3.5"
                        fill="#059669"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                    );
                  })}
                </svg>
                <span className="text-[10px] text-slate-400 font-medium mt-1">Competency Radar Map</span>
              </div>

              {/* Dimension Metrics List */}
              <div className="md:col-span-2 space-y-2.5">
                {metrics.map((m, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">{m.label}</span>
                      <span className="font-bold text-slate-900" data-testid={`metric-${idx}-score`}>{m.score}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-700"
                        style={{ width: `${Math.max(0, Math.min(100, m.score))}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-400">{m.desc}</p>
                  </div>
                ))}
              </div>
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
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
              {questionEntries.map((entry, idx) => {
                const entrySkipped = !entry.answer || isSkippedAnswer(entry.answer);
                return (
                  <button
                    key={entry.question.id || idx}
                    onClick={() => setSelectedAnswerIndex(idx)}
                    data-testid={`question-tab-${idx}`}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${safeIndex === idx
                      ? "bg-white text-emerald-800 shadow-xs"
                      : entrySkipped
                        ? "text-amber-700 hover:text-amber-900"
                        : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    {entrySkipped ? `Q${idx + 1} (Skipped)` : `Q${idx + 1} (${entry.answer?.score ?? 0}%)`}
                  </button>
                );
              })}
            </div>
          </div>

          {currentQuestion ? (
            <div className="space-y-6">
              {/* Question Header & Retry Action (EVAL-025) */}
              <div className="flex flex-wrap items-start justify-between gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200/80">
                <div className="flex-1 min-w-[280px]">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Question {safeIndex + 1} Prompt
                  </span>
                  <p className="text-sm font-semibold text-slate-800 mt-1 leading-relaxed">
                    {currentQuestion.text}
                  </p>
                </div>
                {/* EVAL-025: Practice This Question Again button */}
                <Link
                  href={`/practice?questionId=${currentQuestion.id}&topic=${encodeURIComponent(currentQuestion.category || "")}`}
                  data-testid="practice-again-btn"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 text-xs font-semibold text-emerald-800 shadow-2xs transition-all"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-emerald-600" /> Practice This Question Again
                </Link>
              </div>

              {isCurrentSkipped ? (
                <div className="space-y-4">
                  <div
                    data-testid="eval-skipped-panel"
                    className="p-5 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        data-testid="eval-skipped-badge"
                        className="text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300"
                      >
                        Status: Skipped
                      </span>
                      <span className="text-[11px] font-semibold text-amber-800">
                        Not Evaluated — Excluded from Score & Skill Mastery
                      </span>
                    </div>
                    <p className="text-xs md:text-sm text-amber-900/90 leading-relaxed">
                      You skipped this question during the interview session. Skipped questions do not call the evaluation engine or Gemini AI, receive no numeric score, and do not dilute your session score or track analytics.
                    </p>
                  </div>

                  {currentQuestion.expectedAnswer && (
                    <div className="p-5 bg-gradient-to-r from-emerald-50/60 via-white to-slate-50 border border-emerald-200/70 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                        <Lightbulb className="w-4 h-4 text-emerald-600" /> Exemplary Model Response
                      </div>
                      <p className="text-xs md:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                        {currentQuestion.expectedAnswer}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Candidate Answer Box + Evaluation Metadata Badges (Phase 9) */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Your Answer Transcript ({currentAnswer?.timeSpentSeconds ?? 0}s duration)
                      </h4>
                      <div className="flex flex-wrap items-center gap-1.5" data-testid="eval-status-badges">
                        <span
                          data-testid="eval-score-out-of-10"
                          className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white"
                        >
                          Score: {scoreOutOf10 ?? 0} / 10 ({currentAnswer?.score ?? 0}%)
                        </span>
                        <span
                          data-testid="eval-relevance-badge"
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${relevanceOk
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-rose-50 text-rose-800 border-rose-200"
                            }`}
                        >
                          {relevanceOk ? "Relevant to Question" : "Off-Topic / Irrelevant"}
                        </span>
                        <span
                          data-testid="eval-correctness-badge"
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${correctnessOk
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-rose-50 text-rose-800 border-rose-200"
                            }`}
                        >
                          {correctnessOk ? "Technically Sound" : "Needs Correction"}
                        </span>
                        <span
                          data-testid="eval-method-badge"
                          className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200"
                        >
                          Method: {evaluationMethodLabel}
                        </span>
                      </div>
                    </div>
                    <div className="p-4 bg-white border border-slate-200 rounded-xl text-xs md:text-sm text-slate-700 leading-relaxed font-mono whitespace-pre-wrap">
                      {currentAnswer?.answer || "No response provided."}
                    </div>
                  </div>

                  {/* Phase 9: Evidence-Based Explanation of Awarded Marks & Deductions */}
                  <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-3" data-testid="eval-feedback-explanation">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" /> Marks Explanation & Rubric Breakdown
                      </h4>
                      <span className="text-[11px] font-semibold text-slate-500">
                        Calibrated 10-Mark Rubric
                      </span>
                    </div>
                    <p className="text-xs md:text-sm text-slate-700 leading-relaxed">
                      {evalData?.feedback || "Detailed assessment breakdown computed from question rubric."}
                    </p>

                    {evalData?.rubricBreakdown && evalData.rubricBreakdown.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 pt-1">
                        {evalData.rubricBreakdown.map((rb, idx) => (
                          <div key={idx} className="p-2.5 bg-white rounded-lg border border-slate-200/80 space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-slate-700 truncate">{rb.criterion}</span>
                              <span className="font-extrabold text-emerald-700 shrink-0">
                                {rb.earned}/{rb.max}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 leading-snug">{rb.reason}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Phase 9: Incorrect Statements / Factual Errors Callout */}
                  {incorrectStatements.length > 0 && (
                    <div
                      data-testid="eval-incorrect-statements"
                      className="p-4 bg-rose-50/70 border border-rose-200 rounded-xl space-y-1.5"
                    >
                      <h4 className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-rose-600" /> Incorrect Statements & Deduction Reasons
                      </h4>
                      <ul className="space-y-1 text-xs text-rose-900 leading-relaxed">
                        {incorrectStatements.map((errText, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-rose-500 font-bold">•</span>
                            <span>{errText}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* EVAL-009: Missing and Covered Concepts Badges */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Key Concepts Covered */}
                    <div className="p-4 bg-emerald-50/40 border border-emerald-200/60 rounded-xl space-y-2">
                      <h4 className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Key Concepts Covered
                      </h4>
                      {coveredConcepts.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {coveredConcepts.map((concept, i) => (
                            <span key={i} className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md font-medium border border-emerald-200">
                              ✓ {concept}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 italic">No expected key concepts were recognized in this submission.</p>
                      )}
                    </div>

                    {/* Missing Concepts to Review (EVAL-009) */}
                    <div className="p-4 bg-amber-50/40 border border-amber-200/60 rounded-xl space-y-2">
                      <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-600" /> Missing Concepts to Review
                      </h4>
                      {missingConcepts.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {missingConcepts.map((concept, i) => (
                            <span key={i} className="text-xs bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md font-medium border border-amber-200">
                              ⚠ {concept}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-emerald-700 font-medium">All canonical concept checkpoints were covered!</p>
                      )}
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

                  {/* EVAL-010: AI Suggested Model Answer */}
                  <div className="p-5 bg-gradient-to-r from-emerald-50/60 via-white to-slate-50 border border-emerald-200/70 rounded-xl space-y-2">
                    <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                      <Lightbulb className="w-4 h-4 text-emerald-600" /> Exemplary Model Response
                    </div>
                    <p className="text-xs md:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {evalData?.suggestedAnswer ||
                        "An ideal answer begins by stating the conceptual foundation, transitions into design tradeoffs and algorithmic bounds, and concludes with practical real-world failure considerations."}
                    </p>
                  </div>
                </>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No question answers recorded for this session.</p>
          )}
        </div>
      </div>
    </AppShell>
  );
}
