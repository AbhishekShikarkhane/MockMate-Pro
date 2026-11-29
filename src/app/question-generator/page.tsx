"use client";

import React, { useState, useEffect, useMemo } from "react";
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
  PenTool,
  Send,
  Award,
  Search,
  Filter,
  History,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { questionService, GenerateOptions, QuestionEvaluationRecord } from "@/lib/services/questionService";
import { interviewService } from "@/lib/services/interviewService";
import { preparationPlanService } from "@/lib/services/preparationPlanService";
import { companyService } from "@/lib/services/companyService";
import { jobRoleService } from "@/lib/services/jobRoleService";
import { evaluationEngine } from "@/data/generators/evaluationEngine";
import { aiService } from "@/lib/services/aiService";
import { useAI } from "@/context/AIContext";
import { validateQuestionGeneration } from "@/lib/validation";
import { InterviewQuestion, PreparationPlan, Company, JobRole, AIAnswerEvaluation } from "@/types";

export default function QuestionGeneratorPage() {
  const router = useRouter();
  const { isGeminiAvailable, isLoading: isAiLoading, verifyConnection } = useAI();
  const userManualModeRef = React.useRef(false);

  // Mode: "demo" | "gemini" — defaults automatically to Gemini when server GEMINI_API_KEY is available
  const [activeMode, setActiveMode] = useState<"demo" | "gemini">(() =>
    aiService.isAvailable() ? "gemini" : "demo"
  );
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

  // Field-level error messages
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Output states
  const [loading, setLoading] = useState(false);
  const [generatedResults, setGeneratedResults] = useState<InterviewQuestion[]>([]);
  const [isGeminiLive, setIsGeminiLive] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [expandedAnswers, setExpandedAnswers] = useState<Record<string, boolean>>({});
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Interactive Answer Practice & Evaluation states
  const [practiceOpen, setPracticeOpen] = useState<Record<string, boolean>>({});
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, string>>({});
  const [practiceEvaluations, setPracticeEvaluations] = useState<Record<string, AIAnswerEvaluation>>({});
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [evalErrors, setEvalErrors] = useState<Record<string, string>>({});

  // Question bank, history & plans
  const [questionBank, setQuestionBank] = useState<InterviewQuestion[]>([]);
  const [questionHistory, setQuestionHistory] = useState<InterviewQuestion[]>([]);
  const [evaluationHistory, setEvaluationHistory] = useState<QuestionEvaluationRecord[]>([]);
  const [bottomTab, setBottomTab] = useState<"bank" | "history">("bank");

  // Bank filters & search
  const [bankSearch, setBankSearch] = useState("");
  const [bankCategoryFilter, setBankCategoryFilter] = useState("all");
  const [bankDifficultyFilter, setBankDifficultyFilter] = useState("all");

  // Add to plan modal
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
    setQuestionHistory(questionService.getHistory());
    setEvaluationHistory(questionService.getEvaluationRecords());

    // Purge any legacy browser-stored API keys without wiping centralized AI capability
    questionService.purgeLegacyKeys();

    const existingPlans = preparationPlanService.getPlans();
    setPlans(existingPlans);
    if (existingPlans.length > 0) {
      setSelectedPlanForAdd(existingPlans[0].id);
      setPlanDayNumber(existingPlans[0].currentDay || 1);
    }
  }, []);

  // Automatically activate Gemini mode as soon as global server capability is detected
  useEffect(() => {
    if (!userManualModeRef.current && isGeminiAvailable) {
      setActiveMode("gemini");
    }
  }, [isGeminiAvailable]);

  const handleCompanyChange = (newCompany: string) => {
    setCompany(newCompany);
    const roles = jobRoleService.getJobRolesByCompany(newCompany);
    setAvailableRoles(roles);
    if (roles.length > 0) {
      setJobRole(roles[0].title);
    }
    setFieldErrors((prev) => ({ ...prev, role: "" }));
  };

  const handleTestKey = async () => {
    setLoading(true);
    const res = await verifyConnection();
    setKeyValidationStatus(res);
    setLoading(false);
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e && e.preventDefault) {
      e.preventDefault();
    }

    // Input validation via centralized validator
    const valResult = validateQuestionGeneration({
      company,
      jobRole,
      interviewType,
      difficulty,
      count,
    });

    if (!valResult.isValid) {
      setFieldErrors(valResult.errors);
      return;
    }
    setFieldErrors({});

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
      mode: activeMode,
    });

    if (res.error) {
      setGenerationError(res.error);
      setGeneratedResults([]);
      setIsGeminiLive(false);
    } else {
      setGeneratedResults(res.questions);
      setIsGeminiLive(res.isGeminiLive);
      setQuestionHistory(questionService.getHistory());
    }
    setLoading(false);
  };

  const handleSwitchToDemo = () => {
    userManualModeRef.current = true;
    setActiveMode("demo");
    setGenerationError(null);
  };

  const toggleAnswerVisibility = (id: string) => {
    setExpandedAnswers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const togglePracticeVisibility = (id: string) => {
    setPracticeOpen((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleEvaluatePracticeAnswer = async (q: InterviewQuestion) => {
    const rawAnswer = (practiceAnswers[q.id] || "").trim();
    if (!rawAnswer) {
      setEvalErrors((prev) => ({
        ...prev,
        [q.id]: "Answer cannot be empty. Please enter your technical explanation before evaluating.",
      }));
      return;
    }

    setEvalErrors((prev) => ({ ...prev, [q.id]: "" }));
    setEvaluatingId(q.id);

    try {
      const evaluation = await aiService.evaluateAnswer(q, rawAnswer, 120);
      setPracticeEvaluations((prev) => ({ ...prev, [q.id]: evaluation }));

      // Persist evaluation attempt accurately reflecting actual evaluation method used
      questionService.saveEvaluationRecord({
        questionId: q.id,
        questionText: q.text,
        category: q.category,
        difficulty: q.difficulty,
        company: q.company || "",
        jobRole: q.jobRole || "",
        answerText: rawAnswer,
        evaluation,
        evaluatorSource: evaluation.evaluationMethod === "gemini" ? "gemini-live" : "simulated",
      });

      setEvaluationHistory(questionService.getEvaluationRecords());
      setActionSuccessMsg(`Evaluation complete! Score: ${evaluation.score}/100 (${evaluation.qualityClassification})`);
      setTimeout(() => setActionSuccessMsg(null), 3500);
    } finally {
      setEvaluatingId(null);
    }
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

  // Filtered Question Bank
  const filteredQuestionBank = useMemo(() => {
    return questionBank.filter((q) => {
      const matchSearch =
        !bankSearch ||
        q.text.toLowerCase().includes(bankSearch.toLowerCase()) ||
        q.tags.some((t) => t.toLowerCase().includes(bankSearch.toLowerCase())) ||
        (Boolean(q.company) && q.company!.toLowerCase().includes(bankSearch.toLowerCase()));

      const matchCategory =
        bankCategoryFilter === "all" || q.category === bankCategoryFilter;

      const matchDifficulty =
        bankDifficultyFilter === "all" || q.difficulty === bankDifficultyFilter;

      return matchSearch && matchCategory && matchDifficulty;
    });
  }, [questionBank, bankSearch, bankCategoryFilter, bankDifficultyFilter]);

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
                  userManualModeRef.current = true;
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
                  userManualModeRef.current = true;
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
            <div className="mt-4 p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-3 animate-fade-in">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-medium">
                  Curated Demo Mode Active — Generating authentic, context-aware interview questions completely offline.
                </span>
              </div>
              <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100/90 px-2.5 py-0.5 rounded-md shrink-0">
                Offline Curated Engine
              </span>
            </div>
          )}

          {/* Gemini Mode Server Configuration Banner */}
          {activeMode === "gemini" && (
            <div className="mt-4 p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-3 animate-fade-in text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-semibold text-emerald-950 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-emerald-600" /> Google Gemini API Server Connectivity
                </label>
                <span
                  data-testid="qgen-ai-status-badge"
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                    isGeminiAvailable
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                      : "bg-slate-100 text-slate-700 border border-slate-200"
                  }`}
                >
                  {isAiLoading
                    ? "Checking Server AI..."
                    : isGeminiAvailable
                    ? "Server Environment Configured"
                    : "Server Key Not Configured"}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white border border-slate-200 rounded-xl text-slate-600">
                <div className="space-y-0.5">
                  <p className="font-semibold text-slate-800">
                    Server-Only Credential Architecture (<code className="font-mono text-emerald-700">GEMINI_API_KEY</code>)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    API keys are never stored in browser storage (<code className="font-mono">localStorage</code>/<code className="font-mono">sessionStorage</code>) or sent in client requests. Set <code className="font-mono">GEMINI_API_KEY</code> in <code className="font-mono">.env.local</code> on the server.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleTestKey}
                  disabled={loading}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-colors disabled:opacity-50 shrink-0"
                >
                  Verify Server Key
                </button>
              </div>

              {keyValidationStatus && (
                <div
                  className={`p-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                    keyValidationStatus.valid
                      ? "bg-emerald-100/80 text-emerald-900 border-emerald-300"
                      : "bg-red-50 text-red-700 border-red-300"
                  }`}
                >
                  {keyValidationStatus.valid ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                  <span>{keyValidationStatus.message}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Form Selection Matrix */}
        <form
          onSubmit={handleGenerate}
          className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {/* Target Company */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Target Company</label>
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

            {/* Target Job Role */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Target Job Role</label>
              {availableRoles.length > 0 ? (
                <select
                  value={jobRole}
                  onChange={(e) => {
                    setJobRole(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, role: "" }));
                  }}
                  className={`w-full p-2.5 rounded-xl border ${
                    fieldErrors.role ? "border-red-400 bg-red-50/30" : "border-slate-200 bg-slate-50"
                  } focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800`}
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
                  onChange={(e) => {
                    setJobRole(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, role: "" }));
                  }}
                  className={`w-full p-2.5 rounded-xl border ${
                    fieldErrors.role ? "border-red-400 bg-red-50/30" : "border-slate-200 bg-slate-50"
                  } focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800`}
                />
              )}
              {fieldErrors.role && (
                <p className="text-[11px] text-red-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {fieldErrors.role}
                </p>
              )}
            </div>

            {/* Category */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Interview Round</label>
              <select
                value={interviewType}
                onChange={(e) => {
                  setInterviewType(e.target.value as any);
                  setFieldErrors((prev) => ({ ...prev, category: "" }));
                }}
                className={`w-full p-2.5 rounded-xl border ${
                  fieldErrors.category ? "border-red-400 bg-red-50/30" : "border-slate-200 bg-slate-50"
                } focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800`}
              >
                <option value="technical">Technical (Core & Algorithms)</option>
                <option value="behavioral">Behavioral (STAR & Leadership)</option>
                <option value="hr">HR & Culture Fit</option>
                <option value="coding">Live Coding & Implementation</option>
                <option value="system-design">System Design & Architecture</option>
              </select>
              {fieldErrors.category && (
                <p className="text-[11px] text-red-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {fieldErrors.category}
                </p>
              )}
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
                onChange={(e) => {
                  setDifficulty(e.target.value as any);
                  setFieldErrors((prev) => ({ ...prev, difficulty: "" }));
                }}
                className={`w-full p-2.5 rounded-xl border ${
                  fieldErrors.difficulty ? "border-red-400 bg-red-50/30" : "border-slate-200 bg-slate-50"
                } focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800`}
              >
                <option value="easy">Easy (Fundamentals)</option>
                <option value="medium">Medium (Standard Industry)</option>
                <option value="hard">Hard (Advanced / Bar Raiser)</option>
              </select>
              {fieldErrors.difficulty && (
                <p className="text-[11px] text-red-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {fieldErrors.difficulty}
                </p>
              )}
            </div>

            {/* Number of Questions */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Number of Questions</label>
              <select
                value={count}
                onChange={(e) => {
                  setCount(Number(e.target.value));
                  setFieldErrors((prev) => ({ ...prev, count: "" }));
                }}
                className={`w-full p-2.5 rounded-xl border ${
                  fieldErrors.count ? "border-red-400 bg-red-50/30" : "border-slate-200 bg-slate-50"
                } focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800`}
              >
                <option value={3}>3 Questions</option>
                <option value={5}>5 Questions</option>
                <option value={8}>8 Questions</option>
              </select>
              {fieldErrors.count && (
                <p className="text-[11px] text-red-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {fieldErrors.count}
                </p>
              )}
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
              {generatedResults.map((q, idx) => {
                const evalResult = practiceEvaluations[q.id];
                const isPracticing = practiceOpen[q.id];

                return (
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
                          onClick={() => togglePracticeVisibility(q.id)}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                            isPracticing
                              ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                              : "border-slate-200 text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <PenTool className="w-3.5 h-3.5" />
                          {isPracticing ? "Close Practice" : "Practice Answer"}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleAnswerVisibility(q.id)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          {expandedAnswers[q.id] ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" /> Hide Expected
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" /> View Expected
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenAddToPlanModal(q)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                          title="Add to preparation roadmap"
                        >
                          <CalendarPlus className="w-3.5 h-3.5 text-slate-500" /> Plan
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSaveToBank(q)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-semibold"
                        >
                          <Plus className="w-3.5 h-3.5" /> Save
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

                    {/* Expected Answer Expansion */}
                    {expandedAnswers[q.id] && (
                      <div className="p-3.5 bg-emerald-50/50 border border-emerald-200/60 rounded-xl text-xs text-slate-700 space-y-1 animate-fade-in">
                        <strong className="text-emerald-900 font-semibold">Key Expected Competencies:</strong>
                        <p className="leading-relaxed">{q.expectedAnswer}</p>
                      </div>
                    )}

                    {/* Interactive Practice & Immediate Evaluation Card */}
                    {isPracticing && (
                      <div className="mt-3 p-4 bg-slate-50/80 border border-slate-200 rounded-xl space-y-3 animate-fade-in text-xs">
                        <div className="flex items-center justify-between">
                          <label className="font-bold text-slate-800 flex items-center gap-1.5">
                            <PenTool className="w-3.5 h-3.5 text-emerald-600" /> Type Your Technical Explanation
                          </label>
                          <span className="text-[11px] text-slate-400">
                            {(practiceAnswers[q.id] || "").length} characters
                          </span>
                        </div>

                        <textarea
                          rows={4}
                          value={practiceAnswers[q.id] || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPracticeAnswers((prev) => ({ ...prev, [q.id]: val }));
                            if (val.trim()) {
                              setEvalErrors((prev) => ({ ...prev, [q.id]: "" }));
                            }
                          }}
                          placeholder="Structure your answer: state assumptions, explain trade-offs, mention complexity, or use STAR method..."
                          className="w-full p-3 bg-white border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium leading-relaxed"
                        />

                        {evalErrors[q.id] && (
                          <p className="text-[11px] text-red-600 font-semibold flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" /> {evalErrors[q.id]}
                          </p>
                        )}

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-slate-500">
                            Evaluated against 5 key hiring bar dimensions.
                          </span>
                          <button
                            type="button"
                            onClick={() => handleEvaluatePracticeAnswer(q)}
                            disabled={evaluatingId === q.id}
                            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-all shadow-xs disabled:opacity-50"
                          >
                            {evaluatingId === q.id ? (
                              <>
                                <Sparkles className="w-3.5 h-3.5 animate-spin" /> Evaluating...
                              </>
                            ) : (
                              <>
                                <Send className="w-3.5 h-3.5" /> Submit for AI Evaluation
                              </>
                            )}
                          </button>
                        </div>

                        {/* Evaluation Breakdown Results */}
                        {evalResult && (
                          <div className="mt-4 p-4 bg-white border border-slate-200/90 rounded-xl space-y-3 animate-fade-in">
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                              <div className="flex items-center gap-2">
                                <Award className="w-4 h-4 text-emerald-600" />
                                <span className="font-bold text-slate-900 text-sm">
                                  Evaluation Result: {evalResult.score}/100
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${
                                    evalResult.score >= 75
                                      ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                                      : evalResult.score >= 50
                                      ? "bg-amber-100 text-amber-900 border border-amber-300"
                                      : "bg-red-100 text-red-900 border border-red-300"
                                  }`}
                                >
                                  {evalResult.qualityClassification}
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-500 font-medium">
                                Evaluated via{" "}
                                {evalResult.evaluationMethod === "gemini"
                                  ? "Gemini AI Rubric"
                                  : evalResult.evaluationMethod === "local-validation"
                                  ? "Local Validation Gate"
                                  : "Local Semantic Engine"}
                              </span>
                            </div>

                            <p className="text-slate-700 leading-relaxed font-medium">
                              {evalResult.feedback}
                            </p>

                            {/* Score Dimensional Bars */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1 text-[11px]">
                              <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                                <span className="text-slate-500 block">Technical Accuracy (35%)</span>
                                <span className="font-bold text-slate-800">{evalResult.technicalCorrectness}%</span>
                              </div>
                              <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                                <span className="text-slate-500 block">Topic Relevance (25%)</span>
                                <span className="font-bold text-slate-800">{evalResult.relevance}%</span>
                              </div>
                              <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                                <span className="text-slate-500 block">Conceptual Depth (20%)</span>
                                <span className="font-bold text-slate-800">{evalResult.conceptualUnderstanding}%</span>
                              </div>
                              <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                                <span className="text-slate-500 block">Completeness (10%)</span>
                                <span className="font-bold text-slate-800">{evalResult.completeness}%</span>
                              </div>
                              <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                                <span className="text-slate-500 block">Clarity & Structure (10%)</span>
                                <span className="font-bold text-slate-800">{evalResult.clarity}%</span>
                              </div>
                            </div>

                            {/* Strengths & Missing Points */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-[11px]">
                              {evalResult.strengths && evalResult.strengths.length > 0 && (
                                <div className="p-2.5 bg-emerald-50/60 rounded-xl border border-emerald-100 text-emerald-950 space-y-1">
                                  <span className="font-bold text-emerald-900 block">Key Strengths Demonstrated:</span>
                                  <ul className="list-disc list-inside space-y-0.5 text-emerald-800">
                                    {evalResult.strengths.map((s, i) => (
                                      <li key={i}>{s}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {evalResult.weaknesses && evalResult.weaknesses.length > 0 && (
                                <div className="p-2.5 bg-amber-50/60 rounded-xl border border-amber-100 text-amber-950 space-y-1">
                                  <span className="font-bold text-amber-900 block">Areas for Improvement:</span>
                                  <ul className="list-disc list-inside space-y-0.5 text-amber-800">
                                    {evalResult.weaknesses.map((w, i) => (
                                      <li key={i}>{w}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Bottom Section: Question Bank and History Tabs */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBottomTab("bank")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold text-xs transition-colors ${
                  bottomTab === "bank"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:text-slate-900"
                }`}
              >
                <BookmarkCheck className="w-3.5 h-3.5" /> Saved Question Bank ({questionBank.length})
              </button>
              <button
                type="button"
                onClick={() => setBottomTab("history")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold text-xs transition-colors ${
                  bottomTab === "history"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:text-slate-900"
                }`}
              >
                <History className="w-3.5 h-3.5" /> Generation & Practice History ({questionHistory.length})
              </button>
            </div>
          </div>

          {/* TAB 1: QUESTION BANK */}
          {bottomTab === "bank" && (
            <div className="space-y-4">
              {/* Filter & Search Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={bankSearch}
                    onChange={(e) => setBankSearch(e.target.value)}
                    placeholder="Search bank by keyword or tag..."
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <select
                    value={bankCategoryFilter}
                    onChange={(e) => setBankCategoryFilter(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="all">All Categories</option>
                    <option value="technical">Technical</option>
                    <option value="behavioral">Behavioral</option>
                    <option value="hr">HR</option>
                    <option value="coding">Coding</option>
                    <option value="system-design">System Design</option>
                  </select>
                </div>

                <div>
                  <select
                    value={bankDifficultyFilter}
                    onChange={(e) => setBankDifficultyFilter(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="all">All Difficulties</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              {/* Question Bank Items */}
              <div className="divide-y divide-slate-100">
                {filteredQuestionBank.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 text-xs">
                    {questionBank.length === 0
                      ? "Your personal question bank is currently empty. Generate questions above and click 'Save' to collect them!"
                      : "No questions match your filter criteria."}
                  </div>
                ) : (
                  filteredQuestionBank.map((q) => (
                    <div key={q.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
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
          )}

          {/* TAB 2: HISTORY */}
          {bottomTab === "history" && (
            <div className="space-y-4 text-xs">
              {evaluationHistory.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-bold text-slate-900 text-xs">Recent Practice Evaluations</h3>
                  <div className="space-y-2">
                    {evaluationHistory.slice(0, 5).map((rec) => (
                      <div key={rec.id} className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800 line-clamp-1">{rec.questionText}</span>
                          <span className="font-bold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded text-[11px]">
                            {rec.evaluation?.score}/100 ({rec.evaluation?.qualityClassification})
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 italic line-clamp-1">
                          Answer: &quot;{rec.answerText}&quot;
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="font-bold text-slate-900 text-xs mb-2">Recently Generated Questions</h3>
                <div className="divide-y divide-slate-100">
                  {questionHistory.length === 0 ? (
                    <div className="py-6 text-center text-slate-400">
                      No generation history yet. Generate questions above to start tracking.
                    </div>
                  ) : (
                    questionHistory.slice(0, 10).map((q, idx) => (
                      <div key={q.id || idx} className="py-2.5 flex items-center justify-between gap-3">
                        <span className="text-slate-800 font-medium line-clamp-1 flex-1">{q.text}</span>
                        <span className="text-[10px] text-slate-400 capitalize shrink-0">{q.difficulty}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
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
              &quot;{showAddToPlanModal.text}&quot;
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
