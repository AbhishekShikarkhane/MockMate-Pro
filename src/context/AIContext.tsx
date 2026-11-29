"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { aiService, AICapabilityStatus } from "@/lib/services/aiService";
import { GeminiErrorCategory } from "@/lib/geminiErrors";

interface AIContextValue {
  status: AICapabilityStatus;
  isGeminiAvailable: boolean;
  aiMode: "gemini" | "local";
  isLoading: boolean;
  refreshStatus: (forceRefresh?: boolean) => Promise<AICapabilityStatus>;
  verifyConnection: () => Promise<{ valid: boolean; errorType?: GeminiErrorCategory; message: string }>;
}

const AIContext = createContext<AIContextValue | undefined>(undefined);

export function AIProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AICapabilityStatus>(() => aiService.getStatus());

  useEffect(() => {
    const unsubscribe = aiService.subscribe(setStatus);
    void aiService.ensureInitialized(false);
    return unsubscribe;
  }, []);

  const refreshStatus = useCallback((forceRefresh: boolean = false) => {
    return aiService.ensureInitialized(forceRefresh);
  }, []);

  const verifyConnection = useCallback(() => {
    return aiService.verifyServerConnection();
  }, []);

  return (
    <AIContext.Provider
      value={{
        status,
        isGeminiAvailable: status.available,
        aiMode: status.mode,
        isLoading: status.loading,
        refreshStatus,
        verifyConnection,
      }}
    >
      {children}
    </AIContext.Provider>
  );
}

export function useAI(): AIContextValue {
  const ctx = useContext(AIContext);
  if (!ctx) {
    // Graceful fallback if rendered outside AIProvider (e.g. isolated unit tests)
    const snapshot = aiService.getStatus();
    return {
      status: snapshot,
      isGeminiAvailable: snapshot.available,
      aiMode: snapshot.mode,
      isLoading: snapshot.loading,
      refreshStatus: (forceRefresh = false) => aiService.ensureInitialized(forceRefresh),
      verifyConnection: () => aiService.verifyServerConnection(),
    };
  }
  return ctx;
}
