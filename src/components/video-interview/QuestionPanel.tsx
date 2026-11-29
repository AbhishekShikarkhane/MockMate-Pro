"use client";

import React, { useState, useEffect } from "react";
import {
  Mic,
  MicOff,
  ChevronLeft,
  ChevronRight,
  SkipForward,
  CheckCircle2,
  Sparkles,
  FileEdit,
  AlertCircle,
  Volume2,
} from "lucide-react";
import { InterviewQuestion } from "@/types";

interface QuestionPanelProps {
  question: InterviewQuestion;
  questionIndex: number;
  totalQuestions: number;
  initialAnswer?: string;
  isSkipped?: boolean;
  onAnswerChange?: (text: string) => void;
  onPrevious: () => void;
  onNext: () => void;
  onSkip: () => void;
  onSubmitAnswer: (answerText: string, timeSpent: number) => void;
  isSubmitting?: boolean;
  onSpeechStatusChange?: (status: "idle" | "listening" | "thinking" | "speaking") => void;
  onReplayAudio?: () => void;
}

export function QuestionPanel({
  question,
  questionIndex,
  totalQuestions,
  initialAnswer = "",
  isSkipped = false,
  onAnswerChange,
  onPrevious,
  onNext,
  onSkip,
  onSubmitAnswer,
  isSubmitting = false,
  onSpeechStatusChange,
  onReplayAudio,
}: QuestionPanelProps) {
  const [answerText, setAnswerText] = useState(initialAnswer);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [emptyWarning, setEmptyWarning] = useState(false);
  const [recognitionInstance, setRecognitionInstance] = useState<any>(null);
  const [startTime, setStartTime] = useState<number>(Date.now());

  // Restore or pre-populate answer when question changes (VID-009 / VID-003)
  useEffect(() => {
    setAnswerText(initialAnswer || "");
    setStartTime(Date.now());
    setIsRecordingVoice(false);
    setEmptyWarning(false);
  }, [question.id, initialAnswer]);

  // Setup Web Speech API if supported in browser
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        setSpeechSupported(true);
        try {
          const recog = new SpeechRecognition();
          recog.continuous = true;
          recog.interimResults = true;
          recog.lang = "en-US";

          recog.onresult = (event: any) => {
            let transcript = "";
            for (let i = event.resultIndex; i < event.results.length; i++) {
              transcript += event.results[i][0].transcript;
            }
            if (transcript) {
              setAnswerText((prev) => {
                const updated = prev ? `${prev} ${transcript.trim()}` : transcript.trim();
                onAnswerChange?.(updated);
                return updated;
              });
              if (emptyWarning) setEmptyWarning(false);
            }
          };

          recog.onerror = (e: any) => {
            console.warn("Speech recognition error:", e);
            setIsRecordingVoice(false);
            onSpeechStatusChange?.("idle");
          };

          recog.onend = () => {
            setIsRecordingVoice(false);
          };

          setRecognitionInstance(recog);
        } catch (err) {
          console.warn("Speech recognition init exception:", err);
        }
      }
    }
  }, []);

  const handleTextChange = (text: string) => {
    setAnswerText(text);
    onAnswerChange?.(text);
    if (emptyWarning) setEmptyWarning(false);
  };

  const toggleVoiceRecording = () => {
    if (isRecordingVoice) {
      if (recognitionInstance) {
        try {
          recognitionInstance.stop();
        } catch (_) {}
      }
      setIsRecordingVoice(false);
      onSpeechStatusChange?.("thinking");
      setTimeout(() => onSpeechStatusChange?.("idle"), 1000);
    } else {
      if (recognitionInstance) {
        setIsRecordingVoice(true);
        setSpeechNotice(null);
        onSpeechStatusChange?.("listening");
        try {
          recognitionInstance.start();
        } catch (err) {
          console.warn("Recognition start error:", err);
        }
      } else {
        setSpeechNotice(
          "Microphone voice transcription is not supported or permitted in this browser session. Please type your answer directly into the response editor."
        );
        setTimeout(() => setSpeechNotice(null), 6000);
      }
    }
  };

  const handleSubmit = () => {
    const trimmed = answerText.trim();
    if (!trimmed) {
      setEmptyWarning(true);
      return;
    }
    setEmptyWarning(false);

    if (isRecordingVoice && recognitionInstance) {
      try {
        recognitionInstance.stop();
      } catch (_) {}
      setIsRecordingVoice(false);
    }

    const timeSpent = Math.max(10, Math.round((Date.now() - startTime) / 1000));
    onSubmitAnswer(trimmed, timeSpent);
  };

  return (
    <div className="w-full bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 md:p-6 transition-all">
      {/* Top Question Meta & Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/60">
            {question.category}
          </span>
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${
              question.difficulty === "hard"
                ? "bg-red-50 text-red-700 border border-red-200"
                : question.difficulty === "medium"
                ? "bg-amber-50 text-amber-700 border border-amber-200"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
            }`}
          >
            {question.difficulty}
          </span>
          {isSkipped && (
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300">
              Marked as Skipped
            </span>
          )}
          {question.tags?.slice(0, 2).map((t, i) => (
            <span
              key={i}
              className="hidden sm:inline-block text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md"
            >
              #{t}
            </span>
          ))}
        </div>

        {/* Question Counter & Progress Indicators */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-600">
            Question <span className="text-emerald-700 font-bold">{questionIndex + 1}</span> of{" "}
            {totalQuestions}
          </span>
          <div className="flex items-center gap-1">
            {Array.from({ length: totalQuestions }).map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === questionIndex
                    ? "w-6 bg-emerald-600"
                    : idx < questionIndex
                    ? "w-2 bg-emerald-300"
                    : "w-2 bg-slate-200"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Question Text */}
      <div className="py-3 flex items-start justify-between gap-3">
        <h3 className="text-base md:text-lg font-semibold text-slate-900 leading-relaxed">
          {question.text}
        </h3>
        {onReplayAudio && (
          <button
            type="button"
            onClick={onReplayAudio}
            title="Read aloud question prompt"
            className="shrink-0 p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors border border-transparent hover:border-emerald-200"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Live Response & Speech Input Box */}
      <div className="relative mt-2">
        <div className="flex items-center justify-between pb-1.5 text-xs text-slate-500">
          <span className="flex items-center gap-1.5 font-medium">
            <FileEdit className="w-3.5 h-3.5 text-emerald-600" />
            {isRecordingVoice ? (
              <span className="text-red-600 font-semibold flex items-center gap-1 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-red-600 inline-block" /> Live Voice Transcription Active
              </span>
            ) : (
              "Candidate Response (Speak or Edit Below)"
            )}
          </span>
          <span className="text-[11px] text-slate-400">
            {answerText.trim()
              ? `${answerText.trim().split(/\s+/).length} words (${answerText.length} chars)`
              : "Speak or type your answer"}
          </span>
        </div>

        {speechNotice && (
          <div className="mb-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-1.5 animate-fade-in">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{speechNotice}</span>
          </div>
        )}

        {emptyWarning && (
          <div className="mb-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-1.5 animate-fade-in">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>Please enter an answer or use &apos;Skip&apos; to proceed.</span>
          </div>
        )}

        <textarea
          value={answerText}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="Speak using the microphone or type your complete structured answer here... Candidate can edit any transcription typos or terminology directly before submitting."
          rows={3}
          className={`w-full p-3.5 text-xs md:text-sm bg-slate-50/70 border rounded-xl text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all resize-none ${
            isRecordingVoice
              ? "border-red-500 ring-2 ring-red-500/10 bg-red-50/20"
              : "border-slate-200 focus:border-emerald-500"
          }`}
        />
      </div>

      {/* Bottom Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-100">
        {/* Navigation & Skip */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevious}
            disabled={questionIndex === 0}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Previous
          </button>

          <button
            type="button"
            onClick={onSkip}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors"
          >
            <SkipForward className="w-3.5 h-3.5 text-amber-700" /> Skip Question
          </button>
        </div>

        {/* Voice push-to-talk & Submit */}
        <div className="flex items-center gap-2">
          {/* Push-to-Talk / Toggle Recording Button */}
          <button
            type="button"
            onClick={toggleVoiceRecording}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              isRecordingVoice
                ? "bg-red-600 text-white animate-pulse shadow-xs shadow-red-600/30"
                : "bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100"
            }`}
          >
            {isRecordingVoice ? (
              <>
                <MicOff className="w-3.5 h-3.5" /> Stop Voice Recording
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5 text-emerald-600" /> Speak Answer
              </>
            )}
          </button>

          {/* Submit & Next / Finish button */}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs md:text-sm font-semibold shadow-xs shadow-emerald-600/30 transition-all hover:shadow-md hover:shadow-emerald-600/20 active:scale-98 disabled:opacity-50 disabled:pointer-events-none"
          >
            {isSubmitting ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" /> Evaluating...
              </>
            ) : questionIndex === totalQuestions - 1 ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> Review & Finish Interview
              </>
            ) : (
              <>
                Save & Next <ChevronRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
