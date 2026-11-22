"use client";

import React, { useState, useEffect, Suspense } from "react";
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
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AIOrb, AIOrbState } from "@/components/video-interview/AIOrb";
import { WebcamFeed } from "@/components/video-interview/WebcamFeed";
import { QuestionPanel } from "@/components/video-interview/QuestionPanel";
import { interviewService } from "@/lib/services/interviewService";
import { InterviewQuestion, InterviewSession } from "@/types";

function VideoInterviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlCompany = searchParams?.get("company");
  const urlRole = searchParams?.get("role");
  const urlDiff = (searchParams?.get("difficulty") || "medium") as 'easy' | 'medium' | 'hard';
  const urlSessionId = searchParams?.get("sessionId");

  // Active Session State
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [aiState, setAiState] = useState<AIOrbState>("idle");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState(900); // 15 mins
  const [showEndModal, setShowEndModal] = useState(false);
  const [interviewStarted, setInterviewStarted] = useState(false);

  // Initialize or fetch session
  useEffect(() => {
    let active: InterviewSession;

    if (urlSessionId) {
      const found = interviewService.getSessionById(urlSessionId);
      if (found) {
        active = found;
      } else {
        active = interviewService.createSession({
          company: urlCompany || "Google",
          jobRole: urlRole || "Software Development Engineer I (SDE-1)",
          interviewType: "technical",
          interactionMode: "video",
          difficulty: urlDiff,
        });
      }
    } else if (urlCompany || urlRole) {
      // User specifically clicked a company or role - check existing in-progress first to prevent duplicate creation on refresh (BUG-12)
      const targetCompany = urlCompany || "Google";
      const targetRole = urlRole || "Software Development Engineer I (SDE-1)";
      const existing = interviewService.getInProgressSession(targetCompany, targetRole, "video");
      active = existing || interviewService.createSession({
        company: targetCompany,
        jobRole: targetRole,
        interviewType: "technical",
        interactionMode: "video",
        difficulty: urlDiff,
      });
    } else {
      const existing = interviewService.getInProgressSession(undefined, undefined, "video");
      active = existing || interviewService.createSession({
        company: "Google",
        jobRole: "Software Development Engineer I (SDE-1)",
        interviewType: "technical",
        interactionMode: "video",
        difficulty: "medium",
      });
    }

    setSession(active);
    setCurrentQIndex(active.currentQuestionIndex || 0);
    setInterviewStarted(true);

    // Initial greeting sequence
    setAiState("speaking");
    const t = setTimeout(() => {
      setAiState("idle");
    }, 2800);

    return () => clearTimeout(t);
  }, [urlCompany, urlRole, urlDiff, urlSessionId]);

  // Countdown timer
  useEffect(() => {
    if (!interviewStarted) return;
    const timer = setInterval(() => {
      setTimeRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinishInterview();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [interviewStarted]);

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleNextQuestion = () => {
    if (!session) return;
    if (currentQIndex < session.questions.length - 1) {
      setCurrentQIndex((prev) => prev + 1);
      setAiState("speaking");
      setTimeout(() => setAiState("idle"), 2500);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQIndex > 0) {
      setCurrentQIndex((prev) => prev - 1);
    }
  };

  const handleSkipQuestion = async () => {
    if (!session) return;
    setIsSubmitting(true);
    await interviewService.submitAnswer(session.id, currentQIndex, "", 15);
    setIsSubmitting(false);

    if (currentQIndex < session.questions.length - 1) {
      setCurrentQIndex((prev) => prev + 1);
      setAiState("speaking");
      setTimeout(() => setAiState("idle"), 2500);
    } else {
      handleFinishInterview();
    }
  };

  const handleSubmitAnswer = async (answerText: string, timeSpent: number) => {
    if (!session) return;
    setIsSubmitting(true);
    setAiState("thinking");

    await interviewService.submitAnswer(session.id, currentQIndex, answerText, timeSpent);
    setIsSubmitting(false);

    if (currentQIndex < session.questions.length - 1) {
      setAiState("speaking");
      setCurrentQIndex((prev) => prev + 1);
      setTimeout(() => setAiState("idle"), 3000);
    } else {
      handleFinishInterview();
    }
  };

  const handleFinishInterview = () => {
    if (!session) return;
    const completedSession = interviewService.finishSession(session.id);
    router.push(`/evaluation/${completedSession.id}`);
  };

  if (!session) {
    return (
      <AppShell>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-3">
            <Sparkles className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-sm font-medium text-slate-600">Initializing MockMate AI Interview Room...</p>
          </div>
        </div>
      </AppShell>
    );
  }

  const currentQuestion: InterviewQuestion = session.questions[currentQIndex] || {
    id: "q_default",
    text: "Can you explain how you approach optimizing complex algorithms and managing state in production applications?",
    category: "technical",
    difficulty: "medium",
    tags: ["Algorithms", "State Management"],
  };

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Top Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              title="Return to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] uppercase font-bold tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/80">
                  AI Live Mock
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs font-semibold text-slate-600 capitalize">
                  {session.interviewType} Round
                </span>
              </div>
              <h1 className="text-base font-bold text-slate-900 mt-0.5">
                {session.company} — {session.jobRole}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Status indicator */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>Session In Progress</span>
            </div>

            {/* Timer */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-800">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{formatTimer(timeRemainingSeconds)}</span>
            </div>

            {/* End interview button */}
            <button
              type="button"
              onClick={() => setShowEndModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition-colors"
            >
              <AlertOctagon className="w-3.5 h-3.5" /> End Interview
            </button>
          </div>
        </div>

        {/* Main Stage: Candidate Camera & AI Interviewer Orb */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Candidate Webcam Feed */}
          <WebcamFeed
            isRecording={aiState === "listening"}
            recordingDuration={900 - timeRemainingSeconds}
          />

          {/* AI Interviewer Animated Orb */}
          <AIOrb
            state={aiState}
            interviewerName={`Elena (${session.company} Senior Interviewer)`}
            subtitle={
              aiState === "speaking"
                ? currentQuestion.text
                : undefined
            }
          />
        </div>

        {/* Bottom Question & Response Panel */}
        <QuestionPanel
          question={currentQuestion}
          questionIndex={currentQIndex}
          totalQuestions={session.questions.length}
          onPrevious={handlePreviousQuestion}
          onNext={handleNextQuestion}
          onSkip={handleSkipQuestion}
          onSubmitAnswer={handleSubmitAnswer}
          isSubmitting={isSubmitting}
          onSpeechStatusChange={(st) => setAiState(st)}
        />
      </div>

      {/* End Interview Confirmation Modal */}
      {showEndModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0 border border-red-200">
                <AlertOctagon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Conclude Interview?</h3>
                <p className="text-slate-500">Are you ready to submit your answers for evaluation?</p>
              </div>
            </div>

            <p className="text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
              Ending the interview will calculate your comprehensive score, assess relevance, accuracy, and communication structure, and present your detailed scorecard.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowEndModal(false)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors font-medium"
              >
                Continue Interview
              </button>
              <button
                type="button"
                onClick={handleFinishInterview}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs shadow-emerald-600/30 transition-all"
              >
                Yes, Generate Evaluation
              </button>
            </div>
          </div>
        </div>
      )}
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
              <p className="text-sm font-medium text-slate-600">Loading Interview Environment...</p>
            </div>
          </div>
        </AppShell>
      }
    >
      <VideoInterviewContent />
    </Suspense>
  );
}
