import {
  JobOptimizationReport,
  ResumeAnalysisCategoryScore,
  ResumeAnalysisReport,
  ResumeDocument,
  ResumeExtractedData,
  ResumeRecommendation,
  UserProfile,
} from "@/types";
import { aiService } from "@/lib/services/aiService";

const WEAK_PHRASES = [
  "worked on",
  "helped with",
  "responsible for",
  "assisted in",
  "did some",
  "tried to",
  "involved in",
  "hardworking",
  "team player",
  "self-starter",
  "go-getter",
];

const COMMON_TYPOS: Record<string, string> = {
  teh: "the",
  recieve: "receive",
  seperate: "separate",
  acheived: "achieved",
  managment: "management",
  experiance: "experience",
  programing: "programming",
  developement: "development",
  langauge: "language",
  occured: "occurred",
};

const ACTION_VERBS = [
  "engineered",
  "architected",
  "designed",
  "built",
  "implemented",
  "optimized",
  "reduced",
  "improved",
  "automated",
  "deployed",
  "launched",
  "led",
  "developed",
  "scaled",
  "refactored",
  "tested",
];

function collectDocumentLines(doc: ResumeDocument): string[] {
  const lines: string[] = [];
  if (doc.summary) lines.push(doc.summary);
  doc.experience.forEach((e) => lines.push(...e.bullets));
  doc.projects.forEach((p) => lines.push(...p.bullets));
  return lines.map((l) => l.trim()).filter(Boolean);
}

/**
 * Evaluates a target job role + job description strictly against genuine user skills/projects/experience.
 * Never falsely claims the candidate possesses missing skills.
 */
export function evaluateJobOptimization(params: {
  targetRole: string;
  targetCompany?: string;
  jobDescription?: string;
  resumeSkills: string[];
  resumeText: string;
  profile?: UserProfile;
}): JobOptimizationReport {
  const jdText = `${params.targetRole} ${params.jobDescription || ""}`.toLowerCase();
  const resumeLower = params.resumeText.toLowerCase();
  const resumeSkillSet = new Set(params.resumeSkills.map((s) => s.toLowerCase()));
  const profileSkills = (params.profile?.technicalSkills || []).map((s) => s.skillName);

  const trackedTechs = [
    "TypeScript", "JavaScript", "Python", "Java", "Go", "Rust", "C++", "SQL", "PostgreSQL", "MySQL", "MongoDB",
    "React", "Next.js", "Node.js", "Angular", "FastAPI", "Spring Boot", "Redis", "Kafka", "Docker", "Kubernetes",
    "Terraform", "AWS", "GCP", "Azure", "Linux", "System Design", "Distributed Systems", "Data Structures",
    "Algorithms", "Microservices", "REST API", "GraphQL", "Tailwind CSS", "Git", "CI/CD", "Machine Learning", "PyTorch",
  ];

  const containsKeyword = (haystack: string, keyword: string): boolean => {
    const escaped = keyword.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (/^[a-z0-9]+$/i.test(keyword)) {
      return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i").test(haystack);
    }
    return haystack.toLowerCase().includes(keyword.toLowerCase());
  };

  const requiredKeywords = trackedTechs.filter((tech) => containsKeyword(jdText, tech));

  // Fallback core skills if no JD body entered, inferred from role category
  if (requiredKeywords.length === 0) {
    if (/frontend|react|ui/i.test(params.targetRole)) {
      requiredKeywords.push("React", "TypeScript", "JavaScript", "Next.js", "Tailwind CSS");
    } else if (/data|ml|ai/i.test(params.targetRole)) {
      requiredKeywords.push("Python", "SQL", "Machine Learning", "Data Structures");
    } else {
      requiredKeywords.push("Data Structures", "Algorithms", "System Design", "SQL", "Git");
    }
  }

  const evidencedInResumeSkills = requiredKeywords.filter(
    (req) =>
      resumeSkillSet.has(req.toLowerCase()) ||
      params.resumeSkills.some((rs) => containsKeyword(rs, req)) ||
      containsKeyword(resumeLower, req)
  );

  const profileSkillsNotInResume = requiredKeywords.filter(
    (req) =>
      !evidencedInResumeSkills.some((e) => e.toLowerCase() === req.toLowerCase()) &&
      profileSkills.some((ps) => ps.toLowerCase().includes(req.toLowerCase()))
  );

  const missingFromProfileAndResume = requiredKeywords.filter(
    (req) =>
      !evidencedInResumeSkills.some((e) => e.toLowerCase() === req.toLowerCase()) &&
      !profileSkillsNotInResume.some((p) => p.toLowerCase() === req.toLowerCase())
  );

  const relevantProjects = (params.profile?.projects || [])
    .filter((p) => {
      const pText = `${p.projectTitle} ${p.description} ${(p.technologies || []).join(" ")}`.toLowerCase();
      return requiredKeywords.some((k) => pText.includes(k.toLowerCase()));
    })
    .map((p) => p.projectTitle);

  const relevantExperience = (params.profile?.experience || [])
    .filter((e) => {
      const eText = `${e.jobTitle} ${e.organization} ${e.description || ""} ${(e.technologiesUsed || []).join(" ")}`.toLowerCase();
      return requiredKeywords.some((k) => eText.includes(k.toLowerCase()));
    })
    .map((e) => `${e.jobTitle} at ${e.organization}`);

  const jobRelevanceScore =
    requiredKeywords.length > 0
      ? Math.round((evidencedInResumeSkills.length / requiredKeywords.length) * 100)
      : 0;

  const prioritizationAdvice: string[] = [];
  if (profileSkillsNotInResume.length > 0) {
    prioritizationAdvice.push(
      `Include verified Profile skills relevant to ${params.targetRole}: ${profileSkillsNotInResume.join(", ")}.`
    );
  }
  if (relevantProjects.length > 0) {
    prioritizationAdvice.push(`Feature aligned projects prominently: ${relevantProjects.join(", ")}.`);
  }
  if (missingFromProfileAndResume.length > 0) {
    prioritizationAdvice.push(
      `Skill gap notice (not added automatically): consider learning or confirming experience with ${missingFromProfileAndResume.join(", ")}.`
    );
  }

  return {
    targetRole: params.targetRole,
    targetCompany: params.targetCompany,
    jobRelevanceScore,
    existingProfileSkills: profileSkills,
    evidencedInResumeSkills,
    profileSkillsNotInResume,
    missingFromProfileAndResume,
    relevantProjects,
    relevantExperience,
    prioritizationAdvice,
  };
}

/**
 * 8-category reproducible Resume Analysis Engine.
 * Strictly separates Resume Quality Score, ATS Compatibility Score, and Job Relevance Score.
 */
export function analyzeResume(params: {
  document?: ResumeDocument;
  extracted?: ResumeExtractedData;
  profile?: UserProfile;
  targetRole?: string;
  targetCompany?: string;
  jobDescription?: string;
}): ResumeAnalysisReport {
  const doc = params.document;
  const ext = params.extracted;

  const summaryText = doc ? doc.summary : ext?.summary || "";
  const skillNames = doc
    ? doc.technicalSkills.map((s) => s.skillName).filter(Boolean)
    : ext?.skills || [];
  const expEntries = doc
    ? doc.experience.map((e) => ({
        title: e.jobTitle,
        org: e.organization,
        bullets: e.bullets,
        techs: e.technologiesUsed || [],
      }))
    : (ext?.experience || []).map((e) => ({
        title: e.jobTitle,
        org: e.organization,
        bullets: e.responsibilities && e.responsibilities.length > 0 ? e.responsibilities : e.description ? [e.description] : [],
        techs: e.technologiesUsed || [],
      }));
  const projEntries = doc
    ? doc.projects.map((p) => ({
        title: p.projectTitle,
        bullets: p.bullets,
        techs: p.technologies || [],
        hasLinks: Boolean(p.repositoryUrl || p.projectUrl),
      }))
    : (ext?.projects || []).map((p) => ({
        title: p.projectTitle,
        bullets: p.description ? [p.description] : [],
        techs: p.technologies || [],
        hasLinks: Boolean(p.repositoryUrl || p.projectUrl),
      }));
  const eduEntries = doc ? doc.education : ext?.education || [];
  const header = doc
    ? doc.header
    : {
        fullName: ext?.personal.fullName || "",
        email: ext?.personal.email || "",
        phoneNumber: ext?.personal.phoneNumber || "",
        location: ext?.personal.location || "",
        linkedinUrl: ext?.personal.linkedinUrl || "",
        githubUrl: ext?.personal.githubUrl || "",
      };

  const allLines = doc
    ? collectDocumentLines(doc)
    : [summaryText, ...expEntries.flatMap((e) => e.bullets), ...projEntries.flatMap((p) => p.bullets)].filter(Boolean);
  const fullText = [
    header.fullName,
    header.email,
    summaryText,
    skillNames.join(" "),
    ...expEntries.flatMap((e) => [e.title, e.org, ...e.bullets]),
    ...projEntries.flatMap((p) => [p.title, ...p.bullets, ...p.techs]),
  ]
    .filter(Boolean)
    .join(" \n ");

  const recommendations: ResumeRecommendation[] = [];
  const pushRec = (rec: Omit<ResumeRecommendation, "status" | "source">) => {
    recommendations.push({ ...rec, status: "pending", source: "deterministic" });
  };

  // A. Content Quality (max 15)
  let cqScore = 0;
  const cqStrengths: string[] = [];
  const cqWeak: string[] = [];
  const cqRecs: string[] = [];
  if (summaryText.trim().length >= 50) {
    cqScore += 5;
    cqStrengths.push("Summary introduces background and focus clearly.");
  } else {
    cqWeak.push("Professional summary is missing or too short.");
    cqRecs.push("Add a 2–3 sentence summary grounded in your actual education, role focus, and core stack.");
    pushRec({
      id: "rec_summary_short",
      category: "Content Quality",
      targetSection: "summary",
      originalContent: summaryText || "(Empty Summary)",
      problem: "Summary is absent or lacks concrete technical positioning.",
      suggestedImprovement:
        params.profile?.careerGoals?.professionalSummary ||
        `${params.targetRole || "Software Engineer"} candidate with verified experience in ${skillNames.slice(0, 4).join(", ") || "software development"} and practical project delivery.`,
      reason: "Clear introductory framing helps both human reviewers and ATS classify candidate suitability immediately.",
    });
  }
  const sectionsPresentCount =
    (summaryText ? 1 : 0) +
    (skillNames.length > 0 ? 1 : 0) +
    (projEntries.length > 0 ? 1 : 0) +
    (expEntries.length > 0 ? 1 : 0) +
    (eduEntries.length > 0 ? 1 : 0);
  cqScore += Math.min(10, sectionsPresentCount * 2);
  if (sectionsPresentCount >= 4) cqStrengths.push("Well-organized core resume sections present.");
  else cqWeak.push(`Only ${sectionsPresentCount} of 5 standard sections populated.`);

  // B. Technical Skills (max 15)
  let tsScore = 0;
  const tsStrengths: string[] = [];
  const tsWeak: string[] = [];
  const tsRecs: string[] = [];
  if (skillNames.length >= 6) tsScore += 7;
  else if (skillNames.length >= 3) tsScore += 4;
  else {
    tsWeak.push("Limited technical skills listed.");
    tsRecs.push("Organize skills across Languages, Frameworks, Databases, and Tools.");
  }
  const evidenceCorpus = [...expEntries.flatMap((e) => [...e.bullets, ...e.techs]), ...projEntries.flatMap((p) => [...p.bullets, ...p.techs])]
    .join(" ")
    .toLowerCase();
  const evidencedSkills = skillNames.filter((sk) =>
    sk
      .toLowerCase()
      .split(/[\/\s,&]+/)
      .some((tok) => tok.length >= 2 && evidenceCorpus.includes(tok))
  );
  const evidenceRatio = skillNames.length > 0 ? evidencedSkills.length / skillNames.length : 0;
  tsScore += Math.round(evidenceRatio * 8);
  if (evidenceRatio >= 0.5) tsStrengths.push(`${evidencedSkills.length}/${skillNames.length} skills evidenced inside projects or experience.`);
  else if (skillNames.length > 0) {
    tsWeak.push("Listed skills lack supporting evidence inside project or experience descriptions.");
    tsRecs.push("Reference listed technologies in actual project/internship bullets so skills are substantiated.");
  }

  // C. Projects (max 15)
  let prScore = 0;
  const prStrengths: string[] = [];
  const prWeak: string[] = [];
  const prRecs: string[] = [];
  if (projEntries.length >= 2) prScore += 5;
  else if (projEntries.length === 1) prScore += 3;
  else {
    prWeak.push("No projects included.");
    prRecs.push("Include 1–2 genuine engineering projects describing problem, tech stack, and result.");
  }
  let explainedProjs = 0;
  projEntries.forEach((p, idx) => {
    const desc = p.bullets.join(" ");
    const hasTech = p.techs.length > 0;
    const hasImpact = /\d+%|\d+\+|\d+ms|\d+s|\bimproved\b|\breduced\b|\bsustained\b/i.test(desc);
    if (desc.length >= 40) {
      explainedProjs++;
      prScore += 2;
    } else {
      pushRec({
        id: `rec_proj_desc_${idx}`,
        category: "Projects",
        targetSection: "projects",
        targetIndex: idx,
        originalContent: desc || p.title,
        problem: `Project "${p.title}" lacks technical implementation detail or outcome.`,
        suggestedImprovement: `Explain how ${p.title} was built using ${p.techs.join(", ") || "[insert stack]"} and add a verified outcome (e.g., latency, scale, or users served — confirm your metric before saving).`,
        reason: "Concrete implementation details and impact differentiate engineering projects from coursework titles.",
        requiresUserMetric: !hasImpact,
      });
    }
    if (hasTech) prScore += 1;
    if (hasImpact) prScore += 1;
    if (p.hasLinks) prScore += 1;
  });
  prScore = Math.min(15, prScore);
  if (explainedProjs > 0) prStrengths.push(`${explainedProjs} project(s) include technical problem/architecture context.`);

  // D. Experience (max 15)
  let exScore = 0;
  const exStrengths: string[] = [];
  const exWeak: string[] = [];
  const exRecs: string[] = [];
  if (expEntries.length > 0) {
    exScore += 6;
    const detailedExp = expEntries.filter((e) => e.bullets.join(" ").length >= 35).length;
    exScore += Math.min(5, detailedExp * 3);
    const hasMetrics = expEntries.some((e) => /\d+%|\d+x|\d+\+|\$\d+/i.test(e.bullets.join(" ")));
    if (hasMetrics) {
      exScore += 4;
      exStrengths.push("Work/internship entries demonstrate quantified outcomes.");
    } else {
      exWeak.push("Experience descriptions omit quantifiable results.");
      exRecs.push("Add verified metrics (speedup %, scale, requests handled) where you actually measured impact.");
      pushRec({
        id: "rec_exp_impact_0",
        category: "Impact",
        targetSection: "experience",
        targetIndex: 0,
        originalContent: expEntries[0]?.bullets[0] || expEntries[0]?.title || "",
        problem: "Experience bullet lacks measurable engineering impact.",
        suggestedImprovement: `${expEntries[0]?.bullets[0] || expEntries[0]?.title}, achieving [insert verified metric, e.g., latency/accuracy improvement].`,
        reason: "Quantified outcomes clarify personal contribution without exaggerating scope.",
        requiresUserMetric: true,
      });
    }
  } else {
    exScore = 5; // Fair baseline for freshers with projects when no formal experience exists
    exWeak.push("No work or internship experience listed.");
    exRecs.push("Highlight internships, freelance engagements, or research work if applicable (do not fabricate experience).");
  }

  // E. Education (max 10)
  let edScore = 0;
  const edStrengths: string[] = [];
  const edWeak: string[] = [];
  const edRecs: string[] = [];
  if (eduEntries.length > 0) {
    edScore += 5;
    if (eduEntries.some((e) => Boolean(e.graduationYear))) edScore += 2;
    else edRecs.push("Include graduation year on education entries.");
    if (eduEntries.some((e) => Boolean(e.gradeOrPercentage))) edScore += 2;
    if (eduEntries.some((e) => Boolean(e.branchOrSpecialization))) edScore += 1;
    edStrengths.push("Education section provides institutional context.");
  } else {
    edWeak.push("Missing education details.");
    edRecs.push("Add your degree, institution, and graduation timeline.");
  }

  // F. ATS Compatibility (max 15 -> scaled to dedicated atsCompatibilityScore)
  const atsIssues: string[] = [];
  let atsPoints = 100;
  if (!header.email) {
    atsPoints -= 15;
    atsIssues.push("Missing contact email address in resume header.");
  }
  if (!header.phoneNumber) {
    atsPoints -= 8;
    atsIssues.push("Missing phone number in resume header.");
  }
  if (ext && ext.extractionStatus === "partial") {
    atsPoints -= 15;
    atsIssues.push("Partial text extraction indicates formatting/encoding complexity that may impair ATS parsers.");
  }
  if (ext && ext.extractionStatus === "failed") {
    atsPoints -= 45;
    atsIssues.push("Low or zero machine-readable text (possible image/scanned PDF). Use selectable single-column text.");
  }
  if (skillNames.length < 3) {
    atsPoints -= 12;
    atsIssues.push("Sparse dedicated Skills keywords reduce automated ATS skill indexing.");
  }
  if (!doc && (ext?.detectedSections.length || 0) < 3) {
    atsPoints -= 12;
    atsIssues.push("Non-standard or missing section headings detected; use clear headings (Education, Skills, Experience, Projects).");
  }
  const atsCompatibilityScore = Math.max(0, Math.min(100, atsPoints));
  const atsCatScore = Math.round((atsCompatibilityScore / 100) * 15);

  // G. Language Quality (max 10)
  const languageIssues: { issue: string; excerpt: string }[] = [];
  const words = fullText.toLowerCase().split(/\s+/).filter(Boolean);
  for (const w of words) {
    const clean = w.replace(/[^a-z]/g, "");
    if (COMMON_TYPOS[clean]) {
      languageIssues.push({
        issue: `Possible spelling error ("${clean}" -> "${COMMON_TYPOS[clean]}")`,
        excerpt: clean,
      });
    }
  }
  allLines.forEach((line, i) => {
    const lowerLine = line.toLowerCase();
    for (const wp of WEAK_PHRASES) {
      if (lowerLine.includes(wp)) {
        languageIssues.push({
          issue: `Weak or passive phrasing ("${wp}")`,
          excerpt: line.slice(0, 90),
        });
        pushRec({
          id: `rec_lang_weak_${i}_${wp.replace(/\s+/g, "_")}`,
          category: "Language Quality",
          targetSection: i === 0 && summaryText ? "summary" : "projects",
          originalContent: line,
          problem: `Uses weak/generic phrase "${wp}".`,
          suggestedImprovement: line.replace(new RegExp(wp, "i"), "Engineered / Delivered"),
          reason: "Strong active engineering verbs communicate direct ownership clearly.",
        });
        break;
      }
    }
  });
  const langScore = Math.max(2, 10 - Math.min(8, languageIssues.length * 2));

  // H. Impact (max 15)
  const actionBulletCount = allLines.filter((l) => ACTION_VERBS.some((v) => l.toLowerCase().startsWith(v) || l.toLowerCase().includes(` ${v} `))).length;
  const quantifiedBulletCount = allLines.filter((l) => /\d+%|\d+x|\d+\+|\d+\s*(ms|s|users|req|ops)/i.test(l)).length;
  const impScore = Math.min(
    15,
    (allLines.length > 0 ? Math.min(8, Math.round((actionBulletCount / allLines.length) * 8)) : 0) +
      Math.min(7, quantifiedBulletCount * 3)
  );

  const categories: ResumeAnalysisCategoryScore[] = [
    {
      category: "Content Quality",
      score: cqScore,
      maxScore: 15,
      percentage: Math.round((cqScore / 15) * 100),
      explanation: `Evaluated section completeness (${sectionsPresentCount}/5 core sections) and professional summary clarity.`,
      strengths: cqStrengths,
      weaknesses: cqWeak,
      recommendations: cqRecs,
    },
    {
      category: "Technical Skills",
      score: tsScore,
      maxScore: 15,
      percentage: Math.round((tsScore / 15) * 100),
      explanation: `${skillNames.length} skills listed; ${evidencedSkills.length} substantiated inside experience/project context.`,
      strengths: tsStrengths,
      weaknesses: tsWeak,
      recommendations: tsRecs,
    },
    {
      category: "Projects",
      score: prScore,
      maxScore: 15,
      percentage: Math.round((prScore / 15) * 100),
      explanation: `Assessed ${projEntries.length} project(s) for technical explanation, tech stack tags, links, and outcomes.`,
      strengths: prStrengths,
      weaknesses: prWeak,
      recommendations: prRecs,
    },
    {
      category: "Experience",
      score: exScore,
      maxScore: 15,
      percentage: Math.round((exScore / 15) * 100),
      explanation: `${expEntries.length} experience entry evaluated for clarity, role depth, and verified results.`,
      strengths: exStrengths,
      weaknesses: exWeak,
      recommendations: exRecs,
    },
    {
      category: "Education",
      score: edScore,
      maxScore: 10,
      percentage: Math.round((edScore / 10) * 100),
      explanation: `${eduEntries.length} education entry checked for dates, degree, specialization, and grades.`,
      strengths: edStrengths,
      weaknesses: edWeak,
      recommendations: edRecs,
    },
    {
      category: "ATS Compatibility",
      score: atsCatScore,
      maxScore: 15,
      percentage: atsCompatibilityScore,
      explanation: atsIssues.length === 0 ? "Clean text parseability, standard section headings, and structured contact header." : atsIssues.join(" "),
      strengths: atsIssues.length === 0 ? ["Clean single-column structure and machine-readable headings."] : [],
      weaknesses: atsIssues,
      recommendations: atsIssues,
    },
    {
      category: "Language Quality",
      score: langScore,
      maxScore: 10,
      percentage: Math.round((langScore / 10) * 100),
      explanation: `${languageIssues.length} phrasing or spelling warning(s) detected across bullets and summary.`,
      strengths: languageIssues.length === 0 ? ["Clear active phrasing with zero detected typos."] : [],
      weaknesses: languageIssues.map((l) => l.issue),
      recommendations: languageIssues.map((l) => `Revise: ${l.issue}`),
    },
    {
      category: "Impact",
      score: impScore,
      maxScore: 15,
      percentage: Math.round((impScore / 15) * 100),
      explanation: `${actionBulletCount} strong action statements and ${quantifiedBulletCount} quantified result statements.`,
      strengths: quantifiedBulletCount > 0 ? [`Includes ${quantifiedBulletCount} quantified outcome(s).`] : [],
      weaknesses: quantifiedBulletCount === 0 ? ["Few or no measurable engineering results identified."] : [],
      recommendations: quantifiedBulletCount === 0 ? ["Add candidate-verified performance metrics where available."] : [],
    },
  ];

  // Overall Resume Quality Score strictly reflects genuine content categories (not arbitrary random numbers)
  const contentCategories = categories.filter((c) => c.category !== "ATS Compatibility");
  const earnedQuality = contentCategories.reduce((acc, c) => acc + c.score, 0);
  const maxQuality = contentCategories.reduce((acc, c) => acc + c.maxScore, 0);
  const resumeQualityScore = Math.round((earnedQuality / Math.max(1, maxQuality)) * 100);

  const jobOptimization = params.targetRole
    ? evaluateJobOptimization({
        targetRole: params.targetRole,
        targetCompany: params.targetCompany,
        jobDescription: params.jobDescription,
        resumeSkills: skillNames,
        resumeText: fullText,
        profile: params.profile,
      })
    : undefined;

  return {
    analyzedAt: new Date().toISOString(),
    resumeQualityScore,
    atsCompatibilityScore,
    jobRelevanceScore: jobOptimization?.jobRelevanceScore,
    categories,
    strengths: categories.flatMap((c) => c.strengths).slice(0, 6),
    weaknesses: categories.flatMap((c) => c.weaknesses).slice(0, 6),
    languageIssues,
    atsIssues,
    recommendations,
    jobOptimization,
  };
}

/**
 * Generates grounded AI resume recommendations via existing server-side /api/gemini/generate endpoint.
 * Enforces anti-fabrication checks and returns safe fallback status on malformed/missing-key/error responses.
 */
export async function fetchGroundedGeminiResumeSuggestions(params: {
  document?: ResumeDocument;
  extracted?: ResumeExtractedData;
  targetRole: string;
  targetCompany?: string;
}): Promise<{
  suggestions: ResumeRecommendation[];
  source: "gemini" | "fallback";
  error?: string;
}> {
  const aiStatus = await aiService.ensureInitialized(false);
  if (!aiStatus.available) {
    return {
      suggestions: [],
      source: "fallback",
      error: "Server Gemini AI not configured; deterministic analysis suggestions are active.",
    };
  }

  const factualSnapshot = params.document
    ? {
        summary: params.document.summary,
        skills: params.document.technicalSkills.map((s) => s.skillName),
        experience: params.document.experience.map((e) => ({ title: e.jobTitle, org: e.organization, bullets: e.bullets })),
        projects: params.document.projects.map((p) => ({ title: p.projectTitle, techs: p.technologies, bullets: p.bullets })),
      }
    : {
        summary: params.extracted?.summary || "",
        skills: params.extracted?.skills || [],
        experience: params.extracted?.experience || [],
        projects: params.extracted?.projects || [],
      };

  const prompt = `You are a Principal Technical Resume Advisor reviewing a candidate's ACTUAL factual career data for role "${params.targetRole}"${params.targetCompany ? ` at "${params.targetCompany}"` : ""}.

STRICT GROUNDING RULES (MANDATORY):
1. NEVER invent companies, degrees, metrics, numbers, years, certifications, or technologies not present in CANDIDATE_FACTS.
2. If recommending a quantified metric, write "[insert verified metric]" cleanly instead of inventing a percentage or number.
3. Provide 3 specific wording/clarity/impact improvements grounded in the actual bullets below.

CANDIDATE_FACTS:
${JSON.stringify(factualSnapshot)}

Return ONLY a valid JSON array of 1 to 3 objects (no markdown fences):
[
  {
    "category": "Content Quality" | "Projects" | "Experience" | "Impact" | "Language Quality",
    "targetSection": "summary" | "projects" | "experience",
    "originalContent": "exact snippet from CANDIDATE_FACTS",
    "problem": "why this phrasing is weak or incomplete",
    "suggestedImprovement": "tighter grounded rewrite without invented facts",
    "reason": "concrete recruiter/ATS benefit",
    "requiresUserMetric": boolean
  }
]`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    const res = await fetch("/api/gemini/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || !data.text) {
      return {
        suggestions: [],
        source: "fallback",
        error: data?.error || "Gemini suggestion request failed; deterministic suggestions remain active.",
      };
    }

    const match = String(data.text).match(/\[[\s\S]*\]/);
    if (!match) {
      return { suggestions: [], source: "fallback", error: "Malformed Gemini suggestion output rejected." };
    }
    const parsed = JSON.parse(match[0]);
    if (!Array.isArray(parsed)) {
      return { suggestions: [], source: "fallback", error: "Invalid Gemini JSON array rejected." };
    }

    const validSections = new Set(["summary", "skills", "experience", "projects", "education", "certifications", "achievements", "optional", "header"]);
    const validCategories = new Set(["Content Quality", "Technical Skills", "Projects", "Experience", "Education", "ATS Compatibility", "Language Quality", "Impact"]);

    const clean: ResumeRecommendation[] = [];
    parsed.slice(0, 4).forEach((item: any, idx: number) => {
      if (!item || typeof item !== "object") return;
      if (typeof item.problem !== "string" || typeof item.suggestedImprovement !== "string") return;
      if (!item.problem.trim() || !item.suggestedImprovement.trim()) return;

      clean.push({
        id: `rec_gemini_${Date.now()}_${idx}`,
        category: validCategories.has(item.category) ? item.category : "Content Quality",
        targetSection: validSections.has(item.targetSection) ? item.targetSection : "summary",
        originalContent: typeof item.originalContent === "string" ? item.originalContent : "",
        problem: item.problem.trim(),
        suggestedImprovement: item.suggestedImprovement.trim(),
        reason: typeof item.reason === "string" && item.reason.trim() ? item.reason.trim() : "Clarity and ATS impact improvement.",
        requiresUserMetric: Boolean(item.requiresUserMetric),
        source: "gemini",
        status: "pending",
      });
    });

    if (clean.length === 0) {
      return { suggestions: [], source: "fallback", error: "Gemini returned zero valid suggestions; fallback active." };
    }
    return { suggestions: clean, source: "gemini" };
  } catch (err: any) {
    return {
      suggestions: [],
      source: "fallback",
      error: err?.message || "Gemini suggestion call failed; deterministic suggestions remain active.",
    };
  }
}
