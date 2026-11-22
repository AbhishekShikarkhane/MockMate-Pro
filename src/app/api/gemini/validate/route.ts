import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const key = (body?.apiKey || "").trim();

    if (!key) {
      return NextResponse.json({
        valid: false,
        message: "API key is required. Please paste your Google Gemini API key.",
      });
    }

    // Helpful check for common token mismatch
    if (key.startsWith("AQ.")) {
      return NextResponse.json({
        valid: false,
        message:
          "Invalid Key Format: The key you entered starts with 'AQ.', which appears to be an OAuth/CLI credential token rather than an API Key. Google Gemini API keys start with 'AIzaSy...' and can be generated for free at https://aistudio.google.com/app/apikey",
      });
    }

    if (!key.startsWith("AIzaSy") && key.length < 25) {
      return NextResponse.json({
        valid: false,
        message:
          "Invalid Key Format: Google Gemini API keys typically start with 'AIzaSy...' (39 characters). Please retrieve your key from Google AI Studio.",
      });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: "Respond with the single word: OK" }] }],
          }),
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
      const status = res.status;
      const apiMessage = errJson.error?.message || res.statusText;

      if (status === 403 || status === 400) {
        return NextResponse.json({
          valid: false,
          message: `Google API rejected this key (HTTP ${status}): ${apiMessage}. Please check that you copied a valid key from Google AI Studio (aistudio.google.com).`,
        });
      }

      return NextResponse.json({
        valid: false,
        message: `Validation failed (HTTP ${status}): ${apiMessage}`,
      });
    } catch (fetchErr: any) {
      clearTimeout(timeout);
      if (fetchErr.name === "AbortError") {
        return NextResponse.json({
          valid: false,
          message: "Connection timed out contacting Google Gemini API. Please check your internet connection.",
        });
      }
      return NextResponse.json({
        valid: false,
        message: `Network error connecting to Gemini API: ${fetchErr.message || "Failed to reach Google servers"}`,
      });
    }
  } catch (err: any) {
    return NextResponse.json({
      valid: false,
      message: `Request error: ${err.message}`,
    });
  }
}
