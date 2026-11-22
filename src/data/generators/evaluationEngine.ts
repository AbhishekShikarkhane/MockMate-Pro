import { AIAnswerEvaluation, InterviewQuestion } from "@/types";

export const evaluationEngine = {
  /**
   * Generates a transparent, multi-dimensional diagnostic evaluation
   * without claiming live AI when running locally.
   */
  evaluateAnswer(question: InterviewQuestion, answerText: string, timeSpentSeconds: number): AIAnswerEvaluation {
    const trimmed = (answerText || "").trim();
    const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
    const isSkipped = wordCount === 0;

    if (isSkipped) {
      return {
        score: 0,
        relevance: 0,
        accuracy: 0,
        clarity: 0,
        communication: 0,
        structure: 0,
        strengths: ["Question was intentionally skipped during this interview round."],
        weaknesses: ["No candidate response was recorded for this prompt."],
        feedback: "Skipped question. Recommended to review the model answer and practice answering under time limits.",
        keyPointsCovered: [],
        keyPointsMissed: question.tags || ["Core domain principles"],
        suggestedImprovement: "Even when unsure, outline a high-level approach or state assumptions out loud to show problem-solving instincts.",
        suggestedAnswer: question.expectedAnswer || "Begin with the problem statement, state asymptotic complexity, and discuss edge cases.",
        evaluatedAt: new Date().toISOString(),
        evaluatedBy: "simulated",
      };
    }

    // Heuristic analysis of answer quality
    const lower = trimmed.toLowerCase();
    const hasComplexity = /o\([0-9nmlog\s*^]+\)|time complexity|space complexity|constant time|linear time/i.test(trimmed);
    const hasStarMethod = /situation|task|action|result|star|outcome|consequence|resolved/i.test(trimmed);
    const hasTradeoffs = /tradeoff|versus|advantage|disadvantage|downside|latency|memory|throughput|overhead/i.test(trimmed);
    const hasStructure = /first|second|finally|moreover|furthermore|specifically|in conclusion|additionally/i.test(trimmed);

    // Score computation
    let baseScore = 68;
    if (wordCount >= 30) baseScore += 6;
    if (wordCount >= 60) baseScore += 6;
    if (wordCount >= 110) baseScore += 4;
    if (hasComplexity) baseScore += 4;
    if (hasTradeoffs) baseScore += 4;
    if (hasStructure) baseScore += 4;
    if (question.category === "behavioral" && hasStarMethod) baseScore += 5;

    // Check against question tags
    const matchedTags = question.tags.filter((t) => lower.includes(t.toLowerCase()));
    if (matchedTags.length >= 2) baseScore += 4;

    const score = Math.min(96, Math.max(55, baseScore));
    const relevance = Math.min(98, score + (matchedTags.length > 0 ? 3 : -2));
    const accuracy = Math.min(96, score + (hasComplexity || hasTradeoffs ? 2 : -3));
    const clarity = Math.min(95, wordCount >= 40 && wordCount <= 220 ? score + 2 : score - 4);
    const communication = Math.min(94, Math.max(60, score - (timeSpentSeconds > 300 ? 5 : 0)));
    const structure = Math.min(96, hasStructure || hasStarMethod ? score + 4 : score - 3);

    // Contextual strengths
    const strengths: string[] = [];
    if (matchedTags.length > 0) {
      strengths.push(`Directly addressed primary technical topics: ${matchedTags.join(", ")}.`);
    } else {
      strengths.push("Addressed the general requirements of the interview prompt.");
    }
    if (hasComplexity) {
      strengths.push("Explicitly articulated asymptotic time or space complexity bounds.");
    }
    if (hasTradeoffs) {
      strengths.push("Demonstrated senior engineering judgment by explaining architectural tradeoffs.");
    }
    if (hasStarMethod || question.category === "behavioral") {
      strengths.push("Followed a structured narrative outlining context, action, and deliverable outcome.");
    }

    // Contextual weaknesses
    const weaknesses: string[] = [];
    if (!hasComplexity && (question.category === "technical" || question.category === "coding")) {
      weaknesses.push("Did not explicitly mention Big-O time and space complexity bounds.");
    }
    if (!hasTradeoffs) {
      weaknesses.push("Could expand on failure modes, error handling, or performance limits.");
    }
    if (wordCount < 40) {
      weaknesses.push("Answer is brief; provide more concrete implementation details or examples.");
    }

    return {
      score,
      relevance,
      accuracy,
      clarity,
      communication,
      structure,
      strengths: strengths.slice(0, 3),
      weaknesses: weaknesses.length > 0 ? weaknesses.slice(0, 2) : ["Consider touching upon edge-case boundaries earlier."],
      feedback: `Demonstrated solid command of ${question.category} concepts for the ${question.jobRole || "target role"}. Clear articulation with constructive areas for refinement.`,
      keyPointsCovered: matchedTags.length > 0 ? matchedTags : ["Primary problem statement", "Core implementation mechanism"],
      keyPointsMissed: question.tags.filter((t) => !matchedTags.includes(t)),
      suggestedImprovement: "Lead with your high-level approach first, follow with the technical mechanism, and close with edge-case handling.",
      suggestedAnswer: question.expectedAnswer || "Begin by breaking down the question into problem statement, architectural tradeoffs, chosen data structures, and end with computational complexity.",
      evaluatedAt: new Date().toISOString(),
      evaluatedBy: "simulated",
    };
  },
};
