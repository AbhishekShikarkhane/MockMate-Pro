import { NextResponse } from "next/server";
import { classifyGeminiResponse } from "@/lib/geminiErrors";

export async function GET() {
  try {
    const envKey = (process.env.GEMINI_API_KEY || "").trim();
    if (!envKey) {
      return NextResponse.json({
        isServerConfigured: false,
        valid: false,
        message: "No server-side Gemini API key configured. Use AI Settings or Curated Demo Mode.",
      });
    }

    const isTruncated = envKey.includes("...") || envKey.endsWith("…") || envKey.length < 25;
    if (isTruncated) {
      return NextResponse.json({
        isServerConfigured: false,
        valid: false,
        errorType: "invalid_key",
        message: "Server environment GEMINI_API_KEY appears incomplete or truncated.",
      });
    }

    return NextResponse.json({
      isServerConfigured: true,
      valid: true,
      keyHint: "Server Environment Configured",
      message: "Server-side Gemini API Key configured and active.",
    });
  } catch (err) {
    return NextResponse.json({
      isServerConfigured: false,
      valid: false,
      message: "Unable to inspect server-side key configuration.",
    });
  }
}

export async function POST() {
  try {
    // Strictly read GEMINI_API_KEY from server environment — never accept browser-supplied keys
    const key = (process.env.GEMINI_API_KEY || "").trim();

    if (!key) {
      return NextResponse.json({
        valid: false,
        errorType: "empty_key",
        message: "Your Gemini API key could not be authenticated. Check your AI settings.",
      });
    }

    if (key.includes("...") || key.endsWith("…") || key.length < 25) {
      return NextResponse.json({
        valid: false,
        errorType: "invalid_key",
        message: "Server environment GEMINI_API_KEY appears incomplete or truncated.",
      });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      // Validate key through Google's real ModelService API endpoint using modern x-goog-api-key header
      // Supports both modern Google AI Studio keys (AQ...) and legacy keys (AIza...)
      const res = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models",
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key,
          },
          signal: controller.signal,
        }
      );
      clearTimeout(timeout);

      if (res.ok) {
        return NextResponse.json({
          valid: true,
          message: "Gemini API Key successfully verified and connected!",
        });
      }

      const errJson = await res.json().catch(() => ({}));
      const classified = classifyGeminiResponse(res.status, errJson);

      return NextResponse.json({
        valid: false,
        errorType: classified.errorType,
        message: classified.message,
      });
    } catch (fetchErr: any) {
      clearTimeout(timeout);
      const classified = classifyGeminiResponse(503, null, fetchErr);
      return NextResponse.json({
        valid: false,
        errorType: classified.errorType,
        message: classified.message,
      });
    }
  } catch (err: any) {
    return NextResponse.json({
      valid: false,
      errorType: "unknown",
      message: "Your Gemini API key could not be authenticated. Check your AI settings.",
    });
  }
}
