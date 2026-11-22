"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  PlayCircle,
  Clock,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  SkipForward,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  BookOpen,
  ArrowRight,
  Video,
  FileEdit,
  ListOrdered,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { questionService } from "@/lib/services/questionService";
import { interviewService } from "@/lib/services/interviewService";
import { companyService } from "@/lib/services/companyService";
import { jobRoleService } from "@/lib/services/jobRoleService";
import { questionEngine } from "@/data/generators/questionEngine";
import { InterviewQuestion, InterviewSession, Company, JobRole } from "@/types";

function PracticeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlCompany = searchParams?.get("company");
  const urlRole = searchParams?.get("role");
  const urlCategory = searchParams?.get("category") as any;
  const urlSessionId = searchParams?.get("sessionId");

  // Mode: "setup" | "practicing" | "completed"
  const [stage, setStage] = useState<"setup" | "practicing" | "completed">("setup");

  // Companies & Roles
  const [companiesList, setCompaniesList] = useState<Company[]>([]);
  const [availableRoles, setAvailableRoles] = useState<JobRole[]>([]);

  // Setup form
  const [category, setCategory] = useState<"technical" | "hr" | "behavioral" | "coding">("technical");
  const [company, setCompany] = useState("Google");
  const [jobRole, setJobRole] = useState("Software Development Engineer I (SDE-1)");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [count, setCount] = useState(3);

  // Active practice state
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [skippedIds, setSkippedIds] = useState<Record<string, boolean>>({});
  const [activeSession, setActiveSession] = useState<InterviewSession | null>(null);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // If sessionId is provided in URL, restore or resume that session directly
    if (urlSessionId) {
      const existingSession = interviewService.getSessionById(urlSessionId);
      if (existingSession && existingSession.questions && existingSession.questions.length > 0) {
        setActiveSession(existingSession);
        setQuestions(existingSession.questions);
        setCompany(existingSession.company);
        setJobRole(existingSession.jobRole);
        setCategory(existingSession.interviewType as any);
        setDifficulty(existingSession.difficulty as any);
        const existingAnswers: Record<string, string> = {};
        const existingSkipped: Record<string, boolean> = {};
        existingSession.answers?.forEach((r) => {
          if (r.skipped) {
            existingSkipped[r.questionId] = true;
          } else if (r.answer) {
            existingAnswers[r.questionId] = r.answer;
          }
        });
        setAnswers(existingAnswers);
        setSkippedIds(existingSkipped);
        setStage("practicing");
        setIsTimerRunning(true);
        return;
      }
    }

    const comps = companyService.getCompanies();
    setCompaniesList(comps);

    if (urlCompany) {
      setCompany(urlCompany);
      const roles = jobRoleService.getJobRolesByCompany(urlCompany);
      setAvailableRoles(roles);
      if (urlRole) setJobRole(urlRole);
      else if (roles.length > 0) setJobRole(roles[0].title);
    } else {
      const roles = jobRoleService.getJobRolesByCompany("Google");
      setAvailableRoles(roles);
    }

    if (urlCategory) {
      setCategory(urlCategory);
    }
  }, [urlCompany, urlRole, urlCategory, urlSessionId]);

  const handleCompanyChange = (newCompany: string) => {
    setCompany(newCompany);
    const roles = jobRoleService.getJobRolesByCompany(newCompany);
    setAvailableRoles(roles);
    if (roles.length > 0) {
      setJobRole(roles[0].title);
    }
  };

  // Timer
  useEffect(() => {
    let interval: any;
    if (isTimerRunning) {
      interval = setInterval(() => setTimerSeconds((t) => t + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const handleStartPractice = () => {
    const generated = questionEngine.generateContextualQuestions({
      company,
      jobRole,
      technicalSkill: category === "technical" ? "Algorithms & Systems" : category,
      interviewType: category,
      difficulty,
      experienceLevel: "Entry to Mid Level",
      count,
    });

    const questionsToUse = generated.length > 0 ? generated : questionService.getQuestions().slice(0, count);

    setQuestions(questionsToUse);
    setCurrentIdx(0);
    setAnswers({});
    setSkippedIds({});
    setTimerSeconds(0);
    setIsTimerRunning(true);

    const session = interviewService.createSession({
      company,
      jobRole,
      interviewType: category,
      interactionMode: "text",
      difficulty,
      questions: questionsToUse,
    });

    setActiveSession(session);
    setStage("practicing");
  };

  const handleAnswerChange = (text: string) => {
    if (!questions[currentIdx]) return;
    const qId = questions[currentIdx].id;
    setAnswers((prev) => ({
      ...prev,
      [qId]: text,
    }));
    if (skippedIds[qId]) {
      setSkippedIds((prev) => ({ ...prev, [qId]: false }));
    }
  };

  const handleNext = () => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIdx > 0) {
      setCurrentIdx((prev) => prev - 1);
    }
  };

  const handleSkipQuestion = () => {
    if (!questions[currentIdx]) return;
    const qId = questions[currentIdx].id;
    setSkippedIds((prev) => ({ ...prev, [qId]: true }));
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    }
  };

  const handleFinish = async () => {
    if (!activeSession) return;
    setIsSubmitting(true);
    setIsTimerRunning(false);

    // Submit all answered questions to session
    for (let idx = 0; idx < questions.length; idx++) {
      const q = questions[idx];
      const isSkipped = skippedIds[q.id] || !answers[q.id]?.trim();
      const ansText = isSkipped ? "" : answers[q.id];
      await interviewService.submitAnswer(
        activeSession.id,
        idx,
        ansText,
        Math.max(10, Math.round(timerSeconds / questions.length))
      );
    }

    const finished = interviewService.finishSession(activeSession.id);
    setActiveSession(finished);
    setIsSubmitting(false);
    setStage("completed");
  };

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const currentQ = questions[currentIdx];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Setup Stage */}
        {stage === "setup" && (
          <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
            <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-2 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto border border-emerald-200">
                <PlayCircle className="w-6 h-6" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900">
                Interview Practice Sandbox
              </h1>
              <p className="text-xs md:text-sm text-slate-500 max-w-md mx-auto">
                Practice answering targeted technical, HR, and behavioral questions at your own pace with real-time timers and instant AI assessment.
              </p>
            </div>

            <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4 text-xs">
              <h2 className="text-sm font-bold text-slate-800 pb-2 border-b border-slate-100">
                Configure Practice Session
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Interview Track</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
                  >
                    <option value="technical">Technical (Data Structures & Systems)</option>
                    <option value="behavioral">Behavioral (STAR & Leadership)</option>
                    <option value="hr">HR & Motivation</option>
                    <option value="coding">Coding & Implementation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Target Company</label>
                  <select
                    value={company}
                    onChange={(e) => handleCompanyChange(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
                  >
                    {companiesList.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Job Role</label>
                  {availableRoles.length > 0 ? (
                    <select
                      value={jobRole}
                      onChange={(e) => setJobRole(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
                    >
                      {availableRoles.map((r) => (
                        <option key={r.id} value={r.title}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={jobRole}
                      onChange={(e) => setJobRole(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Questions Count</label>
                  <select
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
                  >
                    <option value={3}>3 Questions (Quick Practice)</option>
                    <option value={5}>5 Questions (Standard)</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <Link
                  href="/video-interview"
                  className="flex items-center gap-1.5 text-emerald-700 font-semibold hover:underline"
                >
                  <Video className="w-4 h-4" /> Want AI Video + Voice instead?
                </Link>

                <button
                  type="button"
                  onClick={handleStartPractice}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs shadow-emerald-600/30 transition-all active:scale-98"
                >
                  <PlayCircle className="w-4 h-4" /> Begin Practice Session
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Practicing Stage */}
        {stage === "practicing" && questions.length > 0 && (
          <div className="space-y-4 animate-fade-in">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  {company} • {category} Round
                </span>
                <h3 className="text-sm font-bold text-slate-800 mt-1">{jobRole}</h3>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-700">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{formatTimer(timerSeconds)}</span>
                </div>

                <button
                  type="button"
                  onClick={handleFinish}
                  disabled={isSubmitting}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? "Evaluating..." : "Finish Session"}
                </button>
              </div>
            </div>

            {/* Question Progress Navigation Jump Palette */}
            <div className="p-3 bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                <ListOrdered className="w-4 h-4 text-emerald-600" /> Jump to Question:
              </span>
              <div className="flex items-center gap-2">
                {questions.map((q, idx) => {
                  const hasAnswer = Boolean(answers[q.id]?.trim());
                  const isSkipped = Boolean(skippedIds[q.id]);
                  const isCurrent = idx === currentIdx;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`px-3 py-1 rounded-xl font-bold transition-all ${
                        isCurrent
                          ? "bg-emerald-600 text-white shadow-xs"
                          : hasAnswer
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : isSkipped
                          ? "bg-amber-100 text-amber-800 border border-amber-300"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      Q{idx + 1}
                      {hasAnswer ? " ✓" : isSkipped ? " (skip)" : ""}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question Card */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-emerald-800">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span className="text-xs text-slate-500 capitalize">
                  {currentQ?.category} • {currentQ?.difficulty}
                </span>
              </div>

              <h2 className="text-base md:text-lg font-bold text-slate-900 leading-relaxed">
                {currentQ?.text}
              </h2>

              {currentQ?.tags && currentQ.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {currentQ.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Answer input */}
              <div className="space-y-1.5 pt-2">
                <label className="block text-xs font-semibold text-slate-600">
                  Your Answer / Implementation Outline:
                </label>
                <textarea
                  value={answers[currentQ?.id] || ""}
                  onChange={(e) => handleAnswerChange(e.target.value)}
                  placeholder="Outline your approach, explain data structures, state complexity tradeoffs, or write your solution..."
                  rows={6}
                  className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-800"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevious}
                    disabled={currentIdx === 0}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </button>
                  <button
                    type="button"
                    onClick={handleSkipQuestion}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    <SkipForward className="w-3.5 h-3.5" /> Skip
                  </button>
                </div>

                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
                  >
                    Next Question <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinish}
                    disabled={isSubmitting}
                    className="flex items-center gap-1 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs disabled:opacity-50"
                  >
                    {isSubmitting ? "Evaluating Session..." : "Finish & View Results"} <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Completed Stage */}
        {stage === "completed" && activeSession && (
          <div className="max-w-xl mx-auto p-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-6 text-center animate-fade-in text-xs">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border-4 border-emerald-500/20 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <span className="text-xs uppercase font-bold text-emerald-800 tracking-wider">Practice Session Concluded</span>
              <h2 className="text-xl font-bold text-slate-900 mt-1">
                Score: {activeSession.overallScore}/100
              </h2>
              <p className="text-slate-500 mt-1">
                Completed in {formatTimer(activeSession.durationSeconds || timerSeconds)}. Your answers have been evaluated with detailed rubric feedback.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setStage("setup");
                  setTimerSeconds(0);
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Practice Another Set
              </button>

              <Link
                href={`/evaluation/${activeSession.id}`}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs flex items-center gap-1.5"
              >
                View Full Diagnostic Report <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function PracticePage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="flex flex-col items-center gap-3">
              <Sparkles className="w-8 h-8 text-emerald-600 animate-spin" />
              <p className="text-sm font-medium text-slate-600">Loading Practice Sandbox...</p>
            </div>
          </div>
        </AppShell>
      }
    >
      <PracticeContent />
    </Suspense>
  );
}
