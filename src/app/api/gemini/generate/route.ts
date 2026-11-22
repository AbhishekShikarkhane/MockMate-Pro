import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { apiKey, prompt } = await request.json();
    const key = (apiKey || "").trim();

    if (!key) {
      return NextResponse.json(
        { success: false, error: "No Gemini API key provided." },
        { status: 400 }
      );
    }

    if (!prompt) {
      return NextResponse.json(
        { success: false, error: "Prompt is required." },
        { status: 400 }
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
          signal: controller.signal,
        }
      );
      clearTimeout(timeout);

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        return NextResponse.json({
          success: false,
          error: errJson.error?.message || `Google API returned status ${res.status}`,
        });
      }

      const data = await res.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      return NextResponse.json({ success: true, text: rawText });
    } catch (fetchErr: any) {
      clearTimeout(timeout);
      return NextResponse.json({
        success: false,
        error: fetchErr.name === "AbortError"
          ? "Request timed out waiting for Gemini API."
          : `Network error: ${fetchErr.message}`,
      });
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
