"use client";

import React, { useRef, useState, useEffect } from "react";
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  User,
  Settings2,
  RefreshCw,
  Sliders,
  Check,
  AlertCircle,
} from "lucide-react";
import { authService } from "@/lib/services/authService";
import { fileStorage } from "@/lib/indexedDb";

interface WebcamFeedProps {
  isRecording?: boolean;
  recordingDuration?: number;
  cameraEnabled?: boolean;
  micEnabled?: boolean;
  onCameraToggle?: (enabled: boolean) => void;
  onMicToggle?: (enabled: boolean) => void;
  onAudioLevelChange?: (level: number) => void;
  onRecordingComplete?: (blob: Blob) => void;
  onPermissionStatusChange?: (status: { video: boolean; audio: boolean; error: string | null }) => void;
  autoStart?: boolean;
}

export function WebcamFeed({
  isRecording = false,
  recordingDuration = 0,
  cameraEnabled: externalCameraEnabled,
  micEnabled: externalMicEnabled,
  onCameraToggle,
  onMicToggle,
  onAudioLevelChange,
  onRecordingComplete,
  onPermissionStatusChange,
  autoStart = true,
}: WebcamFeedProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [hasCamera, setHasCamera] = useState(false);
  const [internalCameraEnabled, setInternalCameraEnabled] = useState(true);
  const [internalMicEnabled, setInternalMicEnabled] = useState(true);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [showSettings, setShowSettings] = useState(false);

  const cameraEnabled = externalCameraEnabled !== undefined ? externalCameraEnabled : internalCameraEnabled;
  const micEnabled = externalMicEnabled !== undefined ? externalMicEnabled : internalMicEnabled;

  const currentUser = authService.getCurrentUser();

  const startMedia = async () => {
    try {
      setPermissionError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const err = "Camera and microphone API not supported in this browser environment.";
        setPermissionError(err);
        onPermissionStatusChange?.({ video: false, audio: false, error: err });
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setHasCamera(true);
      onPermissionStatusChange?.({ video: true, audio: true, error: null });

      // Apply initial track states
      stream.getVideoTracks().forEach((track) => {
        track.enabled = cameraEnabled;
      });
      stream.getAudioTracks().forEach((track) => {
        track.enabled = micEnabled;
      });

      // Web Audio API for real-time mic amplitude
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          audioContextRef.current = audioCtx;
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          analyserRef.current = analyser;

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const updateLevel = () => {
            if (analyserRef.current && micEnabled) {
              analyserRef.current.getByteFrequencyData(dataArray);
              let sum = 0;
              for (let i = 0; i < dataArray.length; i++) {
                sum += dataArray[i];
              }
              const average = sum / dataArray.length;
              const normalized = Math.min(100, Math.round((average / 128) * 100));
              setAudioLevel(normalized);
              onAudioLevelChange?.(normalized);
            } else {
              setAudioLevel(0);
            }
            animFrameRef.current = requestAnimationFrame(updateLevel);
          };
          updateLevel();
        }
      } catch (audioErr) {
        console.warn("Web Audio meter initialization skipped:", audioErr);
      }
    } catch (err: any) {
      console.warn("Webcam access rejected or unavailable:", err);
      setHasCamera(false);
      const isDenied = err.name === "NotAllowedError" || err.name === "PermissionDeniedError";
      const errMsg = isDenied
        ? "Camera/Mic permission denied by browser. Interactive fallback avatar active."
        : "Camera device not detected or unavailable. Interactive fallback avatar active.";
      setPermissionError(errMsg);
      onPermissionStatusChange?.({ video: false, audio: false, error: errMsg });
    }
  };

  useEffect(() => {
    if (autoStart) {
      startMedia();
    }

    // Monitor device disconnection (Section 4.B.6)
    const handleDeviceChange = async () => {
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const hasVideo = devices.some((d) => d.kind === "videoinput");
          if (!hasVideo && hasCamera) {
            setHasCamera(false);
            setPermissionError("Camera device disconnected. Interactive fallback avatar active.");
          }
        } catch (_) {}
      }
    };

    if (navigator.mediaDevices?.addEventListener) {
      navigator.mediaDevices.addEventListener("devicechange", handleDeviceChange);
    }

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
      }
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
      if (navigator.mediaDevices?.removeEventListener) {
        navigator.mediaDevices.removeEventListener("devicechange", handleDeviceChange);
      }
    };
  }, [autoStart]);

  // Synchronize cameraEnabled state with live tracks
  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.getVideoTracks().forEach((track) => {
        track.enabled = cameraEnabled;
      });
    }
  }, [cameraEnabled]);

  // Synchronize micEnabled state with live tracks
  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = micEnabled;
      });
    }
  }, [micEnabled]);

  // Handle optional recording via MediaRecorder when isRecording changes
  useEffect(() => {
    if (isRecording && streamRef.current && typeof MediaRecorder !== "undefined") {
      try {
        recordedChunksRef.current = [];
        const recorder = new MediaRecorder(streamRef.current);
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            recordedChunksRef.current.push(e.data);
          }
        };
        recorder.onstop = () => {
          if (recordedChunksRef.current.length > 0) {
            const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
            onRecordingComplete?.(blob);
            fileStorage.saveRecording(`rec_${Date.now()}`, blob);
          }
        };
        recorder.start(1000);
        mediaRecorderRef.current = recorder;
      } catch (e) {
        console.warn("MediaRecorder start failed:", e);
      }
    } else if (!isRecording && mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {
        console.warn("MediaRecorder stop error:", e);
      }
    }
  }, [isRecording]);

  const toggleCamera = () => {
    const nextState = !cameraEnabled;
    setInternalCameraEnabled(nextState);
    if (streamRef.current) {
      streamRef.current.getVideoTracks().forEach((track) => {
        track.enabled = nextState;
      });
    }
    onCameraToggle?.(nextState);
  };

  const toggleMic = () => {
    const nextState = !micEnabled;
    setInternalMicEnabled(nextState);
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = nextState;
      });
    }
    onMicToggle?.(nextState);
  };

  const formatSecs = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-full min-h-[380px] bg-slate-900 rounded-2xl border border-slate-700/80 shadow-md overflow-hidden select-none">
      {/* Real Video Element */}
      {hasCamera && cameraEnabled ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover scale-x-[-1]"
        />
      ) : (
        /* Fallback Candidate Avatar (VID-001 / VID-006) */
        <div className="flex flex-col items-center justify-center gap-4 text-center p-6 text-white">
          <div className="relative">
            <div
              className={`w-28 h-28 rounded-full bg-slate-800 border-2 border-emerald-500/80 flex items-center justify-center text-3xl font-bold text-emerald-400 overflow-hidden shadow-lg transition-transform ${
                audioLevel > 15 ? "scale-105 ring-4 ring-emerald-500/40" : ""
              }`}
            >
              {currentUser?.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                currentUser?.name?.charAt(0) || <User className="w-12 h-12 text-slate-400" />
              )}
            </div>

            {/* Audio level pulsing indicator ring */}
            {micEnabled && audioLevel > 10 && (
              <span
                className="absolute inset-0 rounded-full border border-emerald-400 animate-ping pointer-events-none"
                style={{ animationDuration: "1.2s" }}
              />
            )}
          </div>

          <div>
            <h4 className="text-base font-semibold text-white">
              {currentUser?.name || "Candidate"}
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              {!hasCamera
                ? "Interactive fallback avatar active (audio/text-only mode)"
                : cameraEnabled
                ? "Connecting video device..."
                : "Camera disabled by candidate"}
            </p>
            {permissionError && (
              <p className="text-[11px] text-amber-300 mt-2 max-w-xs bg-slate-800/90 border border-amber-500/30 px-3 py-1.5 rounded-lg flex items-center gap-1.5 mx-auto text-left">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                <span>{permissionError}</span>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Top Header Overlay: Candidate Label & REC Indicator */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10 pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/80 backdrop-blur-md border border-slate-700/60 text-white text-xs font-medium">
          <span className={`w-2 h-2 rounded-full ${hasCamera && cameraEnabled ? "bg-emerald-400" : "bg-amber-400"}`} />
          <span>{currentUser?.name || "Candidate (You)"}</span>
        </div>

        {isRecording && (
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-950/80 backdrop-blur-md border border-red-500/60 text-red-200 text-xs font-semibold animate-pulse">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            <span>REC {formatSecs(recordingDuration)}</span>
          </div>
        )}
      </div>

      {/* Bottom Floating Control Bar */}
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between z-10">
        {/* Live Audio Level Meter */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 backdrop-blur-md border border-slate-700/60 text-white text-xs">
          <Mic className={`w-3.5 h-3.5 ${micEnabled ? "text-emerald-400" : "text-slate-500"}`} />
          <div className="flex items-end gap-0.5 h-3.5 w-12">
            {[20, 40, 60, 80, 100].map((threshold, idx) => (
              <span
                key={idx}
                className={`w-1.5 rounded-xs transition-all duration-75 ${
                  audioLevel >= threshold && micEnabled
                    ? threshold > 80
                      ? "bg-amber-400"
                      : "bg-emerald-400"
                    : "bg-slate-700"
                }`}
                style={{ height: `${(idx + 1) * 20}%` }}
              />
            ))}
          </div>
        </div>

        {/* Media Control Toggles (VID-006 / VID-007) */}
        <div className="flex items-center gap-2 bg-slate-900/80 backdrop-blur-md border border-slate-700/60 p-1 rounded-xl">
          <button
            type="button"
            onClick={toggleCamera}
            title={cameraEnabled ? "Disable Camera" : "Enable Camera"}
            className={`flex items-center justify-center w-8 h-8 rounded-lg text-xs transition-colors ${
              cameraEnabled
                ? "bg-slate-800 text-white hover:bg-slate-700"
                : "bg-red-600/80 text-white hover:bg-red-600"
            }`}
          >
            {cameraEnabled ? <Camera className="w-4 h-4" /> : <CameraOff className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={toggleMic}
            title={micEnabled ? "Mute Microphone" : "Unmute Microphone"}
            className={`flex items-center justify-center w-8 h-8 rounded-lg text-xs transition-colors ${
              micEnabled
                ? "bg-slate-800 text-white hover:bg-slate-700"
                : "bg-red-600/80 text-white hover:bg-red-600"
            }`}
          >
            {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShowSettings(!showSettings)}
            title="AV Settings"
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 text-xs transition-colors"
          >
            <Settings2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Settings Dialog Overlay */}
      {showSettings && (
        <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm z-30 p-6 flex flex-col justify-between text-white animate-fade-in">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h4 className="text-sm font-semibold flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" /> Camera & Audio Settings
              </h4>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Video Input Source</label>
                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 flex items-center justify-between">
                  <span>HD Web Camera ({hasCamera ? (cameraEnabled ? "Connected" : "Toggled Off") : "Fallback Avatar Active"})</span>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Microphone Input Source</label>
                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 flex items-center justify-between">
                  <span>Microphone Audio Feed ({micEnabled ? "Active" : "Muted"})</span>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                </div>
              </div>

              <div className="p-3 bg-emerald-950/40 border border-emerald-600/30 rounded-xl text-emerald-300 text-[11px] leading-relaxed">
                MockMate Pro conducts live client-side audio level and video device checks without transmitting raw video feeds to external services without consent.
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                startMedia();
                setShowSettings(false);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-500"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Re-sync Devices
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
