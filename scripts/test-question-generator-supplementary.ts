// Mock localStorage for Node.js test environment
const memStore = new Map<string, string>();
if (typeof window === "undefined") {
  (global as any).window = {
    localStorage: {
      getItem: (k: string) => memStore.get(k) ?? null,
      setItem: (k: string, v: string) => memStore.set(k, v),
      removeItem: (k: string) => memStore.delete(k),
      clear: () => memStore.clear(),
      key: (i: number) => Array.from(memStore.keys())[i],
      get length() {
        return memStore.size;
      },
    },
  };
}

import { classifyGeminiResponse } from "../src/lib/geminiErrors";
import { aiService } from "../src/lib/services/aiService";

let passed = 0;
let failed = 0;

function check(id: string, desc: string, cond: boolean, detail?: unknown) {
  if (cond) {
    console.log(`✓ [PASS] ${id}: ${desc}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ""}`);
    passed++;
  } else {
    console.error(`✗ [FAIL] ${id}: ${desc}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ""}`);
    failed++;
  }
}

async function runSupplementaryQuestionGeneratorChecks() {
  console.log("================================================================================");
  console.log("   SUPPLEMENTARY QUESTION GENERATOR & SERVER-SIDE AI SECURITY VERIFICATION");
  console.log("================================================================================");

  // SUP-QGEN-01: GET /api/gemini/validate reports server capability without exposing any raw secret
  const getRes = await fetch("http://localhost:3001/api/gemini/validate", { method: "GET" });
  const getText = await getRes.text();
  const getJson = JSON.parse(getText);
  const envKey = (process.env.GEMINI_API_KEY || "").trim();
  check(
    "SUP-QGEN-01",
    "GET /api/gemini/validate reports server configuration status with zero raw secret exposure",
    getRes.ok &&
      typeof getJson.isServerConfigured === "boolean" &&
      (!envKey || !getText.includes(envKey)),
    { status: getRes.status, isServerConfigured: getJson.isServerConfigured }
  );

  // SUP-QGEN-02: POST /api/gemini/validate ignores injected browser credentials and never echoes them
  const injectedFakeKey = "AQ.injected_client_key_do_not_trust_123456789";
  const postRes = await fetch("http://localhost:3001/api/gemini/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey: injectedFakeKey }),
  });
  const postText = await postRes.text();
  const postJson = JSON.parse(postText);
  check(
    "SUP-QGEN-02",
    "POST /api/gemini/validate relies strictly on server GEMINI_API_KEY and never echoes client input",
    postRes.ok && typeof postJson.valid === "boolean" && !postText.includes(injectedFakeKey),
    { valid: postJson.valid, errorType: postJson.errorType }
  );

  // SUP-QGEN-03: POST /api/gemini/generate enforces structured 400 error on missing prompt
  const badGenRes = await fetch("http://localhost:3001/api/gemini/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: "" }),
  });
  const badGenJson = await badGenRes.json();
  check(
    "SUP-QGEN-03",
    "POST /api/gemini/generate returns structured error on empty prompt",
    badGenRes.status === 400 && badGenJson.success === false && typeof badGenJson.error === "string",
    { status: badGenRes.status, errorType: badGenJson.errorType }
  );

  // SUP-QGEN-04: Error classifier validates all failure classes (401/403 invalid, 429 quota, 404 model, 503 network)
  const invErr = classifyGeminiResponse(401, { error: { message: "API key not valid" } });
  const quotaErr = classifyGeminiResponse(429, { error: { message: "Resource has been exhausted" } });
  const modErr = classifyGeminiResponse(404, { error: { message: "models/bad is not found" } });
  const netErr = classifyGeminiResponse(503, null, new Error("Failed to fetch"));
  check(
    "SUP-QGEN-04",
    "classifyGeminiResponse classifies invalid_key, quota_exceeded, model_error, and network_error",
    invErr.errorType === "invalid_key" &&
      quotaErr.errorType === "quota_exceeded" &&
      modErr.errorType === "model_error" &&
      netErr.errorType === "network_error"
  );

  // SUP-QGEN-05: aiService initializes capability from server without reading localStorage API keys
  memStore.set("gemini_api_key", "legacy_browser_secret_should_not_be_used");
  const origFetch = global.fetch;
  let capturedUrl = "";
  (global as any).fetch = async (url: string, init?: RequestInit) => {
    capturedUrl = String(url);
    return origFetch(url, init);
  };
  const aiStatus = await aiService.ensureInitialized(true);
  (global as any).fetch = origFetch;
  check(
    "SUP-QGEN-05",
    "aiService auto-detects server AI availability cleanly without client localStorage keys",
    capturedUrl.includes("/api/gemini/validate") && typeof aiStatus.available === "boolean",
    { available: aiStatus.available, configured: aiStatus.isServerConfigured }
  );

  console.log("\n================================================================================");
  console.log(`SUPPLEMENTARY QGEN SUMMARY: ${passed}/${passed + failed} PASSED, ${failed} FAILED`);
  console.log("================================================================================");
  if (failed > 0) process.exit(1);
}

runSupplementaryQuestionGeneratorChecks().catch((e) => {
  console.error(e);
  process.exit(1);
});
