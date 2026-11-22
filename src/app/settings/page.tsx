"use client";

import React, { useState, useEffect } from "react";
import {
  Settings,
  User,
  Sliders,
  RotateCcw,
  CheckCircle2,
  Shield,
  Palette,
  Volume2,
  Key,
  Info,
  AlertTriangle,
  Loader2,
  Save,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { storage } from "@/lib/storage";
import { authService } from "@/lib/services/authService";
import { profileService } from "@/lib/services/profileService";
import { questionService } from "@/lib/services/questionService";
import { ensureDatasetsInitialized } from "@/data/seed";

export default function SettingsPage() {
  const [apiKey, setApiKey] = useState("");
  const [testingKey, setTestingKey] = useState(false);
  const [testResult, setTestResult] = useState<{ valid: boolean; message: string } | null>(null);

  const [aiStrictness, setAiStrictness] = useState("Balanced (Senior Interviewer)");
  const [voiceSpeed, setVoiceSpeed] = useState("1.0x");
  const [theme, setTheme] = useState("light");

  const [showResetModal, setShowResetModal] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [savedSettingsMsg, setSavedSettingsMsg] = useState(false);

  useEffect(() => {
    setApiKey(questionService.getSavedApiKey());
    setAiStrictness(storage.get("mockmate_ai_strictness", "Balanced (Senior Interviewer)"));
    setVoiceSpeed(storage.get("mockmate_voice_speed", "1.0x"));
  }, []);

  const handleSaveApiKey = () => {
    questionService.saveApiKey(apiKey);
    storage.set("mockmate_ai_strictness", aiStrictness);
    storage.set("mockmate_voice_speed", voiceSpeed);
    setSavedSettingsMsg(true);
    setTimeout(() => setSavedSettingsMsg(false), 3000);
  };

  const handleTestApiKey = async () => {
    setTestingKey(true);
    setTestResult(null);
    const res = await questionService.testGeminiApiKey(apiKey);
    setTestResult(res);
    setTestingKey(false);
  };

  const handleConfirmReset = () => {
    storage.clearAll();
    authService.loginAsDemo();
    profileService.resetToDefault();
    ensureDatasetsInitialized();
    setShowResetModal(false);
    setResetSuccess(true);
    setTimeout(() => {
      window.location.reload();
    }, 1500);
  };

  return (
    <AppShell>
      <div className="max-w-3xl space-y-6">
        {/* Header */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
            <Settings className="w-3.5 h-3.5 text-emerald-600" />
            Preferences & Configuration
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
            Application Settings
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your AI interviewer strictness, appearance, Google Gemini API connectivity, and local demo data state.
          </p>
        </div>

        {savedSettingsMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Settings and API configuration saved successfully!
          </div>
        )}

        {resetSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Prototype state reset to clean seed baseline. Reloading page...
          </div>
        )}

        {/* Section 1: Google Gemini API Integration */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Key className="w-4 h-4 text-emerald-600" /> Google Gemini API Configuration
            </h2>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              Optional (Commercial SaaS Extension)
            </span>
          </div>

          <p className="text-slate-600 leading-relaxed">
            By default, MockMate Pro uses an offline, deterministic question and evaluation synthesis engine. You can optionally connect your own Google Gemini API key to activate real LLM responses in Question Synthesis and Video Evaluation.
          </p>

          <div className="space-y-2">
            <label className="block text-slate-700 font-semibold">Gemini API Key</label>
            <div className="flex gap-2">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setTestResult(null);
                }}
                placeholder="AIzaSy... (Paste your Google Gemini API key here)"
                className="flex-1 p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-mono text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <button
                type="button"
                onClick={handleTestApiKey}
                disabled={testingKey || !apiKey.trim()}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold transition-colors disabled:opacity-50"
              >
                {testingKey ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Verify Key"}
              </button>
              <button
                type="button"
                onClick={handleSaveApiKey}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all shadow-xs"
              >
                <Save className="w-3.5 h-3.5" /> Save
              </button>
            </div>

            {/* Instant format hint if token starts with AQ. */}
            {apiKey.startsWith("AQ.") && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Token format note:</p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    This value starts with <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">AQ.</code>, which is an OAuth authorization / CLI credential token, not a Gemini API key. Google Gemini API keys start with <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">AIzaSy...</code>.
                  </p>
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block mt-1.5 text-[11px] font-bold text-amber-900 underline hover:text-amber-950"
                  >
                    Get a free Gemini API key from Google AI Studio →
                  </a>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span>Need an API key?</span>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-emerald-700 hover:underline"
              >
                Create free key in Google AI Studio (takes 10 seconds) ↗
              </a>
            </div>

            {testResult && (
              <div
                className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-medium animate-fade-in ${
                  testResult.valid
                    ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                    : "bg-red-50 text-red-700 border-red-300"
                }`}
              >
                {testResult.valid ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-red-600" />}
                {testResult.message}
              </div>
            )}
          </div>
        </div>

        {/* Section 2: AI Evaluation Tuning */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4 text-xs">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Sliders className="w-4 h-4 text-emerald-600" /> AI Interviewer Strictness & Persona
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Evaluation Strictness</label>
              <select
                value={aiStrictness}
                onChange={(e) => setAiStrictness(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
              >
                <option value="Lenient">Lenient (Junior Friendly)</option>
                <option value="Balanced (Senior Interviewer)">Balanced (Senior Interviewer)</option>
                <option value="Bar Raiser (Strict FAANG Grade)">Bar Raiser (Strict FAANG Grade)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">AI Voice Speech Rate</label>
              <select
                value={voiceSpeed}
                onChange={(e) => setVoiceSpeed(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
              >
                <option value="0.9x">0.9x (Deliberate & Clear)</option>
                <option value="1.0x">1.0x (Standard Conversational)</option>
                <option value="1.15x">1.15x (Fast Paced)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Visual Theme */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4 text-xs">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Palette className="w-4 h-4 text-emerald-600" /> Design System & Color Palette
          </h2>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">Theme Scheme</label>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 p-3 rounded-xl border border-emerald-300 bg-emerald-50/50 cursor-pointer">
                <input
                  type="radio"
                  name="theme"
                  checked={theme === "light"}
                  onChange={() => setTheme("light")}
                  className="text-emerald-600"
                />
                <span className="font-semibold text-slate-800">
                  MockMate Pure Light (Default — Neutral Surfaces & Emerald Accents)
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Section 4: Reset Prototype State with Confirmation Modal */}
        <div className="p-6 bg-red-50/40 rounded-2xl border border-red-200 shadow-2xs space-y-3 text-xs">
          <h2 className="text-sm font-bold text-red-950 flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-red-600" /> Reset Demo Prototype Data
          </h2>
          <p className="text-slate-600 leading-relaxed">
            Resets all user-created questions, customized preparation roadmaps, interview records, and uploaded candidate resumes back to the initial evaluator demonstration baseline.
          </p>

          <button
            onClick={() => setShowResetModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Prototype Data...
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0 border border-red-200">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Confirm Prototype Reset</h3>
                <p className="text-slate-500">This action requires confirmation.</p>
              </div>
            </div>

            <p className="text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
              Are you sure you want to reset all prototype records? Any custom preparation plans, uploaded resumes, and interview evaluations you have created will be wiped and restored to the default demo state.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReset}
                className="px-4 py-2 rounded-xl font-bold bg-red-600 hover:bg-red-700 text-white shadow-xs transition-all"
              >
                Yes, Reset All Data
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
