"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Sparkles,
  Building2,
  Briefcase,
  Layers,
  Wand2,
  Plus,
  Trash2,
  CheckCircle2,
  Eye,
  EyeOff,
  Video,
  PlayCircle,
  Key,
  Info,
  CalendarPlus,
  AlertCircle,
  RotateCcw,
  Bot,
  Cpu,
  Settings,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { questionService, GenerateOptions } from "@/lib/services/questionService";
import { interviewService } from "@/lib/services/interviewService";
import { preparationPlanService } from "@/lib/services/preparationPlanService";
import { companyService } from "@/lib/services/companyService";
import { jobRoleService } from "@/lib/services/jobRoleService";
import { InterviewQuestion, PreparationPlan, Company, JobRole } from "@/types";

export default function QuestionGeneratorPage() {
  const router = useRouter();

  // Mode: "demo" | "gemini"
  const [activeMode, setActiveMode] = useState<"demo" | "gemini">("demo");
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [keyValidationStatus, setKeyValidationStatus] = useState<{ valid?: boolean; message?: string } | null>(null);

  // Companies & Roles
  const [companiesList, setCompaniesList] = useState<Company[]>([]);
  const [availableRoles, setAvailableRoles] = useState<JobRole[]>([]);

  // Form controls
  const [company, setCompany] = useState("Google");
  const [jobRole, setJobRole] = useState("Software Development Engineer I (SDE-1)");
  const [interviewType, setInterviewType] = useState<GenerateOptions["interviewType"]>("technical");
  const [technicalSkill, setTechnicalSkill] = useState("Data Structures & Algorithms");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [count, setCount] = useState(3);
  const [experienceLevel, setExperienceLevel] = useState("Entry Level / Campus Grad");

  // Output states
  const [loading, setLoading] = useState(false);
  const [generatedResults, setGeneratedResults] = useState<InterviewQuestion[]>([]);
  const [isGeminiLive, setIsGeminiLive] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [expandedAnswers, setExpandedAnswers] = useState<Record<string, boolean>>({});
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Question bank & plans
  const [questionBank, setQuestionBank] = useState<InterviewQuestion[]>([]);
  const [plans, setPlans] = useState<PreparationPlan[]>([]);
  const [selectedPlanForAdd, setSelectedPlanForAdd] = useState<string>("");
  const [showAddToPlanModal, setShowAddToPlanModal] = useState<InterviewQuestion | null>(null);
  const [planDayNumber, setPlanDayNumber] = useState<number>(1);

  useEffect(() => {
    const comps = companyService.getCompanies();
    setCompaniesList(comps);
    const roles = jobRoleService.getJobRolesByCompany("Google");
    setAvailableRoles(roles);

    setQuestionBank(questionService.getQuestions());
    setGeminiApiKey(questionService.getSavedApiKey());
    const existingPlans = preparationPlanService.getPlans();
    setPlans(existingPlans);
    if (existingPlans.length > 0) {
      setSelectedPlanForAdd(existingPlans[0].id);
      setPlanDayNumber(existingPlans[0].currentDay || 1);
    }
  }, []);

  const handleCompanyChange = (newCompany: string) => {
    setCompany(newCompany);
    const roles = jobRoleService.getJobRolesByCompany(newCompany);
    setAvailableRoles(roles);
    if (roles.length > 0) {
      setJobRole(roles[0].title);
    }
  };

  const handleTestKey = async () => {
    if (!geminiApiKey.trim()) return;
    setLoading(true);
    const res = await questionService.testGeminiApiKey(geminiApiKey);
    setKeyValidationStatus(res);
    if (res.valid) {
      questionService.saveApiKey(geminiApiKey, true);
    }
    setLoading(false);
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e && e.preventDefault) {
      e.preventDefault();
    }
    setLoading(true);
    setGenerationError(null);
    setActionSuccessMsg(null);

    const res = await questionService.generateQuestions({
      company,
      jobRole,
      interviewType,
      technicalSkill,
      difficulty,
      count,
      experienceLevel,
      geminiApiKey: geminiApiKey.trim() || undefined,
      mode: activeMode,
    });

    if (res.error) {
      setGenerationError(res.error);
      setGeneratedResults([]);
      setIsGeminiLive(false);
    } else {
      setGeneratedResults(res.questions);
      setIsGeminiLive(res.isGeminiLive);
    }
    setLoading(false);
  };

  const handleSwitchToDemo = () => {
    setActiveMode("demo");
    setGenerationError(null);
  };

  const toggleAnswerVisibility = (id: string) => {
    setExpandedAnswers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSaveToBank = (q: InterviewQuestion) => {
    questionService.saveCustomQuestion({
      text: q.text,
      category: q.category,
      company: q.company,
      jobRole: q.jobRole,
      expectedAnswer: q.expectedAnswer,
      difficulty: q.difficulty,
      tags: q.tags,
      timeEstimate: q.timeEstimate,
      source: q.source,
    });
    setQuestionBank(questionService.getQuestions());
    setActionSuccessMsg("Question saved to your personal Question Bank!");
    setTimeout(() => setActionSuccessMsg(null), 3000);
  };

  const handleDeleteFromBank = (id: string) => {
    questionService.deleteQuestion(id);
    setQuestionBank(questionService.getQuestions());
    setActionSuccessMsg("Question removed from bank.");
    setTimeout(() => setActionSuccessMsg(null), 2500);
  };

  const handleOpenAddToPlanModal = (q: InterviewQuestion) => {
    setShowAddToPlanModal(q);
  };

  const handleConfirmAddToPlan = () => {
    if (!showAddToPlanModal || !selectedPlanForAdd) return;
    preparationPlanService.addActivityToPlan(
      selectedPlanForAdd,
      planDayNumber,
      `Practice: ${showAddToPlanModal.text.slice(0, 60)}...`,
      `Master this question prompt for ${showAddToPlanModal.company}: ${showAddToPlanModal.text}`,
      showAddToPlanModal.category === "technical" ? "technical" : "mock-interview"
    );
    setShowAddToPlanModal(null);
    setActionSuccessMsg(`Question added to Day ${planDayNumber} of preparation plan!`);
    setTimeout(() => setActionSuccessMsg(null), 3000);
  };

  const handleStartInterviewWithQuestions = () => {
    if (generatedResults.length === 0) return;
    const session = interviewService.createSession({
      company,
      jobRole,
      interviewType,
      interactionMode: "video",
      difficulty,
      questions: generatedResults,
    });
    router.push(`/video-interview?sessionId=${session.id}`);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                AI Question Synthesis Engine
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
                Targeted Interview Question Generator
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Generate high-frequency interview prompts tailored specifically to company culture, difficulty, and technical stack.
              </p>
            </div>

            {/* Mode Switcher Pills */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setActiveMode("demo");
                  setGenerationError(null);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                  activeMode === "demo"
                    ? "bg-white text-emerald-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Cpu className="w-3.5 h-3.5 text-emerald-600" /> Curated Demo Engine
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveMode("gemini");
                  setGenerationError(null);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                  activeMode === "gemini"
                    ? "bg-white text-emerald-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Bot className="w-3.5 h-3.5 text-emerald-600" /> Google Gemini API
              </button>
            </div>
          </div>

          {/* Demo Mode Active Banner */}
          {activeMode === "demo" && (
            <div className="mt-4 p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-3 animate-fade-in">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-medium">
                  Demo Mode Active — Questions are generated using MockMate&apos;s local question engine.
                </span>
              </div>
              <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100/90 px-2 py-0.5 rounded-md shrink-0">
                Offline Curated Engine
              </span>
            </div>
          )}

          {/* Gemini Mode Key Input Banner */}
          {activeMode === "gemini" && (
            <div className="mt-4 p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-3 animate-fade-in text-xs">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-emerald-950 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-emerald-600" /> Google Gemini API Key
                </label>
                <span className="text-[11px] text-emerald-800 font-medium">
                  Actual live LLM generation enabled
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => {
                    setGeminiApiKey(e.target.value);
                    setKeyValidationStatus(null);
                  }}
                  placeholder="Paste AIzaSy... API key"
                  className="flex-1 p-2.5 bg-white border border-slate-300 rounded-xl text-slate-800 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <button
                  type="button"
                  onClick={handleTestKey}
                  disabled={loading || !geminiApiKey.trim()}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl transition-colors disabled:opacity-50"
                >
                  Verify Key
                </button>
              </div>

              {geminiApiKey.startsWith("AQ.") && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Token format note: </span>
                    Starts with <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">AQ.</code> (OAuth/CLI credential). Google Gemini API keys start with <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">AIzaSy...</code> from <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="underline font-bold">Google AI Studio</a>.
                  </div>
                </div>
              )}

              {keyValidationStatus && (
                <div
                  className={`p-2.5 rounded-lg border text-xs font-medium flex items-center gap-2 ${
                    keyValidationStatus.valid
                      ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                      : "bg-red-50 text-red-700 border-red-300"
                  }`}
                >
                  {keyValidationStatus.valid ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-700" />
                  )}
                  {keyValidationStatus.message}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Generator Form Card */}
        <form onSubmit={handleGenerate} className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-800">
              Configure Interview Parameters
            </h2>
            <span className="text-[11px] text-slate-400">
              Mode: <strong className="text-emerald-700 capitalize">{activeMode === "demo" ? "Curated Demo Engine" : "Gemini API"}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {/* Company */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Company</label>
              <select
                value={company}
                onChange={(e) => handleCompanyChange(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
              >
                {companiesList.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Job Role */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Target Job Role</label>
              {availableRoles.length > 0 ? (
                <select
                  value={jobRole}
                  onChange={(e) => setJobRole(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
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
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
                />
              )}
            </div>

            {/* Category */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Interview Round</label>
              <select
                value={interviewType}
                onChange={(e) => setInterviewType(e.target.value as any)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
              >
                <option value="technical">Technical (Core & Algorithms)</option>
                <option value="behavioral">Behavioral (STAR & Leadership)</option>
                <option value="hr">HR & Culture Fit</option>
                <option value="coding">Live Coding & Implementation</option>
                <option value="system-design">System Design & Architecture</option>
              </select>
            </div>

            {/* Skill */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Focus Technical Skill</label>
              <input
                type="text"
                value={technicalSkill}
                onChange={(e) => setTechnicalSkill(e.target.value)}
                placeholder="e.g. React, Concurrency, SQL, Trees"
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
              />
            </div>

            {/* Difficulty */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Difficulty Level</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
              >
                <option value="easy">Easy (Fundamentals)</option>
                <option value="medium">Medium (Standard Industry)</option>
                <option value="hard">Hard (Advanced / Bar Raiser)</option>
              </select>
            </div>

            {/* Number of Questions */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Number of Questions</label>
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
              >
                <option value={3}>3 Questions</option>
                <option value={5}>5 Questions</option>
                <option value={8}>8 Questions</option>
              </select>
            </div>

            {/* Experience level */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Experience Level</label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
              >
                <option value="Entry Level / Campus Grad">Campus Grad (0-1 yrs)</option>
                <option value="Mid-Level">Mid-Level (2-4 yrs)</option>
                <option value="Senior Level">Senior (5+ yrs)</option>
              </select>
            </div>

            {/* Submit Action */}
            <div className="flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs shadow-emerald-600/30 transition-all disabled:opacity-50 active:scale-98"
              >
                {loading ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin" /> Synthesizing...
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" /> Generate Questions
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Error Alert with Required Buttons */}
        {generationError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-900 space-y-3 animate-fade-in">
            <div className="flex items-center gap-2 font-bold text-red-900">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" /> Generation Error
            </div>
            <p className="leading-relaxed text-red-800 font-medium">{generationError}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleGenerate()}
                disabled={loading}
                className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Retry
              </button>
              <Link
                href="/settings"
                className="px-3.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl font-semibold transition-colors flex items-center gap-1.5 shadow-2xs"
              >
                <Settings className="w-3.5 h-3.5 text-slate-500" /> Open AI Settings
              </Link>
              <button
                type="button"
                onClick={handleSwitchToDemo}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Cpu className="w-3.5 h-3.5" /> Switch to Demo Mode
              </button>
            </div>
          </div>
        )}

        {/* Action Success Alert */}
        {actionSuccessMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {actionSuccessMsg}
          </div>
        )}

        {/* Generated Results Area */}
        {generatedResults.length > 0 && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-emerald-50/50 rounded-2xl border border-emerald-200">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                <h3 className="text-sm font-bold text-emerald-950">
                  {generatedResults.length} Questions Generated for {company} ({technicalSkill})
                </h3>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                    isGeminiLive
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {isGeminiLive ? "Live Gemini API" : "Curated Demo Engine"}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleGenerate}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800 text-xs font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Regenerate
                </button>

                <button
                  onClick={handleStartInterviewWithQuestions}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
                >
                  <Video className="w-3.5 h-3.5" /> Start AI Interview with These
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {generatedResults.map((q, idx) => (
                <div
                  key={q.id || idx}
                  className="p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                        Question {idx + 1}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                        {q.category}
                      </span>
                      {q.source === "curated-local" && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                          Curated Local
                        </span>
                      )}
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                          q.difficulty === "hard"
                            ? "bg-red-50 text-red-700"
                            : q.difficulty === "medium"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {q.difficulty}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => toggleAnswerVisibility(q.id)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        {expandedAnswers[q.id] ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Hide Expected Answer
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" /> View Expected Answer
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenAddToPlanModal(q)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                        title="Add to preparation roadmap"
                      >
                        <CalendarPlus className="w-3.5 h-3.5 text-slate-500" /> Add to Plan
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSaveToBank(q)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-semibold"
                      >
                        <Plus className="w-3.5 h-3.5" /> Save to Bank
                      </button>
                    </div>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                    {q.text}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {q.tags.map((tag, tIdx) => (
                      <span key={tIdx} className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        #{tag}
                      </span>
                    ))}
                  </div>

                  {expandedAnswers[q.id] && (
                    <div className="p-3.5 bg-emerald-50/50 border border-emerald-200/60 rounded-xl text-xs text-slate-700 space-y-1 animate-fade-in">
                      <strong className="text-emerald-900 font-semibold">Key Expected Competencies:</strong>
                      <p className="leading-relaxed">{q.expectedAnswer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Saved Question Bank */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Your Saved Question Bank</h2>
              <p className="text-xs text-slate-400">
                {questionBank.length} curated questions saved for revision and mock practice
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {questionBank.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                Your question bank is empty. Generate and save questions above!
              </div>
            ) : (
              questionBank.map((q) => (
                <div key={q.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="max-w-3xl space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                        {q.category}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs font-semibold text-slate-600">{q.company || "General"}</span>
                      {q.difficulty && (
                        <span className="text-[10px] text-slate-400 capitalize">({q.difficulty})</span>
                      )}
                    </div>
                    <p className="text-xs md:text-sm font-medium text-slate-800">{q.text}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenAddToPlanModal(q)}
                      className="p-1.5 text-slate-400 hover:text-emerald-700 transition-colors"
                      title="Add to preparation plan"
                    >
                      <CalendarPlus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteFromBank(q.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                      title="Delete question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add To Plan Modal */}
      {showAddToPlanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CalendarPlus className="w-4 h-4 text-emerald-600" /> Add Question to Preparation Plan
              </h3>
              <button
                type="button"
                onClick={() => setShowAddToPlanModal(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕ Close
              </button>
            </div>

            <p className="text-slate-600 line-clamp-2 italic bg-slate-50 p-2.5 rounded-xl border border-slate-100">
              "{showAddToPlanModal.text}"
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Target Preparation Plan</label>
                <select
                  value={selectedPlanForAdd}
                  onChange={(e) => setSelectedPlanForAdd(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Schedule on Day Number</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={planDayNumber}
                  onChange={(e) => setPlanDayNumber(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddToPlanModal(null)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-50 font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAddToPlan}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs"
              >
                Add Activity to Plan
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
