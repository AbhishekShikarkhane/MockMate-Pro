import { NextResponse } from "next/server";
import { classifyGeminiResponse } from "@/lib/geminiErrors";

export async function POST(request: Request) {
  try {
    const { prompt, model = "gemini-3.5-flash-lite" } = await request.json().catch(() => ({}));
    // Strictly use server-side GEMINI_API_KEY environment variable
    const key = (process.env.GEMINI_API_KEY || "").trim();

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

    if (key.includes("...") || key.endsWith("…") || key.length < 25) {
      return NextResponse.json(
        {
          success: false,
          errorType: "invalid_key",
          error: "The API key appears incomplete or truncated (contains '...'). In Google AI Studio, please click the Copy icon next to the key to copy the full string.",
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

    // Primary and fallback models for Google Gemini
    const modelsToTry = Array.from(
      new Set([
        model,
        "gemini-3.5-flash-lite",
        "gemini-2.5-flash-lite",
        "gemini-2.0-flash",
        "gemini-3.6-flash",
      ])
    );

    let lastError: any = null;
    let lastStatus = 502;

    for (const targetModel of modelsToTry) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`,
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

        if (res.ok) {
          const data = await res.json();
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
          return NextResponse.json({ success: true, text: rawText, modelUsed: targetModel });
        }

        const errJson = await res.json().catch(() => ({}));
        const classified = classifyGeminiResponse(res.status, errJson);
        lastStatus = res.status >= 400 && res.status < 500 ? res.status : classified.statusCode || 502;
        lastError = classified;

        // Retry next fallback model on 404 model_error or transient upstream 5xx
        const isRetriableUpstream5xx = res.status >= 500;
        if (classified.errorType !== "model_error" && !isRetriableUpstream5xx) {
          return NextResponse.json(
            {
              success: false,
              errorType: classified.errorType,
              error: classified.message,
            },
            { status: lastStatus }
          );
        }
      } catch (fetchErr: any) {
        clearTimeout(timeout);
        const classified = classifyGeminiResponse(503, null, fetchErr);
        lastStatus = 503;
        lastError = classified;
        continue;
      }
    }

    return NextResponse.json(
      {
        success: false,
        errorType: lastError?.errorType || "model_error",
        error: lastError?.message || "Requested Gemini model is not available or unsupported.",
      },
      { status: lastStatus }
    );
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
