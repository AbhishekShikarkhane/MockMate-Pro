"use client";

import React, { useState, useEffect } from "react";
import {
  Settings,
  Sliders,
  RotateCcw,
  CheckCircle2,
  Palette,
  Key,
  AlertTriangle,
  Loader2,
  Save,
  Trash2,
  Sparkles,
  Volume2,
  VolumeX,
  Camera,
  CameraOff,
  Mic,
  MicOff,
  Bell,
  BellOff,
  Video,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { storage } from "@/lib/storage";
import { authService } from "@/lib/services/authService";
import { profileService } from "@/lib/services/profileService";
import { questionService } from "@/lib/services/questionService";
import { mediaPreferencesService, DEFAULT_MEDIA_PREFERENCES } from "@/lib/services/mediaPreferencesService";
import { useAI } from "@/context/AIContext";
import { UserMediaPreferences } from "@/types";
import { ensureDatasetsInitialized } from "@/data/seed";

export default function SettingsPage() {
  const { isGeminiAvailable: isConnected, verifyConnection } = useAI();
  const [testingKey, setTestingKey] = useState(false);
  const [testResult, setTestResult] = useState<{ valid: boolean; message: string; errorType?: string } | null>(null);

  const [aiStrictness, setAiStrictness] = useState("Balanced (Senior Interviewer)");
  const [voiceSpeed, setVoiceSpeed] = useState("1.0x");
  const [theme, setTheme] = useState("light");

  const [showResetModal, setShowResetModal] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [savedSettingsMsg, setSavedSettingsMsg] = useState<string | null>(null);

  // User-scoped Media Preferences
  const [mediaPrefs, setMediaPrefs] = useState<UserMediaPreferences>(DEFAULT_MEDIA_PREFERENCES);

  useEffect(() => {
    // Purge any legacy client-stored Gemini keys so secrets never reside in browser storage
    questionService.purgeLegacyKeys();
    setAiStrictness(storage.get("mockmate_ai_strictness", "Balanced (Senior Interviewer)"));
    setVoiceSpeed(storage.get("mockmate_voice_speed", "1.0x"));
    setMediaPrefs(mediaPreferencesService.getPreferences());
  }, []);

  const handleUpdateMediaPref = <K extends keyof UserMediaPreferences>(key: K, value: UserMediaPreferences[K]) => {
    const updated = mediaPreferencesService.savePreferences({ [key]: value });
    setMediaPrefs(updated);
    setSavedSettingsMsg("Media preferences updated and saved to your candidate account.");
    setTimeout(() => setSavedSettingsMsg(null), 3000);
  };

  const handleTestServerConnection = async () => {
    setTestingKey(true);
    setTestResult(null);
    const res = await verifyConnection();
    setTestResult(res);
    setTestingKey(false);
  };

  const handleSavePreferences = () => {
    storage.set("mockmate_ai_strictness", aiStrictness);
    storage.set("mockmate_voice_speed", voiceSpeed);
    setSavedSettingsMsg(
      isConnected
        ? "Preferences saved. Server-side Gemini API integration is automatically active."
        : "Preferences saved. MockMate will use the local Curated Demo Engine."
    );
    setTimeout(() => setSavedSettingsMsg(null), 3500);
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
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {savedSettingsMsg}
          </div>
        )}

        {resetSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            Prototype state reset to clean seed baseline. Reloading page...
          </div>
        )}

        {/* Section 1: Google Gemini API Integration */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Key className="w-4 h-4 text-emerald-600" /> Google Gemini API Configuration
            </h2>
            <span
              data-testid="settings-ai-status"
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${
                isConnected
                  ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                  : "bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              {isConnected ? "Gemini API Active (Automatic)" : "Curated Demo Mode (Offline)"}
            </span>
          </div>

          <p className="text-slate-600 leading-relaxed">
            {isConnected
              ? "Server-side Google Gemini AI is detected and automatically active across Dashboard, Question Generator, Interview Practice, Video Interview, and Analytics — no manual Settings activation is needed."
              : "MockMate Pro operates seamlessly offline using its built-in Curated Demo Engine. Configure GEMINI_API_KEY in server environment (.env.local) to enable automatic live AI across the entire platform."}
          </p>

          <div className="space-y-3">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-600 text-[11px] leading-relaxed space-y-1.5">
              <p className="font-semibold text-slate-800">Server-Side Security Enforcement (<code className="text-emerald-700 font-mono">GEMINI_API_KEY</code>):</p>
              <p>
                API keys are configured strictly via the server-side <code className="text-emerald-700 font-mono font-semibold">GEMINI_API_KEY</code> environment variable in <code className="text-emerald-700 font-mono font-semibold">.env.local</code>. Keys are never persisted in browser <code className="font-mono">localStorage</code> or <code className="font-mono">sessionStorage</code>, and never transmitted in client requests.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleTestServerConnection}
                disabled={testingKey}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold transition-colors disabled:opacity-50"
              >
                {testingKey ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Verify Server Connection"}
              </button>
              <button
                type="button"
                onClick={handleSavePreferences}
                disabled={testingKey}
                className="flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all shadow-xs disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" /> Save Preferences
              </button>
            </div>

            {testResult && (
              <div
                className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-medium animate-fade-in ${
                  testResult.valid
                    ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                    : "bg-red-50 text-red-700 border-red-300"
                }`}
              >
                {testResult.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 pt-1 gap-2">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-emerald-600" /> Free tier available with no billing setup.
              </span>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-emerald-700 hover:underline"
              >
                Create API key in Google AI Studio ↗
              </a>
            </div>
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

        {/* Section 3: Interview Audio & Video Preferences */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Video className="w-4 h-4 text-emerald-600" /> Video & Audio Session Preferences
            </h2>
            <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
              User-Scoped Persistence
            </span>
          </div>

          <p className="text-slate-600 leading-relaxed">
            Configure your default camera, microphone, speech synthesis, and audio feedback behaviors for AI Video Interviews. Settings persist across page reloads and candidate sessions.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Speech Synthesis */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-emerald-600" /> AI Question Speech Readout
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Reads aloud interview prompts using speech synthesis
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleUpdateMediaPref("speechSynthesisEnabled", !mediaPrefs.speechSynthesisEnabled)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  mediaPrefs.speechSynthesisEnabled
                    ? "bg-emerald-600 text-white border-emerald-700"
                    : "bg-slate-200 text-slate-700 border-slate-300"
                }`}
              >
                {mediaPrefs.speechSynthesisEnabled ? "Enabled" : "Muted"}
              </button>
            </div>

            {/* Completion Sound */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-emerald-600" /> Completion Chime
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Plays harmonic chime upon interview evaluation
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleUpdateMediaPref("completionSoundEnabled", !mediaPrefs.completionSoundEnabled)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  mediaPrefs.completionSoundEnabled
                    ? "bg-emerald-600 text-white border-emerald-700"
                    : "bg-slate-200 text-slate-700 border-slate-300"
                }`}
              >
                {mediaPrefs.completionSoundEnabled ? "Enabled" : "Muted"}
              </button>
            </div>

            {/* Default Camera Preference */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-emerald-600" /> Default Camera State
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Initial video stream state when entering video room
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleUpdateMediaPref("cameraEnabled", !mediaPrefs.cameraEnabled)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  mediaPrefs.cameraEnabled
                    ? "bg-emerald-600 text-white border-emerald-700"
                    : "bg-slate-200 text-slate-700 border-slate-300"
                }`}
              >
                {mediaPrefs.cameraEnabled ? "On by Default" : "Off by Default"}
              </button>
            </div>

            {/* Default Mic Preference */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Mic className="w-4 h-4 text-emerald-600" /> Default Microphone State
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Initial microphone state when entering video room
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleUpdateMediaPref("microphoneEnabled", !mediaPrefs.microphoneEnabled)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  mediaPrefs.microphoneEnabled
                    ? "bg-emerald-600 text-white border-emerald-700"
                    : "bg-slate-200 text-slate-700 border-slate-300"
                }`}
              >
                {mediaPrefs.microphoneEnabled ? "Unmuted" : "Muted"}
              </button>
            </div>
          </div>
        </div>

        {/* Section 4: Visual Theme */}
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
