"use client";

import React from "react";
import { Sparkles, Mic, Volume2, AlertCircle, Loader2 } from "lucide-react";

export type AIOrbState = "idle" | "listening" | "thinking" | "speaking" | "error";

interface AIOrbProps {
  state: AIOrbState;
  interviewerName?: string;
  subtitle?: string;
  aiMode?: "gemini" | "local" | "unavailable";
  onReplayAudio?: () => void;
}

export function AIOrb({
  state = "idle",
  interviewerName = "Elena (Senior Technical Interviewer)",
  subtitle,
  aiMode = "local",
  onReplayAudio,
}: AIOrbProps) {
  const getStateConfig = () => {
    switch (state) {
      case "listening":
        return {
          label: "Listening to you...",
          badgeBg: "bg-emerald-50 text-emerald-800 border-emerald-300",
          icon: Mic,
          pulseClass: "animate-orb-listening",
          coreGradient: "from-emerald-400 via-emerald-500 to-teal-700",
          glowColor: "rgba(16, 185, 129, 0.4)",
          caption: "Speak naturally. MockMate AI is listening to your answer.",
        };
      case "thinking":
        return {
          label: "Analyzing response...",
          badgeBg: "bg-amber-50 text-amber-800 border-amber-300",
          icon: Loader2,
          pulseClass: "animate-orb-thinking",
          coreGradient: "from-teal-400 via-emerald-600 to-emerald-800",
          glowColor: "rgba(5, 150, 105, 0.5)",
          caption: "Synthesizing answer structure, technical depth, and key metrics...",
        };
      case "speaking":
        return {
          label: "Interviewer Speaking",
          badgeBg: "bg-emerald-100 text-emerald-900 border-emerald-400",
          icon: Volume2,
          pulseClass: "animate-orb-speaking",
          coreGradient: "from-emerald-300 via-emerald-500 to-green-700",
          glowColor: "rgba(16, 185, 129, 0.6)",
          caption: subtitle || "Please listen carefully to the question prompt.",
        };
      case "error":
        return {
          label: "Connection Interrupted",
          badgeBg: "bg-red-50 text-red-800 border-red-300",
          icon: AlertCircle,
          pulseClass: "",
          coreGradient: "from-rose-400 via-red-500 to-red-700",
          glowColor: "rgba(239, 68, 68, 0.4)",
          caption: "Microphone or network sync issue detected. Please check permissions.",
        };
      case "idle":
      default:
        return {
          label: "Interviewer Ready",
          badgeBg: "bg-slate-100 text-slate-800 border-slate-200",
          icon: Sparkles,
          pulseClass: "",
          coreGradient: "from-emerald-400 via-emerald-600 to-teal-800",
          glowColor: "rgba(16, 185, 129, 0.3)",
          caption: "Session ready. Tap start or answer the question to begin.",
        };
    }
  };

  const config = getStateConfig();
  const Icon = config.icon;

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-full min-h-[380px] p-6 bg-gradient-to-b from-white via-emerald-50/20 to-slate-50/50 rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden select-none">
      {/* Background ambient lighting */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        <div
          className="w-72 h-72 rounded-full blur-3xl opacity-30 transition-all duration-700"
          style={{ backgroundColor: config.glowColor }}
        />
      </div>

      {/* Top Interviewer Label & Honest Mode */}
      <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 z-10">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
          <span className="text-xs font-semibold text-slate-700">{interviewerName}</span>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${
              aiMode === "gemini"
                ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                : aiMode === "unavailable"
                ? "bg-amber-100 text-amber-800 border border-amber-300"
                : "bg-teal-50 text-teal-800 border border-teal-200"
            }`}
          >
            {aiMode === "gemini"
              ? "Gemini Mode"
              : aiMode === "unavailable"
              ? "Offline Demo"
              : "Deterministic Engine"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {onReplayAudio && (
            <button
              type="button"
              onClick={onReplayAudio}
              title="Replay question read-aloud"
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-emerald-700 hover:border-emerald-300 text-[11px] font-semibold transition-colors shadow-2xs"
            >
              <Volume2 className="w-3.5 h-3.5" /> Replay
            </button>
          )}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${config.badgeBg} transition-all duration-300`}
          >
            <Icon className={`w-3.5 h-3.5 ${state === "thinking" ? "animate-spin" : ""}`} />
            <span>{config.label}</span>
          </div>
        </div>
      </div>

      {/* Main AI Orb Centerpiece */}
      <div className="relative flex items-center justify-center my-auto py-8">
        {/* Expanding concentric voice ripples for speaking state */}
        {state === "speaking" && (
          <>
            <div className="absolute w-52 h-52 rounded-full border border-emerald-400/40 animate-ripple pointer-events-none" />
            <div className="absolute w-64 h-64 rounded-full border border-emerald-300/30 animate-ripple pointer-events-none [animation-delay:0.7s]" />
          </>
        )}

        {/* Listening soft outer ring */}
        {state === "listening" && (
          <div className="absolute w-48 h-48 rounded-full border-2 border-dashed border-emerald-400/50 animate-spin [animation-duration:18s] pointer-events-none" />
        )}

        {/* Thinking rotating halo */}
        {state === "thinking" && (
          <div className="absolute w-44 h-44 rounded-full bg-gradient-to-tr from-emerald-400/20 via-teal-300/40 to-transparent animate-spin [animation-duration:4s] pointer-events-none" />
        )}

        {/* Core Sphere */}
        <div
          className={`relative w-36 h-36 md:w-40 md:h-40 rounded-full bg-gradient-to-br ${config.coreGradient} shadow-2xl transition-all duration-500 flex items-center justify-center cursor-default ${config.pulseClass}`}
          style={{
            boxShadow: `0 0 50px 10px ${config.glowColor}, inset 0 0 30px rgba(255, 255, 255, 0.45)`,
          }}
        >
          {/* Inner Light Reflection / Glint */}
          <div className="absolute top-3 left-4 w-12 h-6 rounded-full bg-white/40 blur-xs rotate-[-25deg]" />

          {/* Core harmonic waveform icon in center */}
          <div className="flex items-center gap-1 text-white/90">
            {state === "speaking" ? (
              <div className="flex items-center gap-1.5 h-8">
                <span className="w-1 bg-white rounded-full equalizer-bar-1" />
                <span className="w-1 bg-white rounded-full equalizer-bar-2" />
                <span className="w-1 bg-white rounded-full equalizer-bar-3" />
                <span className="w-1 bg-white rounded-full equalizer-bar-4" />
                <span className="w-1 bg-white rounded-full equalizer-bar-5" />
              </div>
            ) : state === "listening" ? (
              <Mic className="w-8 h-8 text-white/90 animate-pulse" />
            ) : state === "thinking" ? (
              <Sparkles className="w-8 h-8 text-white/90 animate-spin [animation-duration:6s]" />
            ) : (
              <div className="w-4 h-4 rounded-full bg-white/70 shadow-xs" />
            )}
          </div>
        </div>
      </div>

      {/* Subtitle / Live voice caption */}
      <div className="w-full max-w-md text-center mt-auto z-10">
        <p className="text-xs md:text-sm text-slate-600 italic px-4 py-2 bg-white/80 backdrop-blur-xs rounded-xl border border-slate-200/60 shadow-2xs">
          "{config.caption}"
        </p>
      </div>
    </div>
  );
}
