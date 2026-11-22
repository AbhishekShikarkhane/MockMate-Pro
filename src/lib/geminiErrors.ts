export type GeminiErrorCategory =
  | "invalid_key"
  | "network_error"
  | "quota_exceeded"
  | "model_error"
  | "permission_denied"
  | "empty_key"
  | "unknown";

export interface ClassifiedGeminiError {
  errorType: GeminiErrorCategory;
  message: string;
  statusCode: number;
}

/**
 * Standard classification for Gemini API error responses.
 * Guarantees that:
 * 1. Exact user-friendly messages are returned.
 * 2. API keys are NEVER leaked in error messages, URLs, or logs.
 * 3. Invalid credentials, quotas, network failures, and model errors are clearly distinguished.
 */
export function classifyGeminiResponse(
  status: number,
  errJson?: any,
  fetchErr?: any
): ClassifiedGeminiError {
  // 1. Network / fetch / abort errors
  if (fetchErr) {
    return {
      errorType: "network_error",
      message: "Unable to connect to Gemini. Check your internet connection.",
      statusCode: 503,
    };
  }

  const err = errJson?.error || {};
  const reason = err?.details?.[0]?.reason || "";
  const rawMsg = (err?.message || "").toLowerCase();

  // 2. Quota / Rate Limit Exceeded
  if (
    status === 429 ||
    reason === "RATE_LIMIT_EXCEEDED" ||
    reason === "RESOURCE_EXHAUSTED" ||
    rawMsg.includes("quota") ||
    rawMsg.includes("resource has been exhausted") ||
    rawMsg.includes("rate limit")
  ) {
    return {
      errorType: "quota_exceeded",
      message: "Your Gemini API quota has been reached.",
      statusCode: 429,
    };
  }

  // 3. Invalid API Key / Bad credentials / Unsupported token
  if (
    (status === 400 && (reason === "API_KEY_INVALID" || rawMsg.includes("api key not valid") || rawMsg.includes("invalid api key") || rawMsg.includes("invalid_argument"))) ||
    (status === 401 && (reason === "ACCESS_TOKEN_TYPE_UNSUPPORTED" || rawMsg.includes("api key not valid") || rawMsg.includes("unauthenticated"))) ||
    (status === 403 && (rawMsg.includes("api key not valid") || rawMsg.includes("invalid key") || reason === "API_KEY_INVALID"))
  ) {
    return {
      errorType: "invalid_key",
      message: "Your Gemini API key could not be authenticated. Check your AI settings.",
      statusCode: 401,
    };
  }

  // 4. Model Error / Not Found / Unsupported
  if (
    status === 404 ||
    rawMsg.includes("not found") ||
    rawMsg.includes("not supported for generatecontent") ||
    rawMsg.includes("is not found for api version")
  ) {
    return {
      errorType: "model_error",
      message: "Requested Gemini model is not available or unsupported.",
      statusCode: 404,
    };
  }

  // 5. General Permission Denied
  if (status === 403 || reason === "PERMISSION_DENIED" || rawMsg.includes("permission_denied") || rawMsg.includes("caller does not have permission")) {
    return {
      errorType: "permission_denied",
      message: "Your Gemini API key could not be authenticated. Check your AI settings.",
      statusCode: 403,
    };
  }

  // 6. Upstream Server / Network errors
  if (status >= 500) {
    return {
      errorType: "network_error",
      message: "Unable to connect to Gemini. Check your internet connection.",
      statusCode: 502,
    };
  }

  // Default fallback
  return {
    errorType: "invalid_key",
    message: "Your Gemini API key could not be authenticated. Check your AI settings.",
    statusCode: status || 400,
  };
}
