"use client";

import React, { useState, useEffect, useMemo, Suspense, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Video,
  Clock,
  AlertOctagon,
  Sparkles,
  ArrowLeft,
  ShieldAlert,
  HelpCircle,
  Radio,
  CheckCircle,
  CheckCircle2,
  Sliders,
  PlayCircle,
  XCircle,
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Award,
  History,
  RotateCcw,
  Volume2,
  VolumeX,
  Camera,
  CameraOff,
  Mic,
  MicOff,
  Bell,
  BellOff,
  ArrowRight,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AIOrb, AIOrbState } from "@/components/video-interview/AIOrb";
import { WebcamFeed } from "@/components/video-interview/WebcamFeed";
import { QuestionPanel } from "@/components/video-interview/QuestionPanel";
import { interviewService } from "@/lib/services/interviewService";
import { companyService } from "@/lib/services/companyService";
import { jobRoleService } from "@/lib/services/jobRoleService";
import { preparationPlanService } from "@/lib/services/preparationPlanService";
import { questionService } from "@/lib/services/questionService";
import { mediaPreferencesService } from "@/lib/services/mediaPreferencesService";
import { useAI } from "@/context/AIContext";
import { questionEngine } from "@/data/generators/questionEngine";
import { validateInterviewConfiguration } from "@/lib/validation";
import { InterviewQuestion, InterviewSession, Company, JobRole } from "@/types";

// ============================================================================
// AUDIO SYNTHESIS & SOUND EFFECTS (VID-010)
// ============================================================================
function playCompletionChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Harmonic arpeggiated chime: C5 (523.25Hz), E5 (659.25Hz), G5 (783.99Hz), C6 (1046.50Hz)
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      gain.gain.setValueAtTime(0, now + idx * 0.1);
      gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.1 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.7);
    });
  } catch (_) {
    // Non-blocking fallback if audio context blocked by browser autoplay policy
  }
}

function speakQuestionText(text: string, onStart?: () => void, onEnd?: () => void) {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    onStart?.();
    setTimeout(() => onEnd?.(), 2500);
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.lang = "en-US";
    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utterance);
  } catch (_) {
    onStart?.();
    setTimeout(() => onEnd?.(), 2500);
  }
}

// ============================================================================
// MAIN VIDEO INTERVIEW COMPONENT
// ============================================================================
function VideoInterviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Query Parameters
  const urlCompany = searchParams?.get("company");
  const urlRole = searchParams?.get("role");
  const urlCategory = searchParams?.get("category") as any;
  const urlDiff = searchParams?.get("difficulty") as any;
  const urlSessionId = searchParams?.get("sessionId");
  const urlPlanId = searchParams?.get("planId");
  const urlActivityId = searchParams?.get("activityId");
  const urlDayNumber = searchParams?.get("dayNumber");

  // Multi-Stage Workflow: setup -> interviewing -> completed
  const [stage, setStage] = useState<"setup" | "interviewing" | "completed">("setup");
  const [existingInProgressSession, setExistingInProgressSession] = useState<InterviewSession | null>(null);

  // Configuration Form State
  const [companiesList, setCompaniesList] = useState<Company[]>([]);
  const [availableRoles, setAvailableRoles] = useState<JobRole[]>([]);
  const [company, setCompany] = useState("Google");
  const [jobRole, setJobRole] = useState("Software Development Engineer I (SDE-1)");
  const [interviewType, setInterviewType] = useState<"technical" | "hr" | "behavioral" | "mixed">("technical");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [experienceLevel, setExperienceLevel] = useState("Entry Level / Campus Grad");
  const [count, setCount] = useState(3);
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [skillsOrTopics, setSkillsOrTopics] = useState("Data Structures & Algorithms, System Architecture");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isStarting, setIsStarting] = useState(false);

  // Device & AV Controls (User-Scoped Persistence)
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [completionSoundEnabled, setCompletionSoundEnabled] = useState(true);
  const [deviceTested, setDeviceTested] = useState(false);
  const [deviceError, setDeviceError] = useState<string | null>(null);

  // Active Interview Session State
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [skippedIds, setSkippedIds] = useState<Record<string, boolean>>({});
  const [aiState, setAiState] = useState<AIOrbState>("idle");
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState(900);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Preference Handlers
  const handleToggleCameraPref = (val?: boolean) => {
    const next = val !== undefined ? val : !cameraEnabled;
    setCameraEnabled(next);
    mediaPreferencesService.savePreferences({ cameraEnabled: next });
  };

  const handleToggleMicPref = (val?: boolean) => {
    const next = val !== undefined ? val : !micEnabled;
    setMicEnabled(next);
    mediaPreferencesService.savePreferences({ microphoneEnabled: next });
  };

  const handleToggleSoundPref = (val?: boolean) => {
    const next = val !== undefined ? val : !soundEnabled;
    setSoundEnabled(next);
    mediaPreferencesService.savePreferences({ speechSynthesisEnabled: next });
  };

  const handleToggleCompletionSoundPref = (val?: boolean) => {
    const next = val !== undefined ? val : !completionSoundEnabled;
    setCompletionSoundEnabled(next);
    mediaPreferencesService.savePreferences({ completionSoundEnabled: next });
  };

  // Modals
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [showAbandonModal, setShowAbandonModal] = useState(false);

  // Global AI capability mode derived automatically from centralized AIContext
  const { aiMode } = useAI();

  // Initialize companies, roles, and session restoration (VID-009)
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
    if (urlDiff) {
      setDifficulty(urlDiff);
    }

    // Restore specific session via URL parameter (VID-009)
    if (urlSessionId) {
      const target = interviewService.getSessionById(urlSessionId);
      if (target) {
        if (target.status === "completed") {
          setSession(target);
          setStage("completed");
          return;
        } else if (target.questions && target.questions.length > 0) {
          restoreSession(target);
          return;
        }
      }
    }

    // Check for any currently active in-progress video session
    const inProgress = interviewService.getInProgressSession(undefined, undefined, "video");
    if (inProgress && inProgress.questions && inProgress.questions.length > 0) {
      setExistingInProgressSession(inProgress);
    }

    // Load persisted user-scoped media preferences
    const prefs = mediaPreferencesService.getPreferences();
    setCameraEnabled(prefs.cameraEnabled);
    setMicEnabled(prefs.microphoneEnabled);
    setSoundEnabled(prefs.speechSynthesisEnabled);
    setCompletionSoundEnabled(prefs.completionSoundEnabled);
  }, [urlCompany, urlRole, urlCategory, urlDiff, urlSessionId]);

  const restoreSession = (sess: InterviewSession) => {
    setSession(sess);
    setQuestions(sess.questions);
    setCompany(sess.company);
    setJobRole(sess.jobRole);
    setInterviewType((sess.interviewType as any) || "technical");
    setDifficulty(sess.difficulty as any);
    setCurrentQIndex(sess.currentQuestionIndex || 0);

    const existingAnswers: Record<string, string> = {};
    const existingSkipped: Record<string, boolean> = {};

    sess.answers?.forEach((ans) => {
      if (ans.skipped) {
        existingSkipped[ans.questionId] = true;
      } else if (ans.answer) {
        existingAnswers[ans.questionId] = ans.answer;
      }
    });

    setAnswers(existingAnswers);
    setSkippedIds(existingSkipped);

    const remaining = interviewService.getRemainingTimeSeconds(sess);
    setTimeRemainingSeconds(remaining);
    setStage("interviewing");

    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/video-interview?sessionId=${sess.id}`);
    }

    // Trigger initial question announcement
    if (soundEnabled && sess.questions[sess.currentQuestionIndex || 0]) {
      setTimeout(() => {
        speakQuestionText(
          sess.questions[sess.currentQuestionIndex || 0].text,
          () => setAiState("speaking"),
          () => setAiState("idle")
        );
      }, 800);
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

  // Timestamp-derived countdown timer (Section 6, VID-004)
  useEffect(() => {
    if (stage !== "interviewing" || !session) return;

    const timer = setInterval(() => {
      const remaining = interviewService.getRemainingTimeSeconds(session);
      setTimeRemainingSeconds(remaining);

      if (remaining <= 0) {
        clearInterval(timer);
        handleAutoFinishOnTimeout();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [stage, session]);

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Start Video Interview
  const handleStartInterview = (e?: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();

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

    if (isStarting) return;
    setIsStarting(true);

    try {
      let questionsToUse: InterviewQuestion[] = [];

      // Link to preparation plan questions if originating from plan activity (Section 3)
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
          interviewType: interviewType === "mixed" ? "technical" : interviewType,
          difficulty,
          experienceLevel,
          count,
        });
        questionsToUse = generated.length > 0 ? generated : questionService.getQuestions().slice(0, count);
      }

      const newSession = interviewService.createSession({
        company,
        jobRole,
        interviewType,
        interactionMode: "video",
        difficulty,
        durationMinutes,
        count: questionsToUse.length,
        experienceLevel,
        skillsOrTopics,
        questions: questionsToUse,
        planId: urlPlanId || undefined,
        activityId: urlActivityId || undefined,
      });

      restoreSession(newSession);
    } finally {
      setIsStarting(false);
    }
  };

  const handleAnswerChange = (text: string) => {
    if (!questions[currentQIndex]) return;
    const qId = questions[currentQIndex].id;
    setAnswers((prev) => ({ ...prev, [qId]: text }));
    if (skippedIds[qId]) {
      setSkippedIds((prev) => ({ ...prev, [qId]: false }));
    }
  };

  const handleNext = async () => {
    if (!questions[currentQIndex] || !session) return;
    const qId = questions[currentQIndex].id;
    const currentAnswer = (answers[qId] || "").trim();

    // Persist answer immediately (VID-003)
    await interviewService.submitAnswer(session.id, currentQIndex, currentAnswer, 30);

    if (currentQIndex < questions.length - 1) {
      const nextIdx = currentQIndex + 1;
      setCurrentQIndex(nextIdx);
      session.currentQuestionIndex = nextIdx;
      interviewService.setCurrentQuestionIndex(session.id, nextIdx);

      if (soundEnabled && questions[nextIdx]) {
        speakQuestionText(
          questions[nextIdx].text,
          () => setAiState("speaking"),
          () => setAiState("idle")
        );
      }
    }
  };

  const handlePrevious = () => {
    if (currentQIndex > 0 && session) {
      const prevIdx = currentQIndex - 1;
      setCurrentQIndex(prevIdx);
      session.currentQuestionIndex = prevIdx;
      interviewService.setCurrentQuestionIndex(session.id, prevIdx);

      if (soundEnabled && questions[prevIdx]) {
        speakQuestionText(
          questions[prevIdx].text,
          () => setAiState("speaking"),
          () => setAiState("idle")
        );
      }
    }
  };

  const handleSkipQuestion = async () => {
    if (!questions[currentQIndex] || !session) return;
    const qId = questions[currentQIndex].id;
    setSkippedIds((prev) => ({ ...prev, [qId]: true }));
    setAnswers((prev) => ({ ...prev, [qId]: "" }));

    interviewService.skipQuestion(session.id, currentQIndex);
    const updated = interviewService.getSessionById(session.id);
    if (updated) {
      setSession(updated);
    }

    if (currentQIndex < questions.length - 1) {
      const nextIdx = currentQIndex + 1;
      setCurrentQIndex(nextIdx);
      if (updated) {
        updated.currentQuestionIndex = nextIdx;
      }
      interviewService.setCurrentQuestionIndex(session.id, nextIdx);

      if (soundEnabled && questions[nextIdx]) {
        speakQuestionText(
          questions[nextIdx].text,
          () => setAiState("speaking"),
          () => setAiState("idle")
        );
      }
    } else {
      setShowFinishModal(true);
    }
  };

  const handleSubmitFromPanel = async (answerText: string, timeSpent: number) => {
    if (!questions[currentQIndex] || !session) return;
    const qId = questions[currentQIndex].id;
    setAnswers((prev) => ({ ...prev, [qId]: answerText }));
    if (skippedIds[qId]) {
      setSkippedIds((prev) => ({ ...prev, [qId]: false }));
    }

    setIsSubmitting(true);
    setAiState("thinking");
    try {
      await interviewService.submitAnswer(session.id, currentQIndex, answerText, timeSpent);

      if (currentQIndex < questions.length - 1) {
        const nextIdx = currentQIndex + 1;
        setCurrentQIndex(nextIdx);
        session.currentQuestionIndex = nextIdx;
        interviewService.setCurrentQuestionIndex(session.id, nextIdx);

        if (soundEnabled && questions[nextIdx]) {
          speakQuestionText(
            questions[nextIdx].text,
            () => setAiState("speaking"),
            () => setAiState("idle")
          );
        } else {
          setAiState("idle");
        }
      } else {
        setShowFinishModal(true);
        setAiState("idle");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReviewAndFinishClick = async () => {
    if (!questions[currentQIndex] || !session) return;
    const qId = questions[currentQIndex].id;
    const currentAnswer = (answers[qId] || "").trim();
    if (currentAnswer) {
      await interviewService.submitAnswer(session.id, currentQIndex, currentAnswer, 30);
    }
    setShowFinishModal(true);
  };

  const submitAllPendingAnswers = async () => {
    if (!session) return;
    const latestSession = interviewService.getSessionById(session.id) || session;
    for (let idx = 0; idx < questions.length; idx++) {
      const q = questions[idx];
      const isSkipped = Boolean(skippedIds[q.id]);
      const ansText = isSkipped ? "" : (answers[q.id] || "").trim();
      const effectivelySkipped = isSkipped || !ansText;

      const existingAns = latestSession.answers?.find((a) => a.questionId === q.id);
      if (effectivelySkipped) {
        if (existingAns && (existingAns.skipped || existingAns.status === "SKIPPED") && existingAns.score == null) {
          continue;
        }
        interviewService.skipQuestion(session.id, idx);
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
      await interviewService.submitAnswer(session.id, idx, ansText, 25);
    }
  };

  const handleFinishSession = async () => {
    if (!session) return;
    setIsSubmitting(true);
    try {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      await submitAllPendingAnswers();
      const finished = interviewService.finishSession(session.id);
      setSession(finished);
      setExistingInProgressSession(null);
      setShowFinishModal(false);

      if (completionSoundEnabled) {
        playCompletionChime();
      }

      setStage("completed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAutoFinishOnTimeout = async () => {
    if (!session) return;
    await submitAllPendingAnswers();
    const finished = interviewService.finishSession(session.id);
    setSession(finished);
    if (soundEnabled) {
      playCompletionChime();
    }
    setStage("completed");
  };

  const handleAbandonInterview = () => {
    if (!session) return;
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    interviewService.abandonSession(session.id);
    setSession(null);
    setExistingInProgressSession(null);
    setShowAbandonModal(false);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/video-interview");
    }
    setStage("setup");
  };

  // Replay question prompt audio
  const handleReplayQuestionAudio = () => {
    if (!questions[currentQIndex]) return;
    speakQuestionText(
      questions[currentQIndex].text,
      () => setAiState("speaking"),
      () => setAiState("idle")
    );
  };

  // Answer statistics for modal & summary
  const answeredCount = useMemo(() => {
    return questions.filter((q) => Boolean(answers[q.id]?.trim()) && !skippedIds[q.id]).length;
  }, [questions, answers, skippedIds]);

  const skippedCount = useMemo(() => {
    return questions.filter((q) => Boolean(skippedIds[q.id])).length;
  }, [questions, skippedIds]);

  const unansweredCount = useMemo(() => {
    return questions.length - answeredCount - skippedCount;
  }, [questions.length, answeredCount, skippedCount]);

  const currentQ = questions[currentQIndex];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* =================================================================== */}
        {/* STAGE 1: CONFIGURATION & DEVICE SETUP                                */}
        {/* =================================================================== */}
        {stage === "setup" && (
          <div className="max-w-3xl mx-auto space-y-6 animate-fade-in text-xs">
            {/* Header Card */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-2 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto border border-emerald-200">
                <Video className="w-6 h-6" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900">
                AI Video Mock Interview Room
              </h1>
              <p className="text-xs md:text-sm text-slate-500 max-w-md mx-auto">
                Simulate authentic video interviews with real-time AI speech synthesis, live webcam feed, speech-to-text response capture, and instant multi-dimensional evaluation.
              </p>
            </div>

            {/* In-Progress Session Resume Alert Card (VID-009) */}
            {existingInProgressSession && (
              <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3 animate-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse" />
                    <span className="font-bold text-emerald-950 text-sm">
                      Active Video Interview In Progress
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
                    <PlayCircle className="w-4 h-4" /> Resume Video Interview
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      interviewService.abandonSession(existingInProgressSession.id);
                      setExistingInProgressSession(null);
                      if (typeof window !== "undefined") {
                        window.history.replaceState(null, "", "/video-interview");
                      }
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl font-semibold transition-colors"
                  >
                    <XCircle className="w-3.5 h-3.5 text-slate-500" /> Abandon & Start New
                  </button>
                </div>
              </div>
            )}

            {/* Pre-Interview Device Setup & Privacy Notice (Section 4.B, VID-001) */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Camera className="w-4 h-4 text-emerald-600" /> Camera & Microphone Setup Check
                </h2>
                <span className="text-[11px] text-slate-400 font-medium">Privacy Protected</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 text-slate-600 space-y-1">
                <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-emerald-600" /> Client-Side Device Processing
                </p>
                <p className="leading-relaxed text-[11px]">
                  MockMate uses your camera and microphone inside your browser to simulate authentic video interview conditions. Video streams are processed locally and are never stored or transmitted to external servers without your explicit action.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between">
                  <span className="font-medium text-slate-700 flex items-center gap-1.5">
                    {cameraEnabled ? <Camera className="w-4 h-4 text-emerald-600" /> : <CameraOff className="w-4 h-4 text-slate-400" />}
                    Camera
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleCameraPref()}
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md border transition-colors ${cameraEnabled
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-slate-100 text-slate-600 border-slate-300"
                      }`}
                  >
                    {cameraEnabled ? "Active" : "Muted"}
                  </button>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between">
                  <span className="font-medium text-slate-700 flex items-center gap-1.5">
                    {micEnabled ? <Mic className="w-4 h-4 text-emerald-600" /> : <MicOff className="w-4 h-4 text-slate-400" />}
                    Microphone
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleMicPref()}
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md border transition-colors ${micEnabled
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-slate-100 text-slate-600 border-slate-300"
                      }`}
                  >
                    {micEnabled ? "Unmuted" : "Muted"}
                  </button>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between">
                  <span className="font-medium text-slate-700 flex items-center gap-1.5">
                    {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
                    AI Speech
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleSoundPref()}
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md border transition-colors ${soundEnabled
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-slate-100 text-slate-600 border-slate-300"
                      }`}
                  >
                    {soundEnabled ? "Enabled" : "Muted"}
                  </button>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between">
                  <span className="font-medium text-slate-700 flex items-center gap-1.5">
                    {completionSoundEnabled ? <Bell className="w-4 h-4 text-emerald-600" /> : <BellOff className="w-4 h-4 text-slate-400" />}
                    Chime
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleCompletionSoundPref()}
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md border transition-colors ${completionSoundEnabled
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-slate-100 text-slate-600 border-slate-300"
                      }`}
                  >
                    {completionSoundEnabled ? "Enabled" : "Muted"}
                  </button>
                </div>
              </div>
            </div>

            {/* Configuration Form (Section 3) */}
            <form
              onSubmit={handleStartInterview}
              className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4"
            >
              <h2 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-600" /> Configure Video Interview Session
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {/* Target Company */}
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

                {/* Target Job Role */}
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
                      placeholder="e.g. Software Engineer"
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  )}
                  {fieldErrors.jobRole && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1">{fieldErrors.jobRole}</p>
                  )}
                </div>

                {/* Interview Type */}
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Interview Type</label>
                  <select
                    value={interviewType}
                    onChange={(e) => setInterviewType(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="technical">Technical Round</option>
                    <option value="hr">HR & Culture Fit</option>
                    <option value="behavioral">Behavioral (STAR Method)</option>
                    <option value="mixed">Mixed Comprehensive Round</option>
                  </select>
                </div>

                {/* Difficulty Level */}
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Difficulty Level</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="easy">Easy (Foundational)</option>
                    <option value="medium">Medium (Standard Industry)</option>
                    <option value="hard">Hard (Senior / Edge-cases)</option>
                  </select>
                </div>

                {/* Question Count (1-10) */}
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Question Count</label>
                  <select
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    {[1, 2, 3, 5, 7, 10].map((n) => (
                      <option key={n} value={n}>
                        {n} Questions
                      </option>
                    ))}
                  </select>
                </div>

                {/* Session Duration (5-90 mins) */}
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Duration Boundary</label>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value={10}>10 Minutes (Quick Mock)</option>
                    <option value={15}>15 Minutes (Standard 3Q)</option>
                    <option value={30}>30 Minutes (In-Depth)</option>
                    <option value={45}>45 Minutes (Full Round)</option>
                  </select>
                </div>
              </div>

              {/* Topics / Skills focus */}
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Focus Topics / Skills (Optional)
                </label>
                <input
                  type="text"
                  value={skillsOrTopics}
                  onChange={(e) => setSkillsOrTopics(e.target.value)}
                  placeholder="e.g. System Design, Algorithms, Java, Leadership Principles"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <Link
                  href="/dashboard"
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold transition-colors"
                >
                  Return to Dashboard
                </Link>

                <button
                  type="submit"
                  disabled={isStarting}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all shadow-xs disabled:opacity-50"
                >
                  {isStarting ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-spin" /> Initializing Video Room...
                    </>
                  ) : (
                    <>
                      <Video className="w-4 h-4" /> Enter Video Interview Room
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* =================================================================== */}
        {/* STAGE 2: ACTIVE VIDEO INTERVIEW ROOM                                */}
        {/* =================================================================== */}
        {stage === "interviewing" && session && questions.length > 0 && (
          <div className="space-y-4 animate-fade-in text-xs">
            {/* Top Session Ribbon */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-center gap-3">
                <Link
                  href="/dashboard"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowAbandonModal(true);
                  }}
                  className="flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  title="Return to Dashboard"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Link>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      {session.company} • {session.interviewType.toUpperCase()} ROUND
                    </span>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      {session.difficulty}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-1">{session.jobRole}</h3>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Audio voice toggle */}
                <button
                  type="button"
                  onClick={() => handleToggleSoundPref()}
                  title={soundEnabled ? "Mute AI Speech Audio" : "Enable AI Speech Audio"}
                  className={`p-2 rounded-xl border text-xs font-semibold transition-colors ${soundEnabled
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-slate-100 text-slate-500 border-slate-200"
                    }`}
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>

                {/* Countdown Timer (VID-004) */}
                <div
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono font-bold ${timeRemainingSeconds <= 120
                    ? "bg-red-50 text-red-700 border-red-300 animate-pulse"
                    : "bg-slate-50 text-slate-800 border-slate-200"
                    }`}
                >
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{formatTimer(timeRemainingSeconds)}</span>
                </div>

                {/* End Interview Action */}
                <button
                  type="button"
                  onClick={() => setShowFinishModal(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-semibold transition-colors"
                >
                  <AlertOctagon className="w-3.5 h-3.5" /> End Interview
                </button>
              </div>
            </div>

            {/* Main Stage Grid: Webcam & AI Avatar */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Candidate Webcam Feed with Controls (VID-001, VID-006, VID-007) */}
              <WebcamFeed
                isRecording={aiState === "listening"}
                recordingDuration={900 - timeRemainingSeconds}
                cameraEnabled={cameraEnabled}
                micEnabled={micEnabled}
                onCameraToggle={(enabled) => handleToggleCameraPref(enabled)}
                onMicToggle={(enabled) => handleToggleMicPref(enabled)}
                onPermissionStatusChange={(status) => {
                  setDeviceTested(true);
                  setDeviceError(status.error);
                }}
              />

              {/* AI Interviewer Avatar & Honest Mode (VID-002) */}
              <AIOrb
                state={aiState}
                interviewerName={`Elena (${session.company} Senior Interviewer)`}
                subtitle={aiState === "speaking" ? currentQ?.text : undefined}
                aiMode={aiMode}
                onReplayAudio={handleReplayQuestionAudio}
              />
            </div>

            {/* Bottom Question & Live Response Panel (VID-003, VID-009) */}
            {currentQ && (
              <QuestionPanel
                question={currentQ}
                questionIndex={currentQIndex}
                totalQuestions={questions.length}
                initialAnswer={answers[currentQ.id] || ""}
                isSkipped={Boolean(skippedIds[currentQ.id])}
                onAnswerChange={handleAnswerChange}
                onPrevious={handlePrevious}
                onNext={handleNext}
                onSkip={handleSkipQuestion}
                onSubmitAnswer={handleSubmitFromPanel}
                isSubmitting={isSubmitting}
                onSpeechStatusChange={(st) => setAiState(st)}
                onReplayAudio={handleReplayQuestionAudio}
              />
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* STAGE 3: INTERVIEW COMPLETION SUMMARY (VID-010)                      */}
        {/* =================================================================== */}
        {stage === "completed" && session && (
          <div className="max-w-3xl mx-auto space-y-6 animate-fade-in text-xs">
            {/* Hero Summary Card */}
            <div className="p-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-6 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-50 border-4 border-emerald-500/20 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <span className="text-[11px] uppercase font-bold text-emerald-800 tracking-wider bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                  Video Interview Concluded & Evaluated
                </span>
                <h1 className="text-2xl font-bold text-slate-900 mt-2">
                  Overall Score: {session.overallScore ?? 0}/100
                </h1>
                <p className="text-slate-500 mt-1 max-w-md mx-auto">
                  {session.summaryFeedback ||
                    `Candidate concluded ${session.company} ${session.jobRole} AI video mock interview.`}
                </p>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left pt-2">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[11px]">Total Questions</span>
                  <span className="text-base font-bold text-slate-800">{session.questions.length}</span>
                </div>
                <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100">
                  <span className="text-emerald-700 block text-[11px]">Answered</span>
                  <span className="text-base font-bold text-emerald-900">
                    {session.answeredCount ?? session.answers.filter((a) => !a.skipped && a.answer).length}
                  </span>
                </div>
                <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-100">
                  <span className="text-amber-700 block text-[11px]">Skipped</span>
                  <span className="text-base font-bold text-amber-900">
                    {session.skippedCount ?? session.answers.filter((a) => a.skipped).length}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[11px]">Duration</span>
                  <span className="text-base font-bold text-slate-800">
                    {Math.round((session.durationSeconds || 900) / 60)} mins
                  </span>
                </div>
              </div>

              {/* Strengths & Improvement Areas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left pt-2">
                {session.strengths && session.strengths.length > 0 && (
                  <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2">
                    <span className="font-bold text-emerald-950 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Key Strengths Demonstrated
                    </span>
                    <ul className="list-disc list-inside text-emerald-800 space-y-1">
                      {session.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {session.improvements && session.improvements.length > 0 && (
                  <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2">
                    <span className="font-bold text-amber-950 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" /> Areas for Targeted Practice
                    </span>
                    <ul className="list-disc list-inside text-amber-800 space-y-1">
                      {session.improvements.map((im, i) => (
                        <li key={i}>{im}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-4 border-t border-slate-100">
                <Link
                  href={`/evaluation/${session.id}`}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all shadow-xs"
                >
                  <Award className="w-4 h-4" /> View Full Diagnostic Report
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setSession(null);
                    setExistingInProgressSession(null);
                    if (typeof window !== "undefined") {
                      window.history.replaceState(null, "", "/video-interview");
                    }
                    setStage("setup");
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold transition-colors"
                >
                  <RotateCcw className="w-4 h-4" /> Retry Video Interview
                </button>

                <Link
                  href="/history"
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold transition-colors"
                >
                  <History className="w-4 h-4" /> Interview History
                </Link>

                <Link
                  href="/dashboard"
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold transition-colors"
                >
                  Dashboard
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* MODAL 1: FINISH CONFIRMATION                                        */}
        {/* =================================================================== */}
        {showFinishModal && (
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
                Are you ready to submit your video interview answers for comprehensive AI evaluation?
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowFinishModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
                >
                  Keep Answering
                </button>
                <button
                  type="button"
                  onClick={handleFinishSession}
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
        {/* MODAL 2: ABANDON CONFIRMATION                                       */}
        {/* =================================================================== */}
        {showAbandonModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
              <h3 className="text-base font-bold text-red-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600" /> Abandon Video Interview?
              </h3>

              <p className="text-slate-600 leading-relaxed">
                Abandoning will close this active video session and mark its status as abandoned. Any unsubmitted progress will be saved in your interview history without affecting your average score benchmark.
              </p>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAbandonModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
                >
                  Keep Practicing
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

export default function VideoInterviewPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="flex flex-col items-center gap-3">
              <Sparkles className="w-8 h-8 text-emerald-600 animate-spin" />
              <p className="text-sm font-medium text-slate-600">Loading AI Video Interview Room...</p>
            </div>
          </div>
        </AppShell>
      }
    >
      <VideoInterviewContent />
    </Suspense>
  );
}
