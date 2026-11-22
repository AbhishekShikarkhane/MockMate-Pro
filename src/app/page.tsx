"use client";

import React from "react";
import Link from "next/link";
import {
  BrainCircuit,
  Video,
  LayoutDashboard,
  Sparkles,
  CalendarCheck2,
  FileText,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  PlayCircle,
  Award,
  Layers,
  ChevronRight,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { authService } from "@/lib/services/authService";

export default function HomePage() {
  const handleLaunchDemo = () => {
    authService.loginAsDemo();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 flex items-center justify-between h-20 px-6 md:px-12 bg-white/80 backdrop-blur-md border-b border-slate-200/80 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/30">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900 flex items-center gap-1.5">
              MockMate <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-bold border border-emerald-300">PRO</span>
            </span>
            <p className="text-[11px] text-slate-400">Interactive Prototype</p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs md:text-sm font-semibold">
          <Link
            href="/login"
            className="px-4 py-2 text-slate-700 hover:text-slate-900 transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/dashboard"
            onClick={handleLaunchDemo}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs shadow-emerald-600/30 transition-all active:scale-98"
          >
            <UserCheck className="w-4 h-4" /> Open Evaluator Demo
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative px-6 md:px-12 py-16 md:py-24 max-w-5xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-300 shadow-2xs">
          <Sparkles className="w-4 h-4 text-emerald-600" />
          Final Proposed Product Experience • Academic Demonstration
        </div>

        <h1 className="text-4xl md:text-6xl font-black text-slate-900 tracking-tight leading-tight md:leading-none">
          Master Tech Interviews with <br className="hidden sm:inline" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-700">
            Intelligent AI Simulations
          </span>
        </h1>

        <p className="text-sm md:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
          MockMate Pro provides realistic AI video interviews, adaptive question synthesis, structured 15-day sprint plans, and instant competency scorecards tailored to FAANG and top product companies.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Link
            href="/video-interview"
            className="flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md shadow-emerald-600/30 transition-all hover:scale-[1.02] active:scale-98"
          >
            <Video className="w-5 h-5" /> Experience AI Video Interview
          </Link>

          <Link
            href="/dashboard"
            onClick={handleLaunchDemo}
            className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-bold shadow-xs transition-all"
          >
            <LayoutDashboard className="w-5 h-5 text-emerald-600" /> Explore Student Dashboard
          </Link>
        </div>

        {/* Feature Badges */}
        <div className="pt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 font-medium">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Real Camera & Mic Interaction
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Dynamic AI Voice Orb (5 States)
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Local Prototype Data Persistence
          </span>
        </div>
      </section>

      {/* Feature Showcase Grid */}
      <section className="px-6 md:px-12 py-12 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card 1: AI Video Interview */}
          <Link
            href="/video-interview"
            className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shadow-xs">
                <Video className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                AI Video Interview Room
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Featuring the animated emerald AI voice orb (Listening, Thinking, Speaking, Idle), browser camera feed with fallback avatar, and real-time speech transcription.
              </p>
            </div>
            <span className="mt-5 flex items-center gap-1 text-xs font-bold text-emerald-700">
              Launch Room <ChevronRight className="w-4 h-4" />
            </span>
          </Link>

          {/* Card 2: Question Generator */}
          <Link
            href="/question-generator"
            className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shadow-xs">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                AI Question Synthesis
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Select company (Google, Amazon, Microsoft), role, category, and difficulty to generate realistic interview prompts with model answers and saving capabilities.
              </p>
            </div>
            <span className="mt-5 flex items-center gap-1 text-xs font-bold text-teal-700">
              Generate Questions <ChevronRight className="w-4 h-4" />
            </span>
          </Link>

          {/* Card 3: Preparation Plans */}
          <Link
            href="/preparation-plans"
            className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center shadow-xs">
                <CalendarCheck2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-slate-800 transition-colors">
                Interactive Sprint Roadmaps
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                7, 15, 30, and 45-day personalized preparation plans. Check off daily technical tasks, skip topics, and track progress curves that survive page refreshes.
              </p>
            </div>
            <span className="mt-5 flex items-center gap-1 text-xs font-bold text-slate-700">
              View Roadmaps <ChevronRight className="w-4 h-4" />
            </span>
          </Link>

          {/* Card 4: Evaluation */}
          <Link
            href="/evaluation/session_video_google_01"
            className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shadow-xs">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
                AI Answer Evaluation
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Comprehensive score breakdowns across relevance, technical correctness, clarity, communication, and structure with strengths, weaknesses, and model answers.
              </p>
            </div>
            <span className="mt-5 flex items-center gap-1 text-xs font-bold text-amber-700">
              Sample Scorecard <ChevronRight className="w-4 h-4" />
            </span>
          </Link>

          {/* Card 5: Resume Vault */}
          <Link
            href="/resume"
            className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shadow-xs">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                Resume Vault
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Drag-and-drop resume uploading, document previewing, skill tag extraction, primary resume toggling, and document renaming.
              </p>
            </div>
            <span className="mt-5 flex items-center gap-1 text-xs font-bold text-emerald-700">
              Manage Resumes <ChevronRight className="w-4 h-4" />
            </span>
          </Link>

          {/* Card 6: Analytics */}
          <Link
            href="/analytics"
            className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shadow-xs">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                Analytics & Diagnostics
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Recharts data visualizations with monthly growth bar charts, multi-dimensional competency radar maps, and skill proficiency meters.
              </p>
            </div>
            <span className="mt-5 flex items-center gap-1 text-xs font-bold text-teal-700">
              View Analytics <ChevronRight className="w-4 h-4" />
            </span>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-16 py-8 border-t border-slate-200 text-center text-xs text-slate-400">
        <p>MockMate Pro • Premium AI Interview Preparation Prototype for Subject Teachers and Evaluators</p>
        <p className="mt-1 text-[11px] text-slate-400">Built with Next.js, React 19, TypeScript, and Tailwind CSS • Client-Side Prototype</p>
      </footer>
    </div>
  );
}
