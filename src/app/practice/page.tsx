"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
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
  Award,
  Layers,
  Building2,
  Briefcase,
  Sliders,
  History,
  XCircle,
  AlertTriangle,
  HelpCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { questionService } from "@/lib/services/questionService";
import { interviewService } from "@/lib/services/interviewService";
import { companyService } from "@/lib/services/companyService";
import { jobRoleService } from "@/lib/services/jobRoleService";
import { preparationPlanService } from "@/lib/services/preparationPlanService";
import { questionEngine } from "@/data/generators/questionEngine";
import { validateInterviewConfiguration } from "@/lib/validation";
import { useAI } from "@/context/AIContext";
import { InterviewQuestion, InterviewSession, Company, JobRole } from "@/types";

function PracticeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isGeminiAvailable, isLoading: isAiLoading } = useAI();

  const urlCompany = searchParams?.get("company");
  const urlRole = searchParams?.get("role");
  const urlCategory = searchParams?.get("category") as any;
  const urlSessionId = searchParams?.get("sessionId");
  const urlPlanId = searchParams?.get("planId");
  const urlActivityId = searchParams?.get("activityId");
  const urlQuestionId = searchParams?.get("questionId");

  // Mode: "setup" | "practicing" | "completed"
  const [stage, setStage] = useState<"setup" | "practicing" | "completed">("setup");

  // In-progress session detection
  const [existingInProgressSession, setExistingInProgressSession] = useState<InterviewSession | null>(null);

  // Companies & Roles
  const [companiesList, setCompaniesList] = useState<Company[]>([]);
  const [availableRoles, setAvailableRoles] = useState<JobRole[]>([]);

  // Setup configuration form
  const [company, setCompany] = useState("Google");
  const [jobRole, setJobRole] = useState("Software Development Engineer I (SDE-1)");
  const [interviewType, setInterviewType] = useState<
    "technical" | "hr" | "behavioral" | "mixed" | "mock"
  >("technical");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [experienceLevel, setExperienceLevel] = useState("Entry Level / Campus Grad");
  const [count, setCount] = useState(3);
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [skillsOrTopics, setSkillsOrTopics] = useState("Data Structures & Algorithms");

  // Field validation errors
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isStarting, setIsStarting] = useState(false);

  // Active interview state
  const [activeSession, setActiveSession] = useState<InterviewSession | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [skippedIds, setSkippedIds] = useState<Record<string, boolean>>({});
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState(900);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [answerValidationError, setAnswerValidationError] = useState<string | null>(null);

  // Modals
  const [showFinishConfirmModal, setShowFinishConfirmModal] = useState(false);
  const [showAbandonConfirmModal, setShowAbandonConfirmModal] = useState(false);

  // Initialize companies, roles, and session restoration
  useEffect(() => {
    const comps = companyService.getCompanies();
    setCompaniesList(comps);

    const initialCompany = urlCompany || "Google";
    setCompany(initialCompany);

    const roles = jobRoleService.getJobRolesByCompany(initialCompany);
    setAvailableRoles(roles);

    if (urlRole) {
      setJobRole(urlRole);
    } else if (roles.length > 0) {
      setJobRole(roles[0].title);
    }

    if (urlCategory) {
      setInterviewType(urlCategory);
    }

    // Check for specific session restore via URL parameter
    if (urlSessionId) {
      const targetSession = interviewService.getSessionById(urlSessionId);
      if (targetSession) {
        if (targetSession.status === "completed") {
          setActiveSession(targetSession);
          setStage("completed");
          return;
        } else if (targetSession.questions && targetSession.questions.length > 0) {
          restoreSession(targetSession);
          return;
        }
      }
    }

    // Check for question retry / preload via questionId (EVAL-025)
    if (urlQuestionId) {
      const bank = questionService.getQuestions();
      let targetQ = bank.find((q: InterviewQuestion) => q.id === urlQuestionId);
      if (!targetQ) {
        const allSessions = interviewService.getSessions();
        for (const s of allSessions) {
          const found = s.questions.find((q: InterviewQuestion) => q.id === urlQuestionId);
          if (found) {
            targetQ = found;
            break;
          }
        }
      }
      if (targetQ) {
        const newSession = interviewService.createSession({
          company: targetQ.company || company,
          jobRole: targetQ.jobRole || jobRole,
          interviewType: (targetQ.category as any) || "technical",
          interactionMode: "text",
          difficulty: targetQ.difficulty || "medium",
          durationMinutes: 10,
          questions: [targetQ],
        });
        restoreSession(newSession);
        return;
      }
    }

    // Check for any currently active in-progress session for this user
    const inProgress = interviewService.getInProgressSession(undefined, undefined, "text");
    if (inProgress && inProgress.questions && inProgress.questions.length > 0) {
      setExistingInProgressSession(inProgress);
    }
  }, [urlCompany, urlRole, urlCategory, urlSessionId, urlQuestionId]);

  const restoreSession = (session: InterviewSession) => {
    setActiveSession(session);
    setQuestions(session.questions);
    setCompany(session.company);
    setJobRole(session.jobRole);
    setInterviewType((session.interviewType as any) || "technical");
    setDifficulty(session.difficulty as any);
    setCurrentIdx(session.currentQuestionIndex || 0);

    const existingAnswers: Record<string, string> = {};
    const existingSkipped: Record<string, boolean> = {};

    session.answers?.forEach((ans) => {
      if (ans.skipped) {
        existingSkipped[ans.questionId] = true;
      } else if (ans.answer) {
        existingAnswers[ans.questionId] = ans.answer;
      }
    });

    setAnswers(existingAnswers);
    setSkippedIds(existingSkipped);

    // Derive remaining time from session creation timestamp
    const remaining = interviewService.getRemainingTimeSeconds(session);
    setTimeRemainingSeconds(remaining);
    setStage("practicing");

    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/practice?sessionId=${session.id}`);
    }
  };

  const handleCompanyChange = (newCompany: string) => {
    setCompany(newCompany);
    const roles = jobRoleService.getJobRolesByCompany(newCompany);
    setAvailableRoles(roles);
    if (roles.length > 0) {
      setJobRole(roles[0].title);
    }
    setFieldErrors((prev) => ({ ...prev, company: "", jobRole: "" }));
  };

  // Timestamp-based countdown timer
  useEffect(() => {
    if (stage !== "practicing" || !activeSession) return;

    const timer = setInterval(() => {
      const remaining = interviewService.getRemainingTimeSeconds(activeSession);
      setTimeRemainingSeconds(remaining);

      if (remaining <= 0) {
        clearInterval(timer);
        handleAutoFinishOnTimeout();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [stage, activeSession]);

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleStartPractice = (e?: React.FormEvent) => {
    if (e && e.preventDefault) {
      e.preventDefault();
    }

    // Validate configuration
    const valResult = validateInterviewConfiguration({
      company,
      jobRole,
      interviewType,
      difficulty,
      count,
      durationMinutes,
      experienceLevel,
      skillsOrTopics,
    });

    if (!valResult.isValid) {
      setFieldErrors(valResult.errors);
      return;
    }
    setFieldErrors({});

    if (isStarting) return; // Prevent duplicate clicks
    setIsStarting(true);

    try {
      let questionsToUse: InterviewQuestion[] = [];

      // If launched from a preparation plan activity, link to its assigned questions
      if (urlPlanId && urlActivityId) {
        const plan = preparationPlanService.getPlanById(urlPlanId);
        const activity = plan?.activities?.find((a) => a.id === urlActivityId);
        if (activity?.questions && activity.questions.length > 0) {
          questionsToUse = activity.questions;
        }
      }

      if (questionsToUse.length === 0) {
        const generated = questionEngine.generateContextualQuestions({
          company,
          jobRole,
          technicalSkill: skillsOrTopics || (interviewType === "hr" ? "Communication" : "Core Engineering"),
          interviewType: interviewType === "mock" || interviewType === "mixed" ? "technical" : interviewType,
          difficulty,
          experienceLevel,
          count,
        });

        questionsToUse = generated.length > 0 ? generated : questionService.getQuestions().slice(0, count);
      }

      const session = interviewService.createSession({
        company,
        jobRole,
        interviewType,
        interactionMode: "text",
        difficulty,
        durationMinutes,
        count: questionsToUse.length,
        experienceLevel,
        skillsOrTopics,
        questions: questionsToUse,
        planId: urlPlanId || undefined,
        activityId: urlActivityId || undefined,
      });

      restoreSession(session);
    } finally {
      setIsStarting(false);
    }
  };

  const handleAnswerChange = (text: string) => {
    if (!questions[currentIdx]) return;
    const qId = questions[currentIdx].id;
    setAnswers((prev) => ({
      ...prev,
      [qId]: text,
    }));
    setAnswerValidationError(null);
    if (skippedIds[qId]) {
      setSkippedIds((prev) => ({ ...prev, [qId]: false }));
    }
  };

  const handleNext = async () => {
    if (!questions[currentIdx] || !activeSession) return;
    const qId = questions[currentIdx].id;
    const currentAnswer = (answers[qId] || "").trim();

    // INT-009: Reject empty or whitespace-only answers when submitting via Save & Next
    if (!currentAnswer) {
      setAnswerValidationError("Please enter an answer or use 'Skip Question' to proceed.");
      return;
    }
    setAnswerValidationError(null);

    // Persist answer immediately (INT-008)
    await interviewService.submitAnswer(activeSession.id, currentIdx, currentAnswer, 30);

    if (currentIdx < questions.length - 1) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx);
      activeSession.currentQuestionIndex = nextIdx;
      interviewService.setCurrentQuestionIndex(activeSession.id, nextIdx);
    }
  };

  const handleReviewAndFinishClick = async () => {
    if (!questions[currentIdx] || !activeSession) return;
    const qId = questions[currentIdx].id;
    const currentAnswer = (answers[qId] || "").trim();
    if (currentAnswer) {
      await interviewService.submitAnswer(activeSession.id, currentIdx, currentAnswer, 30);
    }
    setShowFinishConfirmModal(true);
  };

  const handlePrevious = () => {
    if (currentIdx > 0 && activeSession) {
      const prevIdx = currentIdx - 1;
      setCurrentIdx(prevIdx);
      activeSession.currentQuestionIndex = prevIdx;
      interviewService.setCurrentQuestionIndex(activeSession.id, prevIdx);
    }
  };

  const handleSkipQuestion = async () => {
    if (!questions[currentIdx] || !activeSession) return;
    const qId = questions[currentIdx].id;
    setSkippedIds((prev) => ({ ...prev, [qId]: true }));
    setAnswers((prev) => ({ ...prev, [qId]: "" }));

    interviewService.skipQuestion(activeSession.id, currentIdx);
    const updated = interviewService.getSessionById(activeSession.id);
    if (updated) {
      setActiveSession(updated);
    }

    if (currentIdx < questions.length - 1) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx);
      if (updated) {
        updated.currentQuestionIndex = nextIdx;
      }
      interviewService.setCurrentQuestionIndex(activeSession.id, nextIdx);
    } else {
      setShowFinishConfirmModal(true);
    }
  };

  const handleAutoFinishOnTimeout = async () => {
    if (!activeSession) return;
    await submitAllPendingAnswers();
    const finished = interviewService.finishSession(activeSession.id);
    setActiveSession(finished);
    setStage("completed");
  };

  const submitAllPendingAnswers = async () => {
    if (!activeSession) return;
    const latestSession = interviewService.getSessionById(activeSession.id) || activeSession;
    for (let idx = 0; idx < questions.length; idx++) {
      const q = questions[idx];
      const isSkipped = Boolean(skippedIds[q.id]);
      const ansText = isSkipped ? "" : (answers[q.id] || "").trim();
      const effectivelySkipped = isSkipped || !ansText;

      // Skip re-evaluating if already recorded with identical skipped/answered state and content
      const existingAns = latestSession.answers?.find((a) => a.questionId === q.id);
      if (effectivelySkipped) {
        if (existingAns && (existingAns.skipped || existingAns.status === "SKIPPED") && existingAns.score == null) {
          continue;
        }
        interviewService.skipQuestion(activeSession.id, idx);
        continue;
      }

      if (
        existingAns &&
        !existingAns.skipped &&
        existingAns.status !== "SKIPPED" &&
        (existingAns.answer || "").trim() === ansText &&
        typeof existingAns.score === "number"
      ) {
        continue;
      }

      await interviewService.submitAnswer(activeSession.id, idx, ansText, 25);
    }
  };

  const handleFinish = async () => {
    if (!activeSession) {
      console.error("[handleFinish] No active session!");
      return;
    }
    setIsSubmitting(true);
    try {
      console.log("[handleFinish] Submitting pending answers for session", activeSession.id);
      await submitAllPendingAnswers();
      console.log("[handleFinish] Calling finishSession for", activeSession.id);
      const finished = interviewService.finishSession(activeSession.id);
      console.log("[handleFinish] Session finished successfully, score:", finished.overallScore);
      setActiveSession(finished);
      setExistingInProgressSession(null);
      setShowFinishConfirmModal(false);
      setStage("completed");
    } catch (err) {
      console.error("[handleFinish] Error finishing session:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAbandonInterview = () => {
    if (!activeSession) return;
    interviewService.abandonSession(activeSession.id);
    setActiveSession(null);
    setExistingInProgressSession(null);
    setShowAbandonConfirmModal(false);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/practice");
    }
    setStage("setup");
  };

  const currentQ = questions[currentIdx];

  // Answer statistics
  const answeredCount = useMemo(() => {
    return questions.filter((q) => Boolean(answers[q.id]?.trim()) && !skippedIds[q.id]).length;
  }, [questions, answers, skippedIds]);

  const skippedCount = useMemo(() => {
    return questions.filter((q) => Boolean(skippedIds[q.id])).length;
  }, [questions, skippedIds]);

  const unansweredCount = useMemo(() => {
    return questions.length - answeredCount - skippedCount;
  }, [questions.length, answeredCount, skippedCount]);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* =================================================================== */}
        {/* STAGE 1: CONFIGURATION & RESUME SETUP                                */}
        {/* =================================================================== */}
        {stage === "setup" && (
          <div className="max-w-3xl mx-auto space-y-6 animate-fade-in text-xs">
            {/* Header Card */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-2 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto border border-emerald-200">
                <PlayCircle className="w-6 h-6" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900">
                Interview Practice Sandbox
              </h1>
              <p className="text-xs md:text-sm text-slate-500 max-w-md mx-auto">
                Practice answering targeted technical, HR, and behavioral questions at your own pace with real-time countdown timers and multi-dimensional AI scoring.
              </p>
              <div className="pt-1 flex justify-center">
                <span
                  data-testid="practice-ai-mode"
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border ${
                    isGeminiAvailable
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-slate-50 text-slate-600 border-slate-200"
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  {isAiLoading
                    ? "Detecting AI Engine..."
                    : isGeminiAvailable
                    ? "Gemini AI Evaluation Active"
                    : "Local Rubric Engine (Offline Fallback)"}
                </span>
              </div>
            </div>

            {/* In-Progress Session Resume Alert Card */}
            {existingInProgressSession && (
              <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3 animate-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse" />
                    <span className="font-bold text-emerald-950 text-sm">
                      Active Interview Session In Progress
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase">
                      {existingInProgressSession.interviewType}
                    </span>
                  </div>
                  <span className="text-[11px] text-emerald-800 font-semibold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {formatTimer(interviewService.getRemainingTimeSeconds(existingInProgressSession))} remaining
                  </span>
                </div>

                <p className="text-slate-700 font-medium">
                  {existingInProgressSession.company} • {existingInProgressSession.jobRole} (
                  {existingInProgressSession.answers?.filter((a) => !a.skipped && a.answer)?.length || 0} of{" "}
                  {existingInProgressSession.questions.length} questions completed)
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => restoreSession(existingInProgressSession)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-all shadow-xs"
                  >
                    <PlayCircle className="w-4 h-4" /> Resume Interview
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      interviewService.abandonSession(existingInProgressSession.id);
                      setExistingInProgressSession(null);
                      if (typeof window !== "undefined") {
                        window.history.replaceState(null, "", "/practice");
                      }
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl font-semibold transition-colors"
                  >
                    <XCircle className="w-3.5 h-3.5 text-slate-500" /> Abandon & Start New
                  </button>
                </div>
              </div>
            )}

            {/* Configuration Form */}
            <form
              onSubmit={handleStartPractice}
              className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4"
            >
              <h2 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-600" /> Configure Practice Session
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {/* Company Selection */}
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Target Company</label>
                  <select
                    value={company}
                    onChange={(e) => handleCompanyChange(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    {companiesList.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.company && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1">{fieldErrors.company}</p>
                  )}
                </div>

                {/* Job Role Selection */}
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Target Job Role</label>
                  {availableRoles.length > 0 ? (
                    <select
                      value={jobRole}
                      onChange={(e) => {
                        setJobRole(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, jobRole: "" }));
                      }}
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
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
                  {fieldErrors.jobRole && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1">{fieldErrors.jobRole}</p>
                  )}
                </div>

                {/* Experience Level */}
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Experience Level</label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="Entry Level / Campus Grad">Campus Grad / Entry Level</option>
                    <option value="Mid-Level (2-4 yrs)">Mid-Level (2-4 yrs)</option>
                    <option value="Senior Level (5+ yrs)">Senior Level (5+ yrs)</option>
                  </select>
                </div>

                {/* Interview Track */}
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Interview Round</label>
                  <select
                    value={interviewType}
                    onChange={(e) => setInterviewType(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="technical">Technical (Core & Algorithms)</option>
                    <option value="behavioral">Behavioral (STAR & Leadership)</option>
                    <option value="hr">HR & Motivation</option>
                    <option value="mixed">Mixed Comprehensive Round</option>
                    <option value="mock">Company-Specific Bar Raiser Mock</option>
                  </select>
                </div>

                {/* Difficulty */}
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Difficulty Level</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="easy">Easy (Fundamentals)</option>
                    <option value="medium">Medium (Standard Industry)</option>
                    <option value="hard">Hard (Advanced / Bar Raiser)</option>
                  </select>
                </div>

                {/* Question Count */}
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Question Count</label>
                  <select
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value={3}>3 Questions (Quick Drill)</option>
                    <option value={5}>5 Questions (Standard Practice)</option>
                    <option value={8}>8 Questions (Deep Practice)</option>
                  </select>
                </div>

                {/* Duration */}
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Interview Duration</label>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value={15}>15 Minutes</option>
                    <option value={30}>30 Minutes</option>
                    <option value={45}>45 Minutes</option>
                    <option value={60}>60 Minutes</option>
                  </select>
                </div>

                {/* Topics / Focus Skills */}
                <div className="sm:col-span-2">
                  <label className="block text-slate-600 font-semibold mb-1">Focus Topics or Skills</label>
                  <input
                    type="text"
                    value={skillsOrTopics}
                    onChange={(e) => setSkillsOrTopics(e.target.value)}
                    placeholder="e.g. Concurrency, Distributed Systems, SQL, React"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              {/* Action Bar */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/video-interview"
                  className="flex items-center gap-1.5 text-emerald-700 font-semibold hover:underline"
                >
                  <Video className="w-4 h-4" /> Want AI Video + Voice Mock instead?
                </Link>

                <button
                  type="submit"
                  disabled={isStarting}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs shadow-emerald-600/30 transition-all active:scale-98 disabled:opacity-50"
                >
                  {isStarting ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-spin" /> Preparing Session...
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-4 h-4" /> Begin Interview Session
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* =================================================================== */}
        {/* STAGE 2: ACTIVE PRACTICING INTERFACE                                 */}
        {/* =================================================================== */}
        {stage === "practicing" && questions.length > 0 && activeSession && (
          <div className="space-y-4 animate-fade-in text-xs">
            {/* Top Session Ribbon */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  {company} • {interviewType.toUpperCase()} ROUND
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-1">{jobRole}</h3>
              </div>

              <div className="flex items-center gap-2">
                {/* Countdown Timer */}
                <div
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono font-bold ${timeRemainingSeconds <= 120
                    ? "bg-red-50 text-red-700 border-red-300 animate-pulse"
                    : "bg-slate-50 text-slate-800 border-slate-200"
                    }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{formatTimer(timeRemainingSeconds)}</span>
                </div>

                {/* Abandon Button */}
                <button
                  type="button"
                  onClick={() => setShowAbandonConfirmModal(true)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200 font-semibold transition-colors"
                >
                  Abandon
                </button>

                {/* Finish Button */}
                <button
                  type="button"
                  onClick={() => {
                    if (unansweredCount > 0 || skippedCount > 0) {
                      setShowFinishConfirmModal(true);
                    } else {
                      handleFinish();
                    }
                  }}
                  disabled={isSubmitting}
                  className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? "Submitting..." : "Finish Interview"}
                </button>
              </div>
            </div>

            {/* Jump Palette & Answer Status */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-slate-500 font-semibold">
                <ListOrdered className="w-4 h-4 text-emerald-600" />
                <span>Jump to Question:</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {questions.map((q, idx) => {
                  const hasAnswer = Boolean(answers[q.id]?.trim());
                  const isSkipped = Boolean(skippedIds[q.id]);
                  const isCurrent = idx === currentIdx;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIdx(idx);
                        if (activeSession) {
                          activeSession.currentQuestionIndex = idx;
                          interviewService.setCurrentQuestionIndex(activeSession.id, idx);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl font-bold transition-all text-xs flex items-center gap-1 ${isCurrent
                        ? "bg-emerald-600 text-white shadow-xs"
                        : hasAnswer
                          ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                          : isSkipped
                            ? "bg-amber-100 text-amber-900 border border-amber-300"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                    >
                      <span>Q{idx + 1}</span>
                      {hasAnswer && <span>✓</span>}
                      {isSkipped && <span className="text-[10px]">(Skip)</span>}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                <span className="text-emerald-700 font-bold">{answeredCount} Answered</span>
                <span>•</span>
                <span className="text-amber-700 font-bold">{skippedCount} Skipped</span>
                <span>•</span>
                <span>{unansweredCount} Left</span>
              </div>
            </div>

            {/* Active Question Prompt Card */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                    Question {currentIdx + 1} of {questions.length}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {currentQ?.category}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${currentQ?.difficulty === "hard"
                      ? "bg-red-50 text-red-700"
                      : currentQ?.difficulty === "medium"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-emerald-50 text-emerald-700"
                      }`}
                  >
                    {currentQ?.difficulty}
                  </span>
                </div>

                {skippedIds[currentQ?.id] && (
                  <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200">
                    Marked as Skipped
                  </span>
                )}
              </div>

              <h2 className="text-base md:text-lg font-bold text-slate-900 leading-relaxed">
                {currentQ?.text}
              </h2>

              {currentQ?.tags && currentQ.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {currentQ.tags.map((t, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px]">
                      #{t}
                    </span>
                  ))}
                </div>
              )}

              {/* Answer Editor Area */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 flex items-center gap-1.5">
                    <FileEdit className="w-3.5 h-3.5 text-emerald-600" />
                    Candidate Technical Response:
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {(answers[currentQ?.id] || "").length} characters
                  </span>
                </div>

                <textarea
                  rows={8}
                  value={answers[currentQ?.id] || ""}
                  onChange={(e) => handleAnswerChange(e.target.value)}
                  placeholder="Structure your answer clearly: state core mechanisms, explain trade-offs, mention asymptotic time/space complexity, or outline architecture..."
                  className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-900 leading-relaxed"
                />

                {answerValidationError && (
                  <p className="text-[11px] text-red-600 font-semibold flex items-center gap-1 animate-fade-in">
                    <AlertCircle className="w-3.5 h-3.5" /> {answerValidationError}
                  </p>
                )}
              </div>

              {/* Navigation Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevious}
                    disabled={currentIdx === 0}
                    className="flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold disabled:opacity-40 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </button>

                  <button
                    type="button"
                    onClick={handleSkipQuestion}
                    className="flex items-center gap-1 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 font-semibold transition-colors"
                  >
                    <SkipForward className="w-3.5 h-3.5 text-amber-700" /> Skip Question
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {currentIdx < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs"
                    >
                      Save & Next <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleReviewAndFinishClick}
                      className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs"
                    >
                      Review & Finish <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* STAGE 3: INTERVIEW COMPLETION SUMMARY                                */}
        {/* =================================================================== */}
        {stage === "completed" && activeSession && (
          <div className="max-w-3xl mx-auto space-y-6 animate-fade-in text-xs">
            {/* Hero Summary Card */}
            <div className="p-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-6 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-50 border-4 border-emerald-500/20 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <span className="text-[11px] uppercase font-bold text-emerald-800 tracking-wider bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                  Interview Concluded & Evaluated
                </span>
                <h1 className="text-2xl font-bold text-slate-900 mt-2">
                  Overall Score: {activeSession.overallScore ?? 0}/100
                </h1>
                <p className="text-slate-500 mt-1 max-w-md mx-auto">
                  {activeSession.summaryFeedback ||
                    `Candidate completed ${activeSession.company} ${activeSession.jobRole} mock interview.`}
                </p>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left pt-2">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[11px]">Total Questions</span>
                  <span className="text-base font-bold text-slate-800">
                    {activeSession.questions.length}
                  </span>
                </div>
                <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100">
                  <span className="text-emerald-700 block text-[11px]">Answered</span>
                  <span className="text-base font-bold text-emerald-900">
                    {activeSession.answeredCount ??
                      activeSession.answers.filter((a) => !a.skipped && a.answer).length}
                  </span>
                </div>
                <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-100">
                  <span className="text-amber-700 block text-[11px]">Skipped</span>
                  <span className="text-base font-bold text-amber-900">
                    {activeSession.skippedCount ??
                      activeSession.answers.filter((a) => a.skipped).length}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[11px]">Duration</span>
                  <span className="text-base font-bold text-slate-800">
                    {Math.round((activeSession.durationSeconds || 900) / 60)} mins
                  </span>
                </div>
              </div>

              {/* Strengths & Improvement Areas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left pt-2">
                {activeSession.strengths && activeSession.strengths.length > 0 && (
                  <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2">
                    <span className="font-bold text-emerald-950 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Key Strengths Demonstrated
                    </span>
                    <ul className="list-disc list-inside text-emerald-800 space-y-1">
                      {activeSession.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeSession.improvements && activeSession.improvements.length > 0 && (
                  <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2">
                    <span className="font-bold text-amber-950 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" /> Areas for Targeted Practice
                    </span>
                    <ul className="list-disc list-inside text-amber-800 space-y-1">
                      {activeSession.improvements.map((im, i) => (
                        <li key={i}>{im}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-4 border-t border-slate-100">
                <Link
                  href={`/evaluation/${activeSession.id}`}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs"
                >
                  <Award className="w-4 h-4" /> View Full Diagnostic Report
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setStage("setup");
                    setActiveSession(null);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Practice Another Set
                </button>

                <Link
                  href="/history"
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <History className="w-3.5 h-3.5 text-slate-500" /> Interview History
                </Link>

                <Link
                  href="/dashboard"
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Dashboard
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* FINISH CONFIRMATION MODAL                                           */}
        {/* =================================================================== */}
        {showFinishConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-emerald-600" /> Confirm Session Submission
              </h3>

              <p className="text-slate-600 leading-relaxed">
                You have answered <strong>{answeredCount}</strong> of <strong>{questions.length}</strong> questions.
                {unansweredCount > 0 && ` There are ${unansweredCount} unanswered questions remaining.`}
                {skippedCount > 0 && ` ${skippedCount} question(s) were marked as skipped.`}
              </p>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-600">
                Are you ready to submit your answers for comprehensive multi-dimensional AI scoring?
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowFinishConfirmModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
                >
                  Keep Answering
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? "Evaluating..." : "Submit & Conclude"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* ABANDON CONFIRMATION MODAL                                          */}
        {/* =================================================================== */}
        {showAbandonConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
              <h3 className="text-base font-bold text-red-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600" /> Abandon Current Interview?
              </h3>

              <p className="text-slate-600 leading-relaxed">
                Abandoning will close this interview session and mark its status as abandoned. Any unsubmitted progress will be preserved in your interview history without affecting your average score.
              </p>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAbandonConfirmModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
                >
                  Resume Interview
                </button>
                <button
                  type="button"
                  onClick={handleAbandonInterview}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow-xs"
                >
                  Confirm Abandon
                </button>
              </div>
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
