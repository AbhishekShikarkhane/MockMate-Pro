"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarCheck2,
  CheckCircle2,
  Circle,
  Clock,
  PlayCircle,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Video,
  AlertCircle,
  HelpCircle,
  Save,
  RotateCcw,
  Sparkles,
  BookOpen,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { preparationPlanService } from "@/lib/services/preparationPlanService";
import { interviewService } from "@/lib/services/interviewService";
import { PreparationPlan, PlanActivity, InterviewQuestion, ActivityAnswer } from "@/types";

interface PageProps {
  params: Promise<{ id: string; activityId: string }>;
}

export default function ActivityRunnerPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const planId = resolvedParams.id;
  const activityId = resolvedParams.activityId;
  const router = useRouter();

  const [plan, setPlan] = useState<PreparationPlan | null>(null);
  const [activity, setActivity] = useState<PlanActivity | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [currentQIdx, setCurrentQIdx] = useState<number>(0);
  const [currentAnswerText, setCurrentAnswerText] = useState<string>("");
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const data = preparationPlanService.getActivity(planId, activityId);
    if (data) {
      setPlan(data.plan);
      setActivity(data.activity);

      // Load answer for current question if previously saved
      const q = data.activity.questions?.[0];
      if (q && data.activity.answers?.[q.id]) {
        setCurrentAnswerText(data.activity.answers[q.id].answer || "");
      }
    }
    setLoading(false);
  }, [planId, activityId]);

  if (loading) {
    return (
      <AppShell>
        <div className="max-w-3xl mx-auto p-12 text-center text-xs text-slate-500 space-y-3">
          <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-semibold text-slate-700">Loading activity and questions...</p>
        </div>
      </AppShell>
    );
  }

  if (!plan || !activity) {
    return (
      <AppShell>
        <div className="max-w-3xl mx-auto p-12 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-base font-bold text-slate-800">Activity Not Found</h2>
          <p className="text-xs text-slate-500">
            This preparation activity could not be found or has been removed.
          </p>
          <div className="pt-2">
            <Link
              href={`/preparation-plans/${planId}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
            >
              Back to Plan Roadmap
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const questions: InterviewQuestion[] = activity.questions || [];
  const currentQuestion = questions[currentQIdx];
  const answersMap: Record<string, ActivityAnswer> = activity.answers || {};

  // Metrics
  const answeredCount = questions.filter(
    (q) => answersMap[q.id] && !answersMap[q.id].skipped && answersMap[q.id].answer.trim().length > 0
  ).length;
  const skippedCount = questions.filter((q) => answersMap[q.id]?.skipped).length;
  const remainingCount = Math.max(0, questions.length - answeredCount - skippedCount);

  const handleSelectQuestion = (idx: number) => {
    // Autosave current question before moving
    if (currentQuestion && currentAnswerText.trim().length > 0) {
      preparationPlanService.saveActivityAnswer(plan.id, activity.id, currentQuestion.id, currentAnswerText, false);
    }
    setCurrentQIdx(idx);
    const targetQ = questions[idx];
    if (targetQ && answersMap[targetQ.id]) {
      setCurrentAnswerText(answersMap[targetQ.id].answer || "");
    } else {
      setCurrentAnswerText("");
    }
  };

  const handleSaveAnswer = () => {
    if (!currentQuestion) return;
    const res = preparationPlanService.saveActivityAnswer(
      plan.id,
      activity.id,
      currentQuestion.id,
      currentAnswerText,
      false
    );
    if (res) {
      setActivity({ ...res.activity });
      setSaveSuccessMsg("Answer saved successfully!");
      setTimeout(() => setSaveSuccessMsg(null), 2500);
    }
  };

  const handleSkipQuestion = () => {
    if (!currentQuestion) return;
    const res = preparationPlanService.saveActivityAnswer(
      plan.id,
      activity.id,
      currentQuestion.id,
      "",
      true
    );
    if (res) {
      setActivity({ ...res.activity });
      setCurrentAnswerText("");
      setSaveSuccessMsg("Question marked as skipped.");
      setTimeout(() => setSaveSuccessMsg(null), 2500);

      // Advance to next question if available
      if (currentQIdx < questions.length - 1) {
        handleSelectQuestion(currentQIdx + 1);
      }
    }
  };

  const handleCompleteActivity = () => {
    setIsSubmitting(true);
    // Save current answer first if present
    if (currentQuestion && currentAnswerText.trim().length > 0) {
      preparationPlanService.saveActivityAnswer(plan.id, activity.id, currentQuestion.id, currentAnswerText, false);
    }

    const updated = preparationPlanService.completeActivity(plan.id, activity.id);
    if (updated) {
      router.push(`/preparation-plans/${plan.id}`);
    } else {
      setIsSubmitting(false);
    }
  };

  const handleLaunchMockSession = () => {
    const session = interviewService.createSession({
      company: plan.targetCompany,
      jobRole: plan.jobRole,
      interviewType: "mock",
      interactionMode: "video",
      difficulty: plan.difficulty === "Beginner" ? "easy" : plan.difficulty === "Intensive" ? "hard" : "medium",
      questions,
      planId: plan.id,
      activityId: activity.id,
    });
    router.push(`/video-interview?sessionId=${session.id}`);
  };

  const currentQAnswer = currentQuestion ? answersMap[currentQuestion.id] : undefined;
  const isCurrentAnswered = currentQAnswer && !currentQAnswer.skipped && currentQAnswer.answer.trim().length > 0;
  const isCurrentSkipped = currentQAnswer?.skipped;

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation & Header */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href={`/preparation-plans/${plan.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to {plan.targetCompany} Roadmap
          </Link>

          <span
            className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
              activity.completed
                ? "bg-emerald-100 text-emerald-800"
                : activity.skipped
                ? "bg-amber-100 text-amber-800"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {activity.completed ? "Activity Completed ✓" : activity.skipped ? "Activity Skipped" : "Activity In Progress"}
          </span>
        </div>

        {/* Activity Banner */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200/60">
                Day {activity.dayNumber} Focus
              </span>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {activity.category}
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" /> {activity.estimatedDuration} mins
              </span>
            </div>

            {activity.category === "mock-interview" && (
              <button
                type="button"
                onClick={handleLaunchMockSession}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs"
              >
                <Video className="w-3.5 h-3.5" /> Launch AI Video Mock
              </button>
            )}
          </div>

          <h1 className="text-xl font-bold text-slate-900">{activity.title}</h1>
          <p className="text-xs text-slate-600 leading-relaxed">{activity.description}</p>

          {/* 4 Question Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 block text-[11px]">Total Assigned</span>
              <span className="text-base font-bold text-slate-900">{questions.length} Questions</span>
            </div>
            <div className="p-2.5 bg-emerald-50/50 rounded-xl border border-emerald-200/50">
              <span className="text-emerald-700 block text-[11px]">Answered</span>
              <span className="text-base font-bold text-emerald-800">{answeredCount} Submitted</span>
            </div>
            <div className="p-2.5 bg-amber-50/50 rounded-xl border border-amber-200/50">
              <span className="text-amber-700 block text-[11px]">Skipped</span>
              <span className="text-base font-bold text-amber-800">{skippedCount} Skipped</span>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 block text-[11px]">Remaining</span>
              <span className="text-base font-bold text-slate-700">{remainingCount} Left</span>
            </div>
          </div>
        </div>

        {saveSuccessMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {saveSuccessMsg}
          </div>
        )}

        {/* Question Stepper & Interactive Answer Workspace */}
        {questions.length > 0 ? (
          <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-5">
            {/* Stepper Pills */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {questions.map((q, idx) => {
                  const ans = answersMap[q.id];
                  const answered = ans && !ans.skipped && ans.answer.trim().length > 0;
                  const skipped = ans?.skipped;
                  const isCurrent = idx === currentQIdx;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => handleSelectQuestion(idx)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all border ${
                        isCurrent
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                          : answered
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : skipped
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <span>Q{idx + 1}</span>
                      {answered && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                      {skipped && <span className="text-[9px] font-bold text-amber-700">SKIP</span>}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs text-slate-400 font-medium shrink-0">
                Question {currentQIdx + 1} of {questions.length}
              </span>
            </div>

            {/* Current Question Prompt */}
            {currentQuestion && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      {currentQuestion.category}
                    </span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs font-medium text-emerald-700 capitalize">
                      {currentQuestion.difficulty} Difficulty
                    </span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs text-slate-500">
                      Time Estimate: {currentQuestion.timeEstimate ? Math.round(currentQuestion.timeEstimate / 60) : 3} mins
                    </span>
                  </div>

                  <p className="text-base font-semibold text-slate-900 leading-relaxed">
                    {currentQuestion.text}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {currentQuestion.tags?.map((t, idx) => (
                      <span key={idx} className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md font-mono">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Candidate Answer Workspace */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-slate-700">
                      Your Solution / Answer Notes:
                    </label>
                    <span className="text-slate-400">
                      Word Count: {currentAnswerText.trim() ? currentAnswerText.trim().split(/\s+/).length : 0} words
                    </span>
                  </div>

                  <textarea
                    rows={7}
                    value={currentAnswerText}
                    onChange={(e) => setCurrentAnswerText(e.target.value)}
                    placeholder="Structure your answer clearly: state the algorithmic thesis, time and space complexity, boundary edge cases, and architectural tradeoffs..."
                    className="w-full p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-sans leading-relaxed"
                  />

                  {currentQuestion.expectedAnswer && (
                    <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200/60 text-xs text-emerald-950 space-y-1">
                      <span className="font-bold block text-emerald-900 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Syllabus Key Concepts Expected:
                      </span>
                      <p className="text-emerald-900/80 leading-relaxed">
                        {currentQuestion.expectedAnswer}
                      </p>
                    </div>
                  )}
                </div>

                {/* Question Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentQIdx === 0}
                      onClick={() => handleSelectQuestion(currentQIdx - 1)}
                      className="flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold disabled:opacity-40 transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" /> Previous
                    </button>

                    <button
                      type="button"
                      disabled={currentQIdx === questions.length - 1}
                      onClick={() => handleSelectQuestion(currentQIdx + 1)}
                      className="flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold disabled:opacity-40 transition-colors"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSkipQuestion}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-colors"
                    >
                      <SkipForward className="w-3.5 h-3.5" /> Skip Question
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveAnswer}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs"
                    >
                      <Save className="w-3.5 h-3.5" /> Save Answer
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
            No questions assigned to this activity.
          </div>
        )}

        {/* Complete Activity Action Bar */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Finished Practicing This Activity?</h3>
            <p className="text-xs text-slate-500">
              Submitting updates your daily preparation progress, unlocks analytics milestones, and logs this activity as completed.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/preparation-plans/${plan.id}`}
              className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              Save & Exit
            </Link>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleCompleteActivity}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shadow-emerald-600/30 transition-all active:scale-98 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" /> Complete Activity
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
