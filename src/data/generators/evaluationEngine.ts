import { AIAnswerEvaluation, InterviewQuestion } from "@/types";

// Common English stop words to filter for semantic concept matching
const STOP_WORDS = new Set([
  "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are", "aren't",
  "as", "at", "be", "because", "been", "before", "being", "below", "between", "both", "but", "by",
  "can", "can't", "cannot", "could", "couldn't", "did", "didn't", "do", "does", "doesn't", "doing",
  "don't", "down", "during", "each", "few", "for", "from", "further", "had", "hadn't", "has", "hasn't",
  "have", "haven't", "having", "he", "he'd", "he'll", "he's", "her", "here", "here's", "hers", "herself",
  "him", "himself", "his", "how", "how's", "i", "i'd", "i'll", "i'm", "i've", "if", "in", "into", "is",
  "isn't", "it", "it's", "its", "itself", "let's", "me", "more", "most", "mustn't", "my", "myself", "no",
  "nor", "not", "of", "off", "on", "once", "only", "or", "other", "ought", "our", "ours", "ourselves",
  "out", "over", "own", "same", "shan't", "she", "she'd", "she'll", "she's", "should", "shouldn't", "so",
  "some", "such", "than", "that", "that's", "the", "their", "theirs", "them", "themselves", "then", "there",
  "there's", "these", "they", "they'd", "they'll", "they're", "they've", "this", "those", "through", "to",
  "too", "under", "until", "up", "very", "was", "wasn't", "we", "we'd", "we'll", "we're", "we've", "were",
  "weren't", "what", "what's", "when", "when's", "where", "where's", "which", "while", "who", "who's",
  "whom", "why", "why's", "with", "won't", "would", "wouldn't", "you", "you'd", "you'll", "you're", "you've",
  "your", "yours", "yourself", "yourselves"
]);

function extractKeywords(text: string): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_\-\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function calculateCharacterEntropy(text: string): number {
  if (!text || text.length === 0) return 0;
  const frequencies: Record<string, number> = {};
  for (const char of text) {
    frequencies[char] = (frequencies[char] || 0) + 1;
  }
  let entropy = 0;
  const len = text.length;
  for (const char in frequencies) {
    const p = frequencies[char] / len;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

function isGibberishOrMash(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 5) return false;

  // Single character repeated many times e.g. "aaaaaaa", "xxxx"
  if (/(.)\1{4,}/i.test(trimmed)) return true;

  // Repetition of 2-5 char patterns e.g. "asdfasdfasdf"
  if (/^(.{2,5})\1{3,}$/i.test(trimmed)) return true;

  // Keyboard row mash words e.g. asdfghjkl, qwertyuiop, zxcvbnm, lkjhgfds, mnbvcxz
  const keyboardMashRegex = /(asdf|ghjkl|qwerty|uiop|zxcv|bnm|lkjh|poiu|qazwsx|edcrfv)/i;
  const words = trimmed.split(/\s+/);
  let mashWordCount = 0;

  for (const w of words) {
    const clean = w.replace(/[^a-zA-Z]/g, "").toLowerCase();
    if (clean.length >= 6) {
      if (keyboardMashRegex.test(clean)) {
        mashWordCount++;
      } else {
        const vowels = clean.match(/[aeiou]/g) || [];
        const vowelRatio = vowels.length / clean.length;
        if (vowelRatio < 0.15 || vowelRatio > 0.8) {
          mashWordCount++;
        }
      }
    }
  }

  if (words.length > 0 && mashWordCount / words.length >= 0.5) return true;

  // Low Shannon entropy for length > 25
  const entropy = calculateCharacterEntropy(trimmed.toLowerCase());
  if (trimmed.length > 30 && entropy < 2.5) return true;

  return false;
}

function isRepetitiveFiller(text: string): boolean {
  const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length < 5) return false;

  // Frequency of each word
  const freq: Record<string, number> = {};
  let maxWordFreq = 0;
  for (const w of words) {
    freq[w] = (freq[w] || 0) + 1;
    if (freq[w] > maxWordFreq) maxWordFreq = freq[w];
  }

  // If a single content word makes up >= 35% of total words in a text of 6+ words
  if (words.length >= 6 && maxWordFreq / words.length >= 0.35) {
    return true;
  }

  const uniqueWords = new Set(words);
  const uniqueRatio = uniqueWords.size / words.length;
  return uniqueRatio < 0.32;
}

function isIgnoranceAdmission(text: string): boolean {
  const lower = text.trim().toLowerCase();
  const words = lower.split(/\s+/).filter(Boolean);
  if (words.length > 18) return false; // Genuine answers are longer

  const ignorancePhrases = [
    "i don't know",
    "i dont know",
    "do not know",
    "have no idea",
    "i have no clue",
    "not sure",
    "i'm not sure",
    "im not sure",
    "not familiar",
    "cannot answer",
    "can't answer",
    "cant answer",
    "no idea",
    "skip",
    "no clue",
    "i forgot",
    "don't recall",
  ];

  return ignorancePhrases.some((phrase) => lower.includes(phrase));
}

export const evaluationEngine = {
  /**
   * Comprehensive Multi-Dimensional Semantic Answer Evaluation Engine
   * Evaluates candidate answers transparently across 5 weighted dimensions:
   * 1. Technical Accuracy / Correctness (35%)
   * 2. Topic Relevance (25%)
   * 3. Conceptual Understanding (20%)
   * 4. Completeness & Depth (10%)
   * 5. Clarity & Answer Structure (10%)
   */
  evaluateAnswer(question: InterviewQuestion, answerText: string, timeSpentSeconds: number): AIAnswerEvaluation {
    const trimmed = (answerText || "").trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const lower = trimmed.toLowerCase();
    const isBehavioral = question.category === "behavioral" || question.category === "hr";

    // Fallback model answer & tags for comparison
    const expectedAnswer = question.expectedAnswer || "Candidates should structure their response, explain key mechanisms, discuss tradeoffs, and state asymptotic complexity.";
    const targetTags = question.tags || [];
    const targetConcepts = question.expectedConcepts || question.tags || [];

    // =========================================================================
    // 1. EMPTY / SKIPPED ANSWER (Category 1)
    // =========================================================================
    if (wordCount === 0) {
      return {
        score: 0,
        relevance: 0,
        accuracy: 0,
        clarity: 0,
        communication: 0,
        structure: 0,
        technicalCorrectness: 0,
        conceptualUnderstanding: 0,
        completeness: 0,
        qualityClassification: "EMPTY",
        confidenceScore: 1.0,
        strengths: ["Question was intentionally skipped or left unattempted during this round."],
        weaknesses: ["No response was provided for this prompt."],
        feedback: "Skipped question. In a real interview, skipping leaves the panel with zero signal. Always attempt to articulate assumptions or high-level principles even when unsure.",
        whyIncorrect: "No answer was submitted.",
        keyPointsCovered: [],
        keyPointsMissed: targetConcepts.slice(0, 4),
        suggestedImprovement: "Practice structuring a basic response under time limits. Outline the problem statement out loud to buy time.",
        suggestedAnswer: expectedAnswer,
        evaluatedAt: new Date().toISOString(),
        evaluatedBy: "simulated",
      };
    }

    // =========================================================================
    // 2. GIBBERISH / RANDOM KEYBOARD MASH (Category 2)
    // =========================================================================
    if (isGibberishOrMash(trimmed)) {
      return {
        score: 2,
        relevance: 2,
        accuracy: 0,
        clarity: 5,
        communication: 5,
        structure: 2,
        technicalCorrectness: 0,
        conceptualUnderstanding: 0,
        completeness: 2,
        qualityClassification: "IRRELEVANT",
        confidenceScore: 0.98,
        strengths: ["Input activity was registered in the interface."],
        weaknesses: ["Submitted text consists of random keystrokes or unintelligible characters without semantic content."],
        feedback: "The submitted response is unreadable and contains no coherent words or conceptual analysis. An interview panel would disqualify this submission.",
        whyIncorrect: "Input failed linguistic coherence and contains keyboard mash characters.",
        keyPointsCovered: [],
        keyPointsMissed: targetConcepts.slice(0, 4),
        suggestedImprovement: "Provide a genuine, coherent explanation addressing the prompt's subject matter.",
        suggestedAnswer: expectedAnswer,
        evaluatedAt: new Date().toISOString(),
        evaluatedBy: "simulated",
      };
    }

    // =========================================================================
    // 3. REPETITIVE FILLER WORDS (Category 3)
    // =========================================================================
    if (isRepetitiveFiller(trimmed)) {
      return {
        score: 5,
        relevance: 10,
        accuracy: 5,
        clarity: 8,
        communication: 10,
        structure: 5,
        technicalCorrectness: 5,
        conceptualUnderstanding: 5,
        completeness: 8,
        qualityClassification: "IRRELEVANT",
        confidenceScore: 0.95,
        strengths: ["Response met raw length requirements."],
        weaknesses: ["Submitted response is dominated by repetitive filler phrases with minimal unique vocabulary."],
        feedback: "High word count with very low unique information density. Repeated phrases without meaningful technical progression do not demonstrate competency.",
        whyIncorrect: "Answer lacks substance due to high vocabulary repetition.",
        keyPointsCovered: [],
        keyPointsMissed: targetConcepts.slice(0, 4),
        suggestedImprovement: "Express each technical point once with precision. Elaborate with distinct architectural examples or failure cases rather than looping.",
        suggestedAnswer: expectedAnswer,
        evaluatedAt: new Date().toISOString(),
        evaluatedBy: "simulated",
      };
    }

    // =========================================================================
    // 4. CLEAR ADMISSION OF NOT KNOWING (Category 4)
    // =========================================================================
    if (isIgnoranceAdmission(trimmed)) {
      return {
        score: 8,
        relevance: 20,
        accuracy: 0,
        clarity: 70,
        communication: 40,
        structure: 20,
        technicalCorrectness: 0,
        conceptualUnderstanding: 0,
        completeness: 5,
        qualityClassification: "INCOMPLETE",
        confidenceScore: 0.95,
        strengths: ["Honest communication regarding knowledge boundaries without fabricating false claims."],
        weaknesses: ["No technical knowledge or conceptual mechanism was demonstrated for the topic."],
        feedback: "While direct honesty is better than hallucinating incorrect technical facts, zero technical credit can be awarded for an admission of not knowing. In a real interview, pivot to adjacent foundational concepts (e.g. 'While I haven't worked with this specific engine, I understand the underlying caching principles...').",
        whyIncorrect: "Candidate explicitly declined to answer or stated lack of knowledge.",
        keyPointsCovered: [],
        keyPointsMissed: targetConcepts.slice(0, 4),
        suggestedImprovement: "When unfamiliar with a specific technology, deduce the answer from first engineering principles (networking, memory, concurrency) and explain your reasoning.",
        suggestedAnswer: expectedAnswer,
        evaluatedAt: new Date().toISOString(),
        evaluatedBy: "simulated",
      };
    }

    // =========================================================================
    // SEMANTIC CONCEPT & OVERLAP EXTRACTION
    // =========================================================================
    const answerKeywords = new Set(extractKeywords(trimmed));
    const questionKeywords = extractKeywords(question.text);
    const expectedKeywords = extractKeywords(expectedAnswer);

    // Concept matching against question tags and expected concepts
    const coveredKeyPoints: string[] = [];
    const missedKeyPoints: string[] = [];

    // Merge expectedConcepts and tags so both formal terminology and domain tags are credited
    const conceptsToEvaluate = Array.from(new Set([...targetConcepts, ...targetTags]));
    for (const concept of conceptsToEvaluate) {
      const cLower = concept.toLowerCase();
      // Check multi-word phrase or individual tokens
      if (lower.includes(cLower) || cLower.split(/\s+/).some((token) => !STOP_WORDS.has(token) && answerKeywords.has(token))) {
        coveredKeyPoints.push(concept);
      } else {
        missedKeyPoints.push(concept);
      }
    }

    // Concept coverage ratio
    const conceptCoverageRatio = conceptsToEvaluate.length > 0
      ? coveredKeyPoints.length / conceptsToEvaluate.length
      : 0.5;

    // Expected answer vocabulary overlap ratio
    const matchedExpectedTokens = expectedKeywords.filter((k) => answerKeywords.has(k));
    const expectedOverlapRatio = expectedKeywords.length > 0
      ? matchedExpectedTokens.length / Math.min(expectedKeywords.length, 25)
      : 0.4;

    // Question keywords overlap (are they addressing the prompt?)
    const matchedQuestionTokens = questionKeywords.filter((k) => answerKeywords.has(k));
    const questionPromptOverlapRatio = questionKeywords.length > 0
      ? matchedQuestionTokens.length / Math.min(questionKeywords.length, 12)
      : 0.5;

    // Structural signals
    const hasComplexity = /o\([0-9nmlog\s*^+-]+\)|time complexity|space complexity|asymptotic|constant time|linear time|logarithmic time|quadratic time|worst[- ]case|average[- ]case/i.test(trimmed);
    const hasTradeoffs = /trade[- ]?off|versus|advantage|disadvantage|downside|latency|throughput|bottleneck|overhead|concurrency|scalability|fault[- ]tolerance|durability|consistency/i.test(trimmed);
    const hasStructure = /first|second|finally|moreover|furthermore|specifically|in conclusion|in addition|step 1|step 2|on the other hand|alternatively/i.test(trimmed);
    const hasEdgeCases = /edge case|boundary condition|null check|overflow|underflow|race condition|deadlock|empty input|exception handling|failover/i.test(trimmed);
    const hasStarMethod = /(situation|context|task|challenge|action|implemented|result|outcome|impact|metric|achieved|reduced|improved)/i.test(trimmed);
    const hasLeadershipVision = /(trajectory|mission|ownership|mentoring|values|growth|career|leadership|architecture|cross-functional)/i.test(trimmed);
    const hasMetricsOrNumbers = /\b(\d+[%$kKmMbB]?|\$\d+|\d+\s*(ms|seconds|minutes|hours|days|percent))\b/.test(trimmed);

    // Check for acceptable alternative approaches mentioned in question
    let recognizedAlternative = false;
    if (question.acceptableAlternatives && question.acceptableAlternatives.length > 0) {
      for (const alt of question.acceptableAlternatives) {
        if (lower.includes(alt.toLowerCase())) {
          recognizedAlternative = true;
          coveredKeyPoints.push(`Alternative valid approach: ${alt}`);
          break;
        }
      }
    }

    // Check common misconceptions
    let hasCommonMisconception = false;
    let misconceptionNote = "";
    if (question.commonMisconceptions && question.commonMisconceptions.length > 0) {
      for (const misc of question.commonMisconceptions) {
        if (lower.includes(misc.toLowerCase())) {
          hasCommonMisconception = true;
          misconceptionNote = `Answer contains a frequent misconception: "${misc}".`;
          break;
        }
      }
    }

    // =========================================================================
    // 5. OFF-TOPIC / IRRELEVANT (Category 5)
    // =========================================================================
    // If answer has virtually zero overlap with question keywords AND zero concept match
    if (coveredKeyPoints.length === 0 && questionPromptOverlapRatio < 0.08 && expectedOverlapRatio < 0.06 && wordCount < 120) {
      return {
        score: 12,
        relevance: 8,
        accuracy: 10,
        clarity: 45,
        communication: 40,
        structure: 20,
        technicalCorrectness: 10,
        conceptualUnderstanding: 5,
        completeness: 10,
        qualityClassification: "IRRELEVANT",
        confidenceScore: 0.92,
        strengths: ["Answer used complete sentences and grammatical structure."],
        weaknesses: ["Content is off-topic and does not address the core technical prompt asked."],
        feedback: `The submitted response does not address "${question.text.slice(0, 80)}...". The answer discusses unrelated topics. In technical interviews, strictly ground your response in the interviewer's specific requirements.`,
        whyIncorrect: "Answer is off-topic with no technical overlap with question requirements.",
        keyPointsCovered: [],
        keyPointsMissed: targetConcepts.slice(0, 4),
        suggestedImprovement: "Read the prompt carefully and answer the exact question before offering tangential information.",
        suggestedAnswer: expectedAnswer,
        evaluatedAt: new Date().toISOString(),
        evaluatedBy: "simulated",
      };
    }

    // =========================================================================
    // 6. FACTUALLY INCORRECT / HARMFUL MISCONCEPTIONS (Category 6)
    // =========================================================================
    if (hasCommonMisconception) {
      const score = Math.max(18, Math.min(38, Math.round(25 + conceptCoverageRatio * 20)));
      return {
        score,
        relevance: Math.min(70, Math.round(40 + questionPromptOverlapRatio * 40)),
        accuracy: 25,
        clarity: 60,
        communication: 60,
        structure: 50,
        technicalCorrectness: 20,
        conceptualUnderstanding: 30,
        completeness: 35,
        qualityClassification: "INCORRECT",
        confidenceScore: 0.88,
        strengths: ["Attempted the question directly and engaged with relevant vocabulary."],
        weaknesses: [misconceptionNote, "Core engineering principles were misstated."],
        feedback: `While you engaged with the topic, the answer includes an inaccurate technical assertion. ${misconceptionNote} Review the canonical mechanics.`,
        whyIncorrect: misconceptionNote,
        keyPointsCovered: coveredKeyPoints.slice(0, 2),
        keyPointsMissed: missedKeyPoints.slice(0, 3),
        suggestedImprovement: "Review the fundamental theoretical boundaries and execution lifecycle of this technology.",
        suggestedAnswer: expectedAnswer,
        evaluatedAt: new Date().toISOString(),
        evaluatedBy: "simulated",
      };
    }

    // =========================================================================
    // 7. VERY BRIEF / SUPERFICIAL INCOMPLETE (Category 7)
    // =========================================================================
    if (wordCount < 20) {
      const score = Math.min(48, Math.max(25, Math.round(28 + coveredKeyPoints.length * 8)));
      return {
        score,
        relevance: Math.min(75, 40 + coveredKeyPoints.length * 15),
        accuracy: Math.min(65, 30 + coveredKeyPoints.length * 12),
        clarity: 55,
        communication: 45,
        structure: 35,
        technicalCorrectness: Math.min(60, 30 + coveredKeyPoints.length * 12),
        conceptualUnderstanding: 35,
        completeness: 25,
        qualityClassification: "INCOMPLETE",
        confidenceScore: 0.85,
        strengths: coveredKeyPoints.length > 0 ? [`Identified key terms: ${coveredKeyPoints.join(", ")}.`] : ["Identified basic premise."],
        weaknesses: ["Answer is excessively brief (under 20 words). Engineering interviews require elaboration on mechanics, tradeoffs, and examples."],
        feedback: "Your response provides an initial headline or definition, but lacks the necessary depth. Explain how the mechanism functions internally and give an example.",
        whyIncorrect: "Answer is too brief to provide sufficient technical evidence of mastery.",
        keyPointsCovered: coveredKeyPoints,
        keyPointsMissed: missedKeyPoints.slice(0, 3),
        suggestedImprovement: "Expand with: 1) What it is, 2) How it works internally, 3) Time/space complexity or tradeoffs, 4) A real-world example.",
        suggestedAnswer: expectedAnswer,
        evaluatedAt: new Date().toISOString(),
        evaluatedBy: "simulated",
      };
    }

    // =========================================================================
    // 8. MULTI-DIMENSIONAL WEIGHTED SCORING
    // Dimension 1: Technical Correctness / Behavioral Competency (35%)
    // Dimension 2: Relevance (25%)
    // Dimension 3: Conceptual Understanding (20%)
    // Dimension 4: Completeness (10%)
    // Dimension 5: Clarity & Structure (10%)
    // =========================================================================

    // A. Technical Correctness (0 - 100)
    let techScore = 40;
    techScore += Math.min(35, Math.round(conceptCoverageRatio * 35));
    techScore += Math.min(15, Math.round(expectedOverlapRatio * 30));

    if (isBehavioral) {
      // In HR/Behavioral questions, STAR method, leadership vision, and quantifiable metrics replace code complexity
      if (hasStarMethod) techScore += 12;
      if (hasLeadershipVision) techScore += 10;
      if (hasMetricsOrNumbers) techScore += 8;
    } else {
      if (hasComplexity) techScore += 8;
      if (hasTradeoffs) techScore += 8;
    }

    if (recognizedAlternative) techScore += 12;
    techScore = Math.min(98, Math.max(20, techScore));

    // B. Relevance (0 - 100)
    let relScore = 45;
    relScore += Math.min(30, Math.round(questionPromptOverlapRatio * 40));
    relScore += Math.min(25, Math.round(conceptCoverageRatio * 30));
    relScore = Math.min(99, Math.max(30, relScore));

    // C. Conceptual Understanding (0 - 100)
    let conceptScore = 35;
    conceptScore += Math.min(35, Math.round(conceptCoverageRatio * 45));

    if (isBehavioral) {
      if (hasStarMethod) conceptScore += 15;
      if (hasLeadershipVision) conceptScore += 10;
      if (hasMetricsOrNumbers) conceptScore += 8;
    } else {
      if (hasTradeoffs) conceptScore += 12;
      if (hasEdgeCases) conceptScore += 10;
      if (hasComplexity) conceptScore += 8;
    }
    if (recognizedAlternative) conceptScore += 10;
    conceptScore = Math.min(98, Math.max(25, conceptScore));

    // D. Completeness (0 - 100)
    let compScore = 30;
    if (wordCount >= 30) compScore += 15;
    if (wordCount >= 60) compScore += 20;
    if (wordCount >= 100) compScore += 15;
    if (wordCount >= 150) compScore += 10;
    if (wordCount > 400) compScore -= 10; // Overly verbose
    if (coveredKeyPoints.length >= 2) compScore += 10;
    if (recognizedAlternative) compScore += 10;
    compScore = Math.min(96, Math.max(20, compScore));

    // E. Clarity & Structure (0 - 100)
    let structScore = 50;
    if (hasStructure) structScore += 15;
    if (isBehavioral && (hasStarMethod || hasLeadershipVision)) structScore += 20;
    if (wordCount >= 40 && wordCount <= 260) structScore += 10;
    structScore = Math.min(96, Math.max(35, structScore));

    // Overall Weighted Score:
    // 35% Tech Correctness + 25% Relevance + 20% Conceptual + 10% Completeness + 10% Structure
    let overallScore = Math.round(
      techScore * 0.35 +
      relScore * 0.25 +
      conceptScore * 0.20 +
      compScore * 0.10 +
      structScore * 0.10
    );

    // Boost if recognized alternative approach
    if (recognizedAlternative) {
      overallScore = Math.min(92, Math.max(74, overallScore + 10));
    }

    // Classification
    let qualityClassification: AIAnswerEvaluation["qualityClassification"] = "PARTIALLY_CORRECT";
    if (overallScore >= 86) {
      qualityClassification = "EXCELLENT";
    } else if (overallScore >= 72) {
      qualityClassification = "GOOD";
    } else if (overallScore >= 52) {
      qualityClassification = "PARTIALLY_CORRECT";
    } else if (overallScore >= 35) {
      qualityClassification = "INCOMPLETE";
    } else {
      qualityClassification = "INCORRECT";
    }

    // Strengths synthesis
    const strengths: string[] = [];
    if (coveredKeyPoints.length > 0) {
      strengths.push(`Directly covered required technical concepts: ${coveredKeyPoints.slice(0, 3).join(", ")}.`);
    }
    if (hasComplexity) {
      strengths.push("Explicitly articulated asymptotic time/space complexity bounds (Big-O analysis).");
    }
    if (hasTradeoffs) {
      strengths.push("Demonstrated architectural maturity by analyzing tradeoffs and engineering constraints.");
    }
    if (isBehavioral && hasStarMethod) {
      strengths.push("Structured narrative using the STAR methodology (Situation, Task, Action, Result).");
    }
    if (hasEdgeCases) {
      strengths.push("Addressed defensive boundaries and potential runtime edge cases.");
    }
    if (recognizedAlternative) {
      strengths.push("Recognized valid alternative implementation strategies beyond the conventional approach.");
    }
    if (strengths.length === 0) {
      strengths.push("Attempted the question directly and maintained professional communication tone.");
    }

    // Weaknesses synthesis
    const weaknesses: string[] = [];
    if (missedKeyPoints.length > 0 && qualityClassification !== "EXCELLENT") {
      weaknesses.push(`Could expand on missing domain elements: ${missedKeyPoints.slice(0, 3).join(", ")}.`);
    }
    if (!hasComplexity && (question.category === "technical" || question.category === "coding")) {
      weaknesses.push("Did not state explicit Big-O time and space complexity.");
    }
    if (!hasTradeoffs && (question.category === "technical" || question.category === "system-design")) {
      weaknesses.push("Missed discussion of system tradeoffs (latency vs memory, consistency vs availability).");
    }
    if (isBehavioral && !hasStarMethod) {
      weaknesses.push("Narrative could be more concrete; quantify outcomes and follow the STAR framework.");
    }
    if (wordCount < 45) {
      weaknesses.push("Answer is brief; provide more concrete implementation specifics.");
    }
    if (weaknesses.length === 0) {
      weaknesses.push("Further polish by citing telemetry metrics or specific production incident learnings.");
    }

    // Feedback summary synthesis
    let feedback = "";
    if (qualityClassification === "EXCELLENT") {
      feedback = `Outstanding response. You demonstrated strong command of ${question.category} concepts for ${question.jobRole || "the target role"}. Your coverage of core mechanisms, tradeoffs, and asymptotic behavior reflects senior-level preparation.`;
    } else if (qualityClassification === "GOOD") {
      feedback = `Solid answer covering the primary concepts for ${question.jobRole || "the target role"}. To elevate to top-percentile FAANG standard, explicitly address asymptotic complexity and failure boundaries earlier in your explanation.`;
    } else if (qualityClassification === "PARTIALLY_CORRECT") {
      feedback = `Demonstrated foundational familiarity with the topic, but the answer remains partially complete. Critical mechanisms and trade-offs were omitted or only lightly touched upon. Review the model response below to fill the gaps.`;
    } else {
      feedback = `The response lacks sufficient technical depth or precision for this ${question.difficulty}-level prompt. Revisit the core theory and practice articulating the internal mechanics step-by-step.`;
    }

    return {
      score: overallScore,
      relevance: relScore,
      accuracy: techScore,
      clarity: Math.min(95, Math.max(50, structScore + 2)),
      communication: Math.min(95, Math.max(55, 85 - (timeSpentSeconds > 320 ? 8 : 0))),
      structure: structScore,
      technicalCorrectness: techScore,
      conceptualUnderstanding: conceptScore,
      completeness: compScore,
      qualityClassification,
      confidenceScore: 0.92,
      strengths: strengths.slice(0, 3),
      weaknesses: weaknesses.slice(0, 3),
      feedback,
      whyIncorrect: overallScore < 50 ? "Insufficient conceptual coverage and omission of essential technical mechanisms." : undefined,
      keyPointsCovered: coveredKeyPoints,
      keyPointsMissed: missedKeyPoints.slice(0, 4),
      suggestedImprovement: missedKeyPoints.length > 0
        ? `Focus on mastering: ${missedKeyPoints.slice(0, 3).join(", ")}. State tradeoffs and complexity bounds explicitly.`
        : "Refine verbal delivery and practice articulating system constraints within a 2-minute cadence.",
      suggestedAnswer: expectedAnswer,
      evaluatedAt: new Date().toISOString(),
      evaluatedBy: "simulated",
    };
  },
};
