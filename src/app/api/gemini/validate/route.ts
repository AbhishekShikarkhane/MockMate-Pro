import { NextResponse } from "next/server";
import { classifyGeminiResponse } from "@/lib/geminiErrors";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const key = (body?.apiKey || "").trim();

    if (!key) {
      return NextResponse.json({
        valid: false,
        errorType: "empty_key",
        message: "Your Gemini API key could not be authenticated. Check your AI settings.",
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
