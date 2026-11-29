import { storage } from "@/lib/storage";
import { fileStorage } from "@/lib/indexedDb";
import { SEED_RESUMES } from "@/lib/mock-data";
import { authService } from "./authService";
import { profileService } from "./profileService";
import { extractStructuredResumeFromFile } from "@/lib/resume/extractor";
import { analyzeResume } from "@/lib/resume/analyzer";
import {
  ProfileResumeSelection,
  applyRecommendationToDocument,
  buildDocumentFromExtraction,
  compareProfileAndExtraction,
  generateResumeFromProfile,
} from "@/lib/resume/generator";
import { exportResumeToDocxBytes, exportResumeToPdfBytes } from "@/lib/resume/exporter";
import {
  ProfileResumeDiffReport,
  ProfileValidationReport,
  Resume,
  ResumeDocument,
  ResumeExtractedData,
  ResumeTemplateId,
  UserProfile,
} from "@/types";

function getResumesKey(userId?: string): string {
  const user = authService.getCurrentUser();
  const uid = userId || user?.id || "user_demo_01";
  return uid === "user_demo_01" ? "user_resumes_demo" : `user_resumes_${uid}`;
}

function formatBytes(size: number): string {
  if (size > 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}

function sanitizeFilenamePart(value: string): string {
  return value
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48) || "Resume";
}

function docToExtractedShape(doc: ResumeDocument): ResumeExtractedData {
  const rawLines: string[] = [
    doc.header.fullName,
    doc.header.email,
    doc.header.phoneNumber || "",
    doc.summary,
    ...doc.technicalSkills.map((s) => s.skillName),
    ...doc.softSkills,
    ...doc.experience.flatMap((e) => [e.jobTitle, e.organization, ...e.bullets]),
    ...doc.projects.flatMap((p) => [p.projectTitle, ...p.bullets]),
    ...doc.education.map((ed) => `${ed.degreeOrQualification} ${ed.institutionName} ${ed.gradeOrPercentage || ""}`),
  ].filter(Boolean);

  return {
    rawText: rawLines.join("\n"),
    fileFormat: "text",
    extractionStatus: "success",
    extractionConfidence: 100,
    warnings: [],
    detectedSections: doc.enabledSections,
    personal: { ...doc.header },
    summary: doc.summary,
    skills: doc.technicalSkills.map((s) => s.skillName).filter(Boolean),
    educationLines: doc.education.map((ed) => `${ed.degreeOrQualification} — ${ed.institutionName}`),
    education: doc.education,
    experience: doc.experience.map((e) => ({
      organization: e.organization,
      jobTitle: e.jobTitle,
      employmentType: (e.employmentType as "internship" | "full-time" | "part-time" | "freelance" | "research") || "internship",
      startDate: e.startDate,
      endDate: e.endDate,
      currentRoleStatus: e.currentRoleStatus,
      duration: [e.startDate, e.currentRoleStatus ? "Present" : e.endDate].filter(Boolean).join(" - "),
      description: e.bullets.join(" "),
      responsibilities: e.bullets,
      technologiesUsed: e.technologiesUsed,
    })),
    projects: doc.projects.map((p) => ({
      projectTitle: p.projectTitle,
      role: p.role,
      duration: p.duration,
      description: p.bullets[0] || "",
      implementationDetails: p.bullets[1],
      impactOrOutcome: p.bullets[2],
      technologiesUsed: p.technologies || [],
      repositoryUrl: p.repositoryUrl,
      projectUrl: p.projectUrl,
    })),
    certifications: doc.certifications,
    achievements: doc.achievements,
  };
}

function mergeRecommendationStatuses(
  previous: Resume["analysisReport"] | undefined,
  next: NonNullable<Resume["analysisReport"]>
): NonNullable<Resume["analysisReport"]> {
  if (!previous) return next;
  const statusMap = new Map(previous.recommendations.map((r) => [r.id, r.status]));
  return {
    ...next,
    recommendations: next.recommendations.map((rec) => ({
      ...rec,
      status: statusMap.get(rec.id) || rec.status,
    })),
  };
}

export const resumeService = {
  getResumes(): Resume[] {
    const user = authService.getCurrentUser();
    const isDemo = !user || user.id === "user_demo_01" || user.email === "arjun.sharma@college.edu";
    const key = getResumesKey(user?.id);

    if (isDemo) {
      return storage.get<Resume[]>(key, SEED_RESUMES);
    }

    // Registered users start cleanly with empty collection
    return storage.get<Resume[]>(key, []);
  },

  getResumeById(id: string): Resume | undefined {
    return this.getResumes().find((r) => r.id === id);
  },

  /**
   * Builds a safe previewable ResumeDocument for any stored resume (including legacy/seeded ones)
   * without writing unrequested changes back to storage.
   */
  getOrBuildPreviewDocument(resume: Resume): ResumeDocument {
    if (resume.document) return resume.document;
    if (resume.extractedData && resume.extractedData.extractionStatus !== "failed") {
      const doc = buildDocumentFromExtraction({
        extracted: resume.extractedData,
        templateId: resume.templateId || "ats-professional",
        targetRole: resume.targetRole || "Software Development Engineer",
        targetCompany: resume.targetCompany,
      });
      return { ...doc, id: resume.id };
    }
    const profile = profileService.getProfile();
    const { document } = generateResumeFromProfile({
      profile,
      templateId: resume.templateId || "ats-professional",
      targetRole: resume.targetRole || profile.careerGoals.targetJobRole || "Software Development Engineer",
      targetCompany: resume.targetCompany,
      selection: resume.skillsExtracted.length > 0 ? { includedSkills: resume.skillsExtracted } : undefined,
    });
    return {
      ...document,
      id: resume.id,
      summary: resume.contentSummary || document.summary,
    };
  },

  async uploadResume(params: {
    title: string;
    originalFilename: string;
    fileType: "pdf" | "docx";
    fileSize: number;
    targetRole?: string;
    targetCompany?: string;
    jobDescription?: string;
    description?: string;
    fileBlob?: Blob | File;
  }): Promise<Resume> {
    const user = authService.getCurrentUser();
    const userId = user?.id || "user_demo_01";
    const list = this.getResumes();
    const key = getResumesKey(userId);
    const targetRoleResolved = params.targetRole?.trim() || "Software Development Engineer (SDE-1)";
    const newResumeId = `res_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // Store untouched original binary in IndexedDB
    if (params.fileBlob) {
      try {
        await fileStorage.saveResumeFile(newResumeId, params.fileBlob, params.originalFilename);
      } catch (err) {
        console.warn("Failed to save resume binary to IndexedDB:", err);
      }
    }

    let extractedData: ResumeExtractedData;
    if (params.fileBlob) {
      try {
        const buffer = await params.fileBlob.arrayBuffer();
        extractedData = await extractStructuredResumeFromFile(params.originalFilename, buffer);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to read file binary.";
        extractedData = {
          rawText: "",
          fileFormat: params.fileType,
          extractionStatus: "failed",
          extractionConfidence: 0,
          warnings: [`Binary extraction error: ${msg}`],
          detectedSections: [],
          personal: {},
          skills: [],
          educationLines: [],
          education: [],
          experience: [],
          projects: [],
          certifications: [],
          achievements: [],
        };
      }
    } else {
      extractedData = {
        rawText: "",
        fileFormat: params.fileType,
        extractionStatus: "failed",
        extractionConfidence: 0,
        warnings: ["No file binary was supplied; extraction could not inspect document contents."],
        detectedSections: [],
        personal: {},
        skills: [],
        educationLines: [],
        education: [],
        experience: [],
        projects: [],
        certifications: [],
        achievements: [],
      };
    }

    const groundedDoc =
      extractedData.extractionStatus !== "failed"
        ? buildDocumentFromExtraction({
            extracted: extractedData,
            templateId: "ats-professional",
            targetRole: targetRoleResolved,
            targetCompany: params.targetCompany,
          })
        : undefined;

    const profile = profileService.getProfile();
    const analysisReport = analyzeResume({
      extracted: extractedData,
      document: groundedDoc,
      profile,
      targetRole: targetRoleResolved,
      targetCompany: params.targetCompany,
      jobDescription: params.jobDescription,
    });

    const skillsExtracted = Array.from(new Set(extractedData.skills.filter(Boolean)));
    const summaryText =
      extractedData.extractionStatus === "failed"
        ? `Uploaded ${params.originalFilename}. Text extraction failed or document appears image-based — please review and enter details manually.`
        : extractedData.summary ||
          `Extracted ${extractedData.detectedSections.length} sections (${skillsExtracted.slice(0, 6).join(", ") || "no explicit skill list parsed"}). Confidence: ${extractedData.extractionConfidence}%.`;

    const newResume: Resume = {
      id: newResumeId,
      userId,
      title: params.title.trim(),
      originalFilename: params.originalFilename,
      fileType: params.fileType,
      fileSize: params.fileSize,
      fileSizeFormatted: formatBytes(params.fileSize),
      isPrimary: list.length === 0,
      targetRole: targetRoleResolved,
      targetCompany: params.targetCompany,
      description: params.description || `Uploaded on ${new Date().toLocaleDateString()}`,
      skillsExtracted,
      uploadedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      contentSummary: summaryText,
      origin: "uploaded",
      templateId: "ats-professional",
      extractedData,
      document: groundedDoc ? { ...groundedDoc, id: newResumeId } : undefined,
      analysisReport,
    };

    list.unshift(newResume);
    storage.set(key, list);
    return newResume;
  },

  async reanalyzeResume(
    id: string,
    options?: {
      targetRole?: string;
      targetCompany?: string;
      jobDescription?: string;
      reextractFromBlob?: boolean;
    }
  ): Promise<Resume | null> {
    const user = authService.getCurrentUser();
    const key = getResumesKey(user?.id);
    const list = this.getResumes();
    const index = list.findIndex((r) => r.id === id);
    if (index === -1) return null;

    const current = list[index];
    let extractedData = current.extractedData;

    if (options?.reextractFromBlob) {
      try {
        const stored = await fileStorage.getResumeFile(id);
        if (stored?.blob) {
          const buffer = await stored.blob.arrayBuffer();
          extractedData = await extractStructuredResumeFromFile(stored.filename || current.originalFilename, buffer);
        }
      } catch (err) {
        console.warn("Re-extraction error:", err);
      }
    }

    const targetRole = options?.targetRole ?? current.targetRole ?? "Software Development Engineer";
    const targetCompany = options?.targetCompany ?? current.targetCompany;
    const profile = profileService.getProfile();
    const previewDoc = current.document || (extractedData && extractedData.extractionStatus !== "failed"
      ? buildDocumentFromExtraction({ extracted: extractedData, templateId: current.templateId || "ats-professional", targetRole, targetCompany })
      : undefined);

    const freshReport = analyzeResume({
      extracted: extractedData,
      document: previewDoc,
      profile,
      targetRole,
      targetCompany,
      jobDescription: options?.jobDescription,
    });

    const updated: Resume = {
      ...current,
      targetRole,
      targetCompany,
      extractedData,
      document: current.document || previewDoc,
      skillsExtracted: extractedData?.skills.length ? extractedData.skills : current.skillsExtracted,
      analysisReport: mergeRecommendationStatuses(current.analysisReport, freshReport),
      updatedAt: new Date().toISOString(),
    };

    list[index] = updated;
    storage.set(key, list);
    return updated;
  },

  updateExtractedData(
    id: string,
    extractedData: ResumeExtractedData,
    options?: { targetRole?: string; targetCompany?: string; jobDescription?: string }
  ): Resume | null {
    const user = authService.getCurrentUser();
    const key = getResumesKey(user?.id);
    const list = this.getResumes();
    const index = list.findIndex((r) => r.id === id);
    if (index === -1) return null;

    const current = list[index];
    const targetRole = options?.targetRole ?? current.targetRole ?? "Software Development Engineer";
    const targetCompany = options?.targetCompany ?? current.targetCompany;
    const rebuiltDoc = buildDocumentFromExtraction({
      extracted: extractedData,
      templateId: current.templateId || "ats-professional",
      targetRole,
      targetCompany,
    });
    rebuiltDoc.id = current.id;

    const profile = profileService.getProfile();
    const freshReport = analyzeResume({
      extracted: extractedData,
      document: rebuiltDoc,
      profile,
      targetRole,
      targetCompany,
      jobDescription: options?.jobDescription,
    });

    const updated: Resume = {
      ...current,
      targetRole,
      targetCompany,
      extractedData,
      document: rebuiltDoc,
      skillsExtracted: Array.from(new Set(extractedData.skills.filter(Boolean))),
      analysisReport: freshReport,
      updatedAt: new Date().toISOString(),
    };

    list[index] = updated;
    storage.set(key, list);
    return updated;
  },

  createResumeFromProfile(params: {
    profile: UserProfile;
    templateId: ResumeTemplateId;
    targetRole: string;
    targetCompany?: string;
    jobDescription?: string;
    selection?: ProfileResumeSelection;
    title?: string;
  }): { resume: Resume; advisories: string[]; validation: ProfileValidationReport } {
    const user = authService.getCurrentUser();
    const userId = user?.id || params.profile.userId || "user_demo_01";
    const key = getResumesKey(userId);
    const list = this.getResumes();

    const { document, advisories, validation } = generateResumeFromProfile({
      profile: params.profile,
      templateId: params.templateId,
      targetRole: params.targetRole,
      targetCompany: params.targetCompany,
      jobDescription: params.jobDescription,
      selection: params.selection,
    });

    const newId = document.id;
    const analysisReport = analyzeResume({
      document,
      profile: params.profile,
      targetRole: params.targetRole,
      targetCompany: params.targetCompany,
      jobDescription: params.jobDescription,
    });

    const skillsExtracted = Array.from(new Set(document.technicalSkills.map((s) => s.skillName).filter(Boolean)));
    const title =
      params.title?.trim() ||
      `${params.targetRole}${params.targetCompany ? ` — ${params.targetCompany}` : ""} Resume`;
    const filename = `${sanitizeFilenamePart(params.profile.fullName)}_${sanitizeFilenamePart(params.targetRole)}.pdf`;

    const pdfBytes = exportResumeToPdfBytes(document);
    const newResume: Resume = {
      id: newId,
      userId,
      title,
      originalFilename: filename,
      fileType: "pdf",
      fileSize: pdfBytes.byteLength,
      fileSizeFormatted: formatBytes(pdfBytes.byteLength),
      isPrimary: list.length === 0,
      targetRole: params.targetRole,
      targetCompany: params.targetCompany,
      description: `Generated from profile using ${params.templateId} template`,
      skillsExtracted,
      uploadedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      contentSummary: document.summary,
      origin: "generated-from-profile",
      templateId: params.templateId,
      document,
      analysisReport,
      profileSyncedAt: new Date().toISOString(),
    };

    list.unshift(newResume);
    storage.set(key, list);
    return { resume: newResume, advisories, validation };
  },

  createImprovedVersion(params: {
    sourceResumeId: string;
    updatedDocument: ResumeDocument;
    targetRole?: string;
    targetCompany?: string;
    jobDescription?: string;
    title?: string;
  }): Resume | null {
    const user = authService.getCurrentUser();
    const userId = user?.id || "user_demo_01";
    const key = getResumesKey(userId);
    const list = this.getResumes();
    const source = list.find((r) => r.id === params.sourceResumeId);
    if (!source) return null;

    const newId = `res_imp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();
    const cleanDoc: ResumeDocument = {
      ...params.updatedDocument,
      id: newId,
      targetRole: params.targetRole || params.updatedDocument.targetRole || source.targetRole || "Software Engineer",
      targetCompany: params.targetCompany ?? params.updatedDocument.targetCompany ?? source.targetCompany,
      updatedAt: now,
    };

    const profile = profileService.getProfile();
    const analysisReport = analyzeResume({
      document: cleanDoc,
      profile,
      targetRole: cleanDoc.targetRole,
      targetCompany: cleanDoc.targetCompany,
      jobDescription: params.jobDescription,
    });

    const pdfBytes = exportResumeToPdfBytes(cleanDoc);
    const baseTitle = source.title.replace(/\.(pdf|docx)$/i, "");
    const title = params.title?.trim() || `${baseTitle} (Improved Version)`;

    const improvedResume: Resume = {
      id: newId,
      userId,
      title,
      originalFilename: `${sanitizeFilenamePart(cleanDoc.header.fullName || title)}_Improved.pdf`,
      fileType: "pdf",
      fileSize: pdfBytes.byteLength,
      fileSizeFormatted: formatBytes(pdfBytes.byteLength),
      isPrimary: false,
      targetRole: cleanDoc.targetRole,
      targetCompany: cleanDoc.targetCompany,
      description: `Improved version generated from "${source.title}"`,
      skillsExtracted: Array.from(new Set(cleanDoc.technicalSkills.map((s) => s.skillName).filter(Boolean))),
      uploadedAt: now,
      updatedAt: now,
      contentSummary: cleanDoc.summary,
      origin: "improved-version",
      sourceResumeId: source.id,
      templateId: cleanDoc.templateId,
      document: cleanDoc,
      analysisReport,
    };

    // Original source resume and its IndexedDB file stay completely untouched
    list.unshift(improvedResume);
    storage.set(key, list);
    return improvedResume;
  },

  updateResumeDocument(
    id: string,
    doc: ResumeDocument,
    options?: { jobDescription?: string }
  ): Resume | null {
    const user = authService.getCurrentUser();
    const key = getResumesKey(user?.id);
    const list = this.getResumes();
    const index = list.findIndex((r) => r.id === id);
    if (index === -1) return null;

    const current = list[index];
    const now = new Date().toISOString();
    const updatedDoc: ResumeDocument = { ...doc, id: current.id, updatedAt: now };
    const profile = profileService.getProfile();
    const freshReport = analyzeResume({
      document: updatedDoc,
      profile,
      targetRole: updatedDoc.targetRole || current.targetRole,
      targetCompany: updatedDoc.targetCompany ?? current.targetCompany,
      jobDescription: options?.jobDescription,
    });

    const updated: Resume = {
      ...current,
      targetRole: updatedDoc.targetRole || current.targetRole,
      targetCompany: updatedDoc.targetCompany,
      templateId: updatedDoc.templateId,
      skillsExtracted: Array.from(new Set(updatedDoc.technicalSkills.map((s) => s.skillName).filter(Boolean))),
      contentSummary: updatedDoc.summary || current.contentSummary,
      document: updatedDoc,
      analysisReport: mergeRecommendationStatuses(current.analysisReport, freshReport),
      updatedAt: now,
    };

    list[index] = updated;
    storage.set(key, list);
    return updated;
  },

  updateRecommendationStatus(
    id: string,
    recId: string,
    status: "pending" | "accepted" | "rejected",
    applyToDoc = false
  ): Resume | null {
    const user = authService.getCurrentUser();
    const key = getResumesKey(user?.id);
    const list = this.getResumes();
    const index = list.findIndex((r) => r.id === id);
    if (index === -1) return null;

    const current = list[index];
    if (!current.analysisReport) return current;

    const targetRec = current.analysisReport.recommendations.find((r) => r.id === recId);
    let nextDoc = current.document;
    if (status === "accepted" && applyToDoc && targetRec && nextDoc) {
      nextDoc = applyRecommendationToDocument(nextDoc, { ...targetRec, status: "accepted" });
    }

    const nextReport = {
      ...current.analysisReport,
      recommendations: current.analysisReport.recommendations.map((r) =>
        r.id === recId ? { ...r, status } : r
      ),
    };

    const updated: Resume = {
      ...current,
      document: nextDoc,
      analysisReport: nextReport,
      updatedAt: new Date().toISOString(),
    };

    list[index] = updated;
    storage.set(key, list);
    return updated;
  },

  appendExternalRecommendations(id: string, extraRecs: NonNullable<Resume["analysisReport"]>["recommendations"]): Resume | null {
    const user = authService.getCurrentUser();
    const key = getResumesKey(user?.id);
    const list = this.getResumes();
    const index = list.findIndex((r) => r.id === id);
    if (index === -1) return null;

    const current = list[index];
    if (!current.analysisReport) return current;

    const existingIds = new Set(current.analysisReport.recommendations.map((r) => r.id));
    const filteredNew = extraRecs.filter((r) => !existingIds.has(r.id));
    const updated: Resume = {
      ...current,
      analysisReport: {
        ...current.analysisReport,
        recommendations: [...filteredNew, ...current.analysisReport.recommendations],
      },
      updatedAt: new Date().toISOString(),
    };
    list[index] = updated;
    storage.set(key, list);
    return updated;
  },

  syncDiffWithProfile(id: string): ProfileResumeDiffReport | null {
    const resume = this.getResumeById(id);
    if (!resume) return null;
    const profile = profileService.getProfile();
    const extracted =
      resume.extractedData || (resume.document ? docToExtractedShape(resume.document) : null);
    if (!extracted) return null;
    return compareProfileAndExtraction(profile, extracted);
  },

  exportResumeFile(
    doc: ResumeDocument,
    format: "pdf" | "docx"
  ): { blob: Blob; url: string; filename: string; bytes: Uint8Array } {
    const baseName = `${sanitizeFilenamePart(doc.header.fullName || "Candidate")}_${sanitizeFilenamePart(
      doc.targetRole || "Resume"
    )}`;
    if (format === "pdf") {
      const bytes = exportResumeToPdfBytes(doc);
      const copy = new Uint8Array(bytes);
      const blob = new Blob([copy], { type: "application/pdf" });
      return {
        blob,
        url: URL.createObjectURL(blob),
        filename: `${baseName}.pdf`,
        bytes: copy,
      };
    }

    const bytes = exportResumeToDocxBytes(doc);
    const copy = new Uint8Array(bytes);
    const blob = new Blob([copy], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    return {
      blob,
      url: URL.createObjectURL(blob),
      filename: `${baseName}.docx`,
      bytes: copy,
    };
  },

  deleteResume(id: string): Resume[] {
    const user = authService.getCurrentUser();
    const key = getResumesKey(user?.id);
    const list = this.getResumes().filter((r) => r.id !== id);
    if (list.length > 0 && !list.some((r) => r.isPrimary)) {
      list[0].isPrimary = true;
    }
    storage.set(key, list);
    fileStorage.deleteResumeFile(id).catch(() => {});
    return list;
  },

  setPrimaryResume(id: string): Resume[] {
    const user = authService.getCurrentUser();
    const key = getResumesKey(user?.id);
    const list = this.getResumes().map((r) => ({
      ...r,
      isPrimary: r.id === id,
    }));
    storage.set(key, list);
    return list;
  },

  setPrimary(id: string): Resume[] {
    return this.setPrimaryResume(id);
  },

  async downloadResume(id: string): Promise<{ url: string; filename: string }> {
    const fileData = await fileStorage.getResumeFile(id);
    if (fileData && fileData.blob) {
      return {
        url: URL.createObjectURL(fileData.blob),
        filename: fileData.filename || "Resume.pdf",
      };
    }
    const resume = this.getResumes().find((r) => r.id === id);
    if (resume) {
      const doc = this.getOrBuildPreviewDocument(resume);
      const exported = this.exportResumeFile(doc, resume.fileType === "docx" ? "docx" : "pdf");
      return { url: exported.url, filename: exported.filename };
    }
    const blob = new Blob(["Resume unavailable"], { type: "text/plain" });
    return { url: URL.createObjectURL(blob), filename: "Candidate_Resume.txt" };
  },

  renameResume(id: string, newTitle: string): Resume[] {
    const user = authService.getCurrentUser();
    const key = getResumesKey(user?.id);
    const list = this.getResumes().map((r) =>
      r.id === id ? { ...r, title: newTitle.trim(), updatedAt: new Date().toISOString() } : r
    );
    storage.set(key, list);
    return list;
  },
};
