import assert from "node:assert/strict";
import zlib from "node:zlib";
import { SEED_PROFILE } from "../src/lib/mock-data";
import { storage } from "../src/lib/storage";
import { profileService } from "../src/lib/services/profileService";
import { resumeService } from "../src/lib/services/resumeService";
import {
  assessProfileCompleteness,
  validateStructuredProfile,
} from "../src/lib/validation";
import {
  extractStructuredResumeFromFile,
  extractTextFromPdfBuffer,
} from "../src/lib/resume/extractor";
import {
  RESUME_TEMPLATES,
  compareProfileAndExtraction,
  generateResumeFromProfile,
} from "../src/lib/resume/generator";
import {
  analyzeResume,
  evaluateJobOptimization,
  fetchGroundedGeminiResumeSuggestions,
} from "../src/lib/resume/analyzer";
import {
  exportResumeToDocxBytes,
  exportResumeToPdfBytes,
} from "../src/lib/resume/exporter";
import { ResumeDocument, UserProfile } from "../src/types";

const store = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = globalThis;
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => {
    store.set(k, v);
  },
  removeItem: (k: string) => {
    store.delete(k);
  },
  clear: () => store.clear(),
  key: (i: number) => Array.from(store.keys())[i] ?? null,
  get length() {
    return store.size;
  },
};

function makeArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const out = new Uint8Array(bytes.byteLength);
  out.set(bytes);
  return out.buffer;
}

function buildFlatePdf(lines: string[]): ArrayBuffer {
  const contentStreamLines = [
    "BT",
    "/F1 11 Tf",
    "50 750 Td",
    ...lines.map((l) => `(${l.replace(/[()\\]/g, "\\$&")}) Tj 0 -14 Td`),
    "ET",
  ].join("\n");
  const compressed = zlib.deflateSync(Buffer.from(contentStreamLines, "utf8"));
  const header = Buffer.from(
    "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>\nendobj\n4 0 obj\n<< /Filter /FlateDecode /Length " +
      compressed.length +
      " >>\nstream\n",
    "latin1"
  );
  const footer = Buffer.from("\nendstream\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF", "latin1");
  const combined = Buffer.concat([header, compressed, footer]);
  return makeArrayBuffer(new Uint8Array(combined));
}

async function runTests() {
  let passed = 0;
  const test = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed++;
    console.log(`PASS [${passed}]: ${name}`);
  };

  storage.set("auth_current_user", {
    id: "user_demo_01",
    name: "Arjun Sharma",
    email: "arjun.sharma@college.edu",
    provider: "demo",
    createdAt: new Date().toISOString(),
    isDemo: true,
  });

  // 1. Seed Profile Baseline Validation & Completeness
  await test("Seed Profile passes structured validation and scores >= 85 completeness", () => {
    const profile = profileService.resetToDefault();
    const validation = validateStructuredProfile(profile);
    assert.equal(validation.isValid, true, `Unexpected validation errors: ${JSON.stringify(validation.errors)}`);
    assert.equal(validation.errors.length, 0);

    const completeness = assessProfileCompleteness(profile);
    assert.ok(completeness.overallPercentage >= 85, `Expected completeness >= 85, got ${completeness.overallPercentage}`);
    assert.equal(completeness.categories.reduce((s, c) => s + c.maxScore, 0), 100);
  });

  // 2. Profile Validation Negative Cases (Error Tiers)
  await test("Profile validator blocks invalid phone, email, URLs, reversed dates, CGPA > 10 & detects duplicates", () => {
    const broken: UserProfile = {
      ...structuredClone(SEED_PROFILE),
      fullName: "A",
      email: "not-an-email",
      phoneNumber: "123",
      linkedinUrl: "ftp://bad-url.com",
      education: [
        {
          institutionName: "NIT Trichy",
          degreeOrQualification: "B.Tech",
          startYear: 2026,
          graduationYear: 2022,
          gradeOrPercentage: "12.5/10",
        },
      ],
      technicalSkills: [
        { skillName: "TypeScript", category: "Languages", proficiencyLevel: "advanced" },
        { skillName: "typescript", category: "Frameworks", proficiencyLevel: "intermediate" },
      ],
      projects: [
        {
          projectTitle: "Empty Project",
          description: "Short",
          technologies: ["React"],
        },
      ],
    };

    const report = validateStructuredProfile(broken);
    assert.equal(report.isValid, false);
    assert.ok(report.errors.some((e) => e.field === "email"));
    assert.ok(report.errors.some((e) => e.field === "phoneNumber"));
    assert.ok(report.errors.some((e) => e.field === "linkedinUrl"));
    assert.ok(report.errors.some((e) => e.section === "education" && /earlier than start year/i.test(e.message)));
    assert.ok(report.errors.some((e) => e.section === "education" && /grade|cgpa/i.test(e.message)));
    assert.ok(report.warnings.some((w) => w.section === "skills"));
    assert.ok(report.warnings.some((w) => w.section === "projects"));
  });

  await test("Completeness calculator cannot be gamed to 100% via optional sections alone", () => {
    const gamed: UserProfile = {
      id: "prof_game",
      userId: "u_game",
      fullName: "Test User",
      email: "test@example.com",
      education: [],
      technicalSkills: [],
      softSkills: [],
      projects: [],
      experience: [],
      certifications: [],
      achievements: [],
      careerGoals: { targetJobRole: "", preferredCompanies: [] },
      optionalSections: {
        leadership: [{ title: "Club President" }],
        volunteering: [{ title: "Teaching" }],
        extracurriculars: [{ title: "Hackathon" }],
        publications: [{ title: "Paper" }],
        relevantCoursework: ["Operating Systems", "Distributed Systems"],
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const report = assessProfileCompleteness(gamed);
    assert.ok(report.overallPercentage <= 20, `Empty core profile must stay low score, got ${report.overallPercentage}`);
    assert.ok(report.missingCritical.length > 0);
  });

  // 3. User Isolation Check
  await test("Profile and Resume storage isolate User A vs User B cleanly", () => {
    storage.set("auth_current_user", {
      id: "user_alpha",
      name: "Alpha",
      email: "alpha@example.com",
      provider: "email",
      createdAt: new Date().toISOString(),
    });
    const userAProfile = profileService.getProfile();
    profileService.saveProfile({ ...userAProfile, fullName: "Alpha Candidate" });

    storage.set("auth_current_user", {
      id: "user_beta",
      name: "Beta",
      email: "beta@example.com",
      provider: "email",
      createdAt: new Date().toISOString(),
    });
    const userBProfile = profileService.getProfile();
    assert.notEqual(userBProfile.fullName, "Alpha Candidate");
    assert.equal(resumeService.getResumes().length, 0);

    // Restore demo user
    storage.set("auth_current_user", {
      id: "user_demo_01",
      name: "Arjun Sharma",
      email: "arjun.sharma@college.edu",
      provider: "demo",
      createdAt: new Date().toISOString(),
      isDemo: true,
    });
  });

  // 4. Workflow A Selective Generation & All 4 Templates
  await test("Workflow A generates selective ResumeDocument respecting inclusions & differing template orders", () => {
    const profile = profileService.getProfile();
    const { document } = generateResumeFromProfile({
      profile,
      templateId: "graduate-fresher",
      targetRole: "Backend Engineer",
      targetCompany: "Stripe",
      selection: {
        includedSkills: ["JavaScript / TypeScript", "Node.js & Express", "PostgreSQL & SQL"],
        includedProjectTitles: [profile.projects[0].projectTitle],
        includedExperienceKeys: [],
        includedEducationIndices: [0],
        includedCertNames: [],
        includedAchievementTitles: [],
        includeSoftSkills: false,
        includeOptionalSections: false,
      },
    });

    assert.equal(document.templateId, "graduate-fresher");
    assert.deepEqual(
      document.technicalSkills.map((s) => s.skillName),
      ["JavaScript / TypeScript", "Node.js & Express", "PostgreSQL & SQL"]
    );
    assert.equal(document.projects.length, 1);
    assert.equal(document.experience.length, 0);
    assert.equal(document.certifications.length, 0);
    assert.ok(
      document.sectionOrder.indexOf("education") < document.sectionOrder.indexOf("experience"),
      "Graduate template should order Education before Experience"
    );

    const techOrder = RESUME_TEMPLATES.find((t) => t.id === "technical")!.defaultOrder;
    const fresherOrder = RESUME_TEMPLATES.find((t) => t.id === "graduate-fresher")!.defaultOrder;
    assert.notDeepEqual(techOrder, fresherOrder);
  });

  // 5. Real Binary DOCX & PDF Round-Trip Extraction + Multi-Page PDF
  await test("DOCX and PDF exporters produce valid binary documents that round-trip extract cleanly", async () => {
    const profile = profileService.getProfile();
    const { document } = generateResumeFromProfile({
      profile,
      templateId: "ats-professional",
      targetRole: "Full Stack Engineer",
    });

    const docxBytes = exportResumeToDocxBytes(document);
    assert.equal(docxBytes[0], 0x50);
    assert.equal(docxBytes[1], 0x4b);

    const extractedDocx = await extractStructuredResumeFromFile("arjun_resume.docx", makeArrayBuffer(docxBytes));
    assert.equal(extractedDocx.extractionStatus, "success");
    assert.ok(extractedDocx.extractionConfidence >= 65);
    assert.ok(extractedDocx.rawText.includes("Arjun Sharma"));
    assert.ok(extractedDocx.skills.some((s) => /TypeScript/i.test(s)));
    assert.ok(extractedDocx.education.length >= 1);

    const pdfBytes = exportResumeToPdfBytes(document);
    const pdfStr = Buffer.from(pdfBytes).toString("latin1");
    assert.ok(pdfStr.startsWith("%PDF-1.4"));

    const extractedPdf = await extractStructuredResumeFromFile("arjun_resume.pdf", makeArrayBuffer(pdfBytes));
    assert.equal(extractedPdf.extractionStatus, "success");
    assert.ok(extractedPdf.rawText.includes("Arjun Sharma"));
    assert.ok(extractedPdf.skills.some((s) => /Next\.js|TypeScript|PostgreSQL/i.test(s)));

    // Multi-page PDF check when content is large
    const longDoc: ResumeDocument = {
      ...document,
      experience: Array.from({ length: 12 }, (_, idx) => ({
        organization: `Engineering Corp ${idx + 1}`,
        jobTitle: "Senior Backend Engineer",
        startDate: "2022-01",
        endDate: "2024-01",
        bullets: [
          "Architected fault-tolerant distributed API gateways handling 12,000 requests/second with sub-20ms p99 latency.",
          "Led database sharding migration in PostgreSQL and automated CI/CD regression pipelines reducing deploy time by 45%.",
        ],
        technologiesUsed: ["TypeScript", "PostgreSQL", "Docker"],
      })),
    };
    const multiPdfBytes = exportResumeToPdfBytes(longDoc);
    const multiPdfStr = Buffer.from(multiPdfBytes).toString("latin1");
    const pageMatches = multiPdfStr.match(/\/Type \/Page\b/g) || [];
    assert.ok(pageMatches.length >= 2, `Expected multi-page PDF, got ${pageMatches.length} pages`);
  });

  // 6. FlateDecode Compressed PDF + Corrupt Image-Only PDF Handling
  await test("FlateDecode compressed PDF extracts real text, and corrupt/image-only PDF fails safely without inventing skills", async () => {
    const compressedBuf = buildFlatePdf([
      "Priya Nair",
      "priya.nair@example.com | +91 9811122334 | linkedin.com/in/priyanair",
      "TECHNICAL SKILLS",
      "Rust, Go, Kubernetes, Terraform, PostgreSQL",
      "EXPERIENCE",
      "Systems Intern — CloudScale Labs (May 2024 - Aug 2024)",
      "- Reduced tail latency by 34% across gRPC ingestion workers.",
      "EDUCATION",
      "B.Tech Computer Science — IIT Madras (2025) CGPA: 9.1/10",
    ]);

    const pdfRes = await extractStructuredResumeFromFile("priya_systems.pdf", compressedBuf);
    assert.equal(pdfRes.extractionStatus, "success");
    assert.ok(pdfRes.skills.includes("Rust"));
    assert.ok(pdfRes.skills.includes("Kubernetes"));

    const junkBytes = new TextEncoder().encode("NOT A VALID PDF STREAM OR SCANNED IMAGE WITHOUT TEXT");
    const failedPdf = await extractStructuredResumeFromFile("frontend_react_senior.pdf", makeArrayBuffer(junkBytes));
    assert.equal(failedPdf.extractionStatus, "failed");
    assert.equal(failedPdf.skills.length, 0, "Must NEVER guess skills from filename on failed extraction");
    assert.ok(failedPdf.warnings.length > 0);
  });

  // 7. Reproducible 8-Category Analysis, Separated Metrics, & Anti-Fabrication JD Match
  await test("Analyzer separates Quality, ATS, and Job Relevance scores reproducibly without hallucinating missing JD skills", () => {
    const profile = profileService.getProfile();
    const { document } = generateResumeFromProfile({
      profile,
      templateId: "ats-professional",
      targetRole: "Cloud Infrastructure Engineer",
    });

    const jd = "Required skills: TypeScript, PostgreSQL, Docker, Kubernetes, Terraform, Rust.";
    const report1 = analyzeResume({ document, profile, targetRole: "Cloud Infrastructure Engineer", jobDescription: jd });
    const report2 = analyzeResume({ document, profile, targetRole: "Cloud Infrastructure Engineer", jobDescription: jd });

    assert.equal(report1.categories.length, 8);
    assert.equal(report1.resumeQualityScore, report2.resumeQualityScore);
    assert.equal(report1.atsCompatibilityScore, report2.atsCompatibilityScore);
    assert.equal(report1.jobRelevanceScore, report2.jobRelevanceScore);

    assert.ok(report1.jobOptimization);
    assert.ok(report1.jobOptimization!.missingFromProfileAndResume.includes("Rust"));
    assert.ok(report1.jobOptimization!.missingFromProfileAndResume.includes("Terraform"));
    assert.ok(!report1.jobOptimization!.evidencedInResumeSkills.includes("Rust"));

    const weakOpt = evaluateJobOptimization({
      targetRole: "Backend Engineer",
      jobDescription: "Requires Python and Kafka",
      resumeSkills: ["Python"],
      resumeText: "Worked on backend tasks.",
      profile,
    });
    assert.ok(weakOpt.missingFromProfileAndResume.includes("Kafka"));
  });

  // 8. Workflow B: Diff, Non-Destructive Sync, & Original File Preservation
  await test("Workflow B detects missing Profile skills, syncs non-destructively, preserves originals on improved version", async () => {
    profileService.resetToDefault();
    const profileBefore = profileService.getProfile();
    const originalBio = profileBefore.bio;

    const extBuf = await extractStructuredResumeFromFile(
      "custom.pdf",
      buildFlatePdf([
        "Arjun Sharma",
        "arjun.sharma@college.edu",
        "TECHNICAL SKILLS",
        "TypeScript, GraphQL, Rust",
        "CERTIFICATIONS",
        "Certified Kubernetes Application Developer — CNCF",
      ])
    );

    const diff = compareProfileAndExtraction(profileBefore, extBuf);
    assert.ok(diff.missingInProfile.skills.includes("GraphQL"));
    assert.ok(diff.missingInProfile.skills.includes("Rust"));

    const { addedCount } = profileService.syncMissingFromResumeExtraction({
      skills: extBuf.skills,
      certifications: extBuf.certifications,
    });
    assert.ok(addedCount >= 2);
    const profileAfter = profileService.getProfile();
    assert.equal(profileAfter.bio, originalBio, "Sync must preserve existing profile bio untouched");
    assert.ok(profileAfter.technicalSkills.some((s) => s.skillName === "GraphQL"));

    const fakeBlob = new Blob([buildFlatePdf(["Arjun Sharma", "arjun@college.edu", "SKILLS", "TypeScript"])], {
      type: "application/pdf",
    });
    const uploaded = await resumeService.uploadResume({
      title: "Original Upload.pdf",
      originalFilename: "Original Upload.pdf",
      fileType: "pdf",
      fileSize: fakeBlob.size,
      fileBlob: fakeBlob,
    });

    const improved = resumeService.createImprovedVersion({
      sourceResumeId: uploaded.id,
      updatedDocument: {
        ...resumeService.getOrBuildPreviewDocument(uploaded),
        summary: "Improved tailored summary with clear engineering scope.",
      },
    });
    assert.ok(improved);
    assert.equal(improved!.origin, "improved-version");
    assert.equal(improved!.sourceResumeId, uploaded.id);

    const origStillThere = resumeService.getResumeById(uploaded.id);
    assert.ok(origStillThere, "Original uploaded resume must remain preserved");
    assert.equal(origStillThere!.origin, "uploaded");
    assert.notEqual(origStillThere!.id, improved!.id);
  });

  // 9. Gemini Suggestion Fallback Safety
  await test("Gemini resume suggestions fail closed cleanly when API fails or returns malformed payload", async () => {
    const origFetch = globalThis.fetch;
    (globalThis as unknown as { fetch: typeof fetch }).fetch = (async () =>
      new Response(JSON.stringify({ invalid: true }), { status: 500 })) as typeof fetch;

    try {
      const profile = profileService.getProfile();
      const { document } = generateResumeFromProfile({
        profile,
        templateId: "ats-professional",
        targetRole: "Backend Engineer",
      });
      const res = await fetchGroundedGeminiResumeSuggestions({
        document,
        targetRole: "Backend Engineer",
      });
      assert.equal(res.source, "fallback");
      assert.equal(res.suggestions.length, 0);
      assert.ok(res.error);
    } finally {
      (globalThis as unknown as { fetch: typeof fetch }).fetch = origFetch;
    }
  });

  await test("extractTextFromPdfBuffer gracefully rejects empty arraybuffer", async () => {
    const empty = await extractTextFromPdfBuffer(new ArrayBuffer(0));
    assert.equal(empty.text, "");
    assert.ok(empty.warnings.length > 0);
  });

  console.log(`\nSUMMARY: ${passed} tests passed, 0 failed.`);
}

runTests().catch((err) => {
  console.error("TEST SUITE FAILED:", err);
  process.exit(1);
});
