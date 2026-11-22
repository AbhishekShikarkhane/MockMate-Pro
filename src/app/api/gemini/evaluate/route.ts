import { NextResponse } from "next/server";
import { classifyGeminiResponse } from "@/lib/geminiErrors";

export async function POST(request: Request) {
  try {
    const { apiKey, prompt, model = "gemini-1.5-flash" } = await request.json().catch(() => ({}));
    const key = (apiKey || "").trim();

    if (!key) {
      return NextResponse.json(
        {
          success: false,
          errorType: "empty_key",
          error: "Your Gemini API key could not be authenticated. Check your AI settings.",
        },
        { status: 400 }
      );
    }

    if (!prompt) {
      return NextResponse.json(
        { success: false, errorType: "bad_request", error: "Prompt is required." },
        { status: 400 }
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
      // Modern Google Gemini API request via standard x-goog-api-key header
      // Supports both modern Google AI Studio keys (AQ...) and legacy keys (AIza...)
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
          signal: controller.signal,
        }
      );
      clearTimeout(timeout);

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        const classified = classifyGeminiResponse(res.status, errJson);
        return NextResponse.json(
          {
            success: false,
            errorType: classified.errorType,
            error: classified.message,
          },
          { status: res.status >= 400 && res.status < 500 ? res.status : 500 }
        );
      }

      const data = await res.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      return NextResponse.json({ success: true, text: rawText });
    } catch (fetchErr: any) {
      clearTimeout(timeout);
      const classified = classifyGeminiResponse(503, null, fetchErr);
      return NextResponse.json(
        {
          success: false,
          errorType: classified.errorType,
          error: classified.message,
        },
        { status: 503 }
      );
    }
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        errorType: "unknown",
        error: "Your Gemini API key could not be authenticated. Check your AI settings.",
      },
      { status: 500 }
    );
  }
}
