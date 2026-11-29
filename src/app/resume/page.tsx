"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  Trash2,
  Edit2,
  Star,
  Download,
  Eye,
  AlertCircle,
  Loader2,
  Sparkles,
  Wand2,
  GitCompare,
  FileCheck,
  Printer,
  FileSpreadsheet,
  ArrowRight,
  SlidersHorizontal,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ResumeDocumentPreview } from "@/components/resume/ResumeDocumentPreview";
import { ResumeEditorPanel } from "@/components/resume/ResumeEditorPanel";
import { ResumeAnalysisPanel } from "@/components/resume/ResumeAnalysisPanel";
import { resumeService } from "@/lib/services/resumeService";
import { profileService } from "@/lib/services/profileService";
import { notificationService } from "@/lib/services/notificationService";
import { ProfileResumeSelection, RESUME_TEMPLATES } from "@/lib/resume/generator";
import { fetchGroundedGeminiResumeSuggestions } from "@/lib/resume/analyzer";
import {
  ProfileCompletenessReport,
  ProfileResumeDiffReport,
  ProfileValidationReport,
  Resume,
  ResumeDocument,
  ResumeExtractedData,
  ResumeTemplateId,
  UserProfile,
} from "@/types";

type ActiveTab = "vault" | "generate" | "analyze" | "editor";

export default function ResumePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("vault");
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [validation, setValidation] = useState<ProfileValidationReport | null>(null);
  const [completeness, setCompleteness] = useState<ProfileCompletenessReport | null>(null);

  const [selectedResumeId, setSelectedResumeId] = useState<string | null>(null);
  const [editorDoc, setEditorDoc] = useState<ResumeDocument | null>(null);

  // Vault upload & management state
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadTargetRole, setUploadTargetRole] = useState("");
  const [uploadTargetCompany, setUploadTargetCompany] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Workflow A: Generate from Profile state
  const [genTargetRole, setGenTargetRole] = useState("Software Development Engineer (SDE-1)");
  const [genTargetCompany, setGenTargetCompany] = useState("");
  const [genJobDescription, setGenJobDescription] = useState("");
  const [genTemplateId, setGenTemplateId] = useState<ResumeTemplateId>("ats-professional");
  const [genTitle, setGenTitle] = useState("");
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [selectedProjectTitles, setSelectedProjectTitles] = useState<string[]>([]);
  const [selectedExpKeys, setSelectedExpKeys] = useState<string[]>([]);
  const [selectedEduIndices, setSelectedEduIndices] = useState<number[]>([]);
  const [selectedCertNames, setSelectedCertNames] = useState<string[]>([]);
  const [selectedAchTitles, setSelectedAchTitles] = useState<string[]>([]);
  const [includeSoftSkills, setIncludeSoftSkills] = useState(true);
  const [includeOptional, setIncludeOptional] = useState(true);

  // Workflow B: Extraction review, Diff/Sync & AI suggestions state
  const [editExtractedSkills, setEditExtractedSkills] = useState("");
  const [editExtractedName, setEditExtractedName] = useState("");
  const [editExtractedEmail, setEditExtractedEmail] = useState("");
  const [editExtractedSummary, setEditExtractedSummary] = useState("");
  const [diffReport, setDiffReport] = useState<ProfileResumeDiffReport | null>(null);
  const [syncSkillSelection, setSyncSkillSelection] = useState<string[]>([]);
  const [isFetchingAi, setIsFetchingAi] = useState(false);
  const [aiStatusMessage, setAiStatusMessage] = useState<string | null>(null);

  const loadWorkspaceData = (preferredId?: string) => {
    const list = resumeService.getResumes();
    const prof = profileService.getProfile();
    setResumes(list);
    setProfile(prof);
    setValidation(profileService.validateProfileData(prof));
    setCompleteness(profileService.getCompletenessReport(prof));

    const targetId = preferredId || selectedResumeId || list.find((r) => r.isPrimary)?.id || list[0]?.id || null;
    setSelectedResumeId(targetId);

    const active = list.find((r) => r.id === targetId);
    if (active) {
      setEditorDoc(resumeService.getOrBuildPreviewDocument(active));
    } else {
      setEditorDoc(null);
    }

    // Initialize Workflow A defaults from Profile
    if (prof.careerGoals?.targetJobRole) {
      setGenTargetRole((prev) => (prev === "Software Development Engineer (SDE-1)" ? prof.careerGoals.targetJobRole! : prev));
    }
    setSelectedSkills(prof.technicalSkills.map((s) => s.skillName));
    setSelectedProjectTitles(prof.projects.map((p) => p.projectTitle));
    setSelectedExpKeys(prof.experience.map((e) => `${e.organization}::${e.jobTitle}`));
    setSelectedEduIndices(prof.education.map((_, idx) => idx));
    setSelectedCertNames(prof.certifications.map((c) => c.certificationName));
    setSelectedAchTitles((prof.achievements || []).map((a) => a.title));
  };

  useEffect(() => {
    loadWorkspaceData();
    if (typeof window !== "undefined") {
      const tabParam = new URLSearchParams(window.location.search).get("tab");
      if (tabParam === "vault" || tabParam === "generate" || tabParam === "analyze" || tabParam === "editor") {
        setActiveTab(tabParam);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeResume = resumes.find((r) => r.id === selectedResumeId) || null;

  useEffect(() => {
    if (!activeResume) {
      setDiffReport(null);
      return;
    }
    const ext = activeResume.extractedData;
    setEditExtractedName(ext?.personal.fullName || "");
    setEditExtractedEmail(ext?.personal.email || "");
    setEditExtractedSkills((ext?.skills || activeResume.skillsExtracted || []).join(", "));
    setEditExtractedSummary(ext?.summary || "");

    const diff = resumeService.syncDiffWithProfile(activeResume.id);
    setDiffReport(diff);
    setSyncSkillSelection(diff?.missingInProfile.skills || []);
  }, [activeResume?.id, activeResume?.updatedAt, resumes]);

  const showToast = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner((prev) => (prev === msg ? null : prev)), 4500);
  };

  const triggerDownload = (url: string, filename: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setUploadError(null);

    const extIdx = file.name.lastIndexOf(".");
    const extension = extIdx >= 0 ? file.name.substring(extIdx).toLowerCase() : "";
    if (![".pdf", ".docx"].includes(extension)) {
      setUploadError(`Invalid file format "${extension || "unknown"}". Only PDF (.pdf) and Word (.docx) files are supported.`);
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError(`File exceeds 10MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`);
      return;
    }

    setIsUploading(true);
    try {
      const uploaded = await resumeService.uploadResume({
        title: file.name,
        originalFilename: file.name,
        fileType: extension === ".pdf" ? "pdf" : "docx",
        fileSize: file.size,
        targetRole: uploadTargetRole || profile?.careerGoals?.targetJobRole || "Software Development Engineer (SDE-1)",
        targetCompany: uploadTargetCompany || undefined,
        fileBlob: file,
      });

      notificationService.addNotification({
        userId: uploaded.userId,
        title: `Resume Uploaded: ${uploaded.originalFilename}`,
        message:
          uploaded.extractedData?.extractionStatus === "failed"
            ? "Stored original file; text extraction could not read readable text (review manually in Analyze)."
            : `Extracted ${uploaded.skillsExtracted.length} skills (${uploaded.extractedData?.extractionConfidence || 0}% confidence).`,
        type: uploaded.extractedData?.extractionStatus === "failed" ? "warning" : "info",
        read: false,
        actionUrl: "/resume",
      });

      loadWorkspaceData(uploaded.id);
      setActiveTab("analyze");
      showToast(
        uploaded.extractedData?.extractionStatus === "failed"
          ? `Uploaded "${file.name}" to IndexedDB, but extraction detected little or no selectable text. Please review fields below.`
          : `Uploaded & parsed "${file.name}" (${uploaded.extractedData?.extractionConfidence}% confidence, ${uploaded.skillsExtracted.length} skills found).`
      );
    } catch (err: unknown) {
      setUploadError(`Upload failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleGenerateFromProfile = () => {
    if (!profile) return;
    const latestValidation = profileService.validateProfileData(profile, genTemplateId);
    setValidation(latestValidation);
    if (!latestValidation.isValid) {
      setUploadError("Fix blocking Profile errors before generating your resume (go to Profile page).");
      return;
    }

    const selection: ProfileResumeSelection = {
      includedSkills: selectedSkills,
      includedProjectTitles: selectedProjectTitles,
      includedExperienceKeys: selectedExpKeys,
      includedEducationIndices: selectedEduIndices,
      includedCertNames: selectedCertNames,
      includedAchievementTitles: selectedAchTitles,
      includeSoftSkills,
      includeOptionalSections: includeOptional,
    };

    const { resume, advisories } = resumeService.createResumeFromProfile({
      profile,
      templateId: genTemplateId,
      targetRole: genTargetRole.trim() || "Software Development Engineer",
      targetCompany: genTargetCompany.trim() || undefined,
      jobDescription: genJobDescription.trim() || undefined,
      selection,
      title: genTitle.trim() || undefined,
    });

    loadWorkspaceData(resume.id);
    setEditorDoc(resume.document || resumeService.getOrBuildPreviewDocument(resume));
    setActiveTab("editor");
    showToast(
      advisories.length > 0
        ? `Generated "${resume.title}". Tip: ${advisories[0]}`
        : `Generated tailored resume "${resume.title}" from your Profile!`
    );
  };

  const handleSaveReviewedExtraction = () => {
    if (!activeResume) return;
    const currentExt: ResumeExtractedData = activeResume.extractedData || {
      rawText: "",
      fileFormat: activeResume.fileType,
      extractionStatus: "partial",
      extractionConfidence: 50,
      warnings: [],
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

    const parsedSkills = editExtractedSkills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const updatedExt: ResumeExtractedData = {
      ...currentExt,
      extractionStatus: parsedSkills.length > 0 || editExtractedSummary.trim() ? "success" : currentExt.extractionStatus,
      personal: {
        ...currentExt.personal,
        fullName: editExtractedName.trim() || undefined,
        email: editExtractedEmail.trim() || undefined,
      },
      skills: Array.from(new Set(parsedSkills)),
      summary: editExtractedSummary.trim() || undefined,
    };

    const updated = resumeService.updateExtractedData(activeResume.id, updatedExt);
    if (updated) {
      loadWorkspaceData(updated.id);
      showToast("Saved reviewed extraction and refreshed analysis scores.");
    }
  };

  const handleImportMissingToProfile = () => {
    if (!activeResume || !diffReport) return;
    const { addedCount } = profileService.syncMissingFromResumeExtraction({
      skills: syncSkillSelection,
      certifications: diffReport.missingInProfile.certifications,
      contact: {
        phoneNumber: activeResume.extractedData?.personal.phoneNumber,
        location: activeResume.extractedData?.personal.location,
        linkedinUrl: activeResume.extractedData?.personal.linkedinUrl,
        githubUrl: activeResume.extractedData?.personal.githubUrl,
        portfolioUrl: activeResume.extractedData?.personal.portfolioUrl,
      },
    });

    loadWorkspaceData(activeResume.id);
    showToast(
      addedCount > 0
        ? `Safely imported ${addedCount} missing item(s) into your master Profile without overwriting existing fields.`
        : "Your Profile already contains all selected items."
    );
  };

  const handleGenerateImprovedVersion = () => {
    if (!activeResume) return;
    const baseDoc = editorDoc || resumeService.getOrBuildPreviewDocument(activeResume);
    const improved = resumeService.createImprovedVersion({
      sourceResumeId: activeResume.id,
      updatedDocument: baseDoc,
      targetRole: activeResume.targetRole,
      targetCompany: activeResume.targetCompany,
    });

    if (improved) {
      loadWorkspaceData(improved.id);
      setEditorDoc(improved.document || resumeService.getOrBuildPreviewDocument(improved));
      setActiveTab("editor");
      showToast(`Created "${improved.title}" while preserving your original "${activeResume.originalFilename}" untouched.`);
    }
  };

  const handleSaveEditorDoc = () => {
    if (!activeResume || !editorDoc) return;
    const updated = resumeService.updateResumeDocument(activeResume.id, editorDoc);
    if (updated) {
      loadWorkspaceData(updated.id);
      showToast(`Saved edits to "${updated.title}" and updated evaluation scores.`);
    }
  };

  const handleExport = (format: "pdf" | "docx", targetResume?: Resume) => {
    const docToExport = targetResume
      ? resumeService.getOrBuildPreviewDocument(targetResume)
      : editorDoc || (activeResume ? resumeService.getOrBuildPreviewDocument(activeResume) : null);
    if (!docToExport) return;
    const { url, filename } = resumeService.exportResumeFile(docToExport, format);
    triggerDownload(url, filename);
    showToast(`Exported real ${format.toUpperCase()} document: ${filename}`);
  };

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 overflow-x-hidden">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Resume Intelligence Center</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Build tailored resumes from your verified Profile or upload an existing resume for deep extraction, ATS scoring, and non-destructive improvement.
            </p>
          </div>
          {completeness && (
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white border border-slate-200 shadow-xs">
              <div>
                <div className="text-[11px] font-medium text-slate-500">Profile Readiness</div>
                <div className="text-sm font-bold text-emerald-700">{completeness.overallPercentage}% ({completeness.careerStage})</div>
              </div>
              <Link
                href="/profile"
                className="text-xs font-semibold text-slate-700 hover:text-emerald-700 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 transition-colors"
              >
                Edit Profile
              </Link>
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            data-testid="tab-vault"
            onClick={() => setActiveTab("vault")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "vault"
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <FileText className="w-4 h-4" />
            Vault & Upload ({resumes.length})
          </button>
          <button
            type="button"
            data-testid="tab-generate"
            onClick={() => setActiveTab("generate")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "generate"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50"
            }`}
          >
            <Wand2 className="w-4 h-4" />
            Workflow A: Build from Profile
          </button>
          <button
            type="button"
            data-testid="tab-analyze"
            onClick={() => setActiveTab("analyze")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "analyze"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Workflow B: Analyze & Improve
          </button>
          <button
            type="button"
            data-testid="tab-editor"
            onClick={() => setActiveTab("editor")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "editor"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Editor, Preview & Export
          </button>
        </div>

        {/* Status / Error Alerts */}
        {uploadError && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1">{uploadError}</div>
            <button type="button" onClick={() => setUploadError(null)} className="font-semibold hover:underline">
              Dismiss
            </button>
          </div>
        )}
        {statusBanner && (
          <div data-testid="resume-status-banner" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            <div className="flex-1">{statusBanner}</div>
          </div>
        )}

        {/* TAB 1: VAULT & UPLOAD */}
        {activeTab === "vault" && (
          <div className="space-y-6">
            {/* Upload Box */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <input
                  type="text"
                  value={uploadTargetRole}
                  onChange={(e) => setUploadTargetRole(e.target.value)}
                  placeholder="Target role for ATS analysis (e.g., Backend Engineer)"
                  className="px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <input
                  type="text"
                  value={uploadTargetCompany}
                  onChange={(e) => setUploadTargetCompany(e.target.value)}
                  placeholder="Target company (optional)"
                  className="px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFileUpload(e.dataTransfer.files);
                }}
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                  isDragging ? "border-emerald-500 bg-emerald-50" : "border-slate-300 bg-slate-50/60"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx"
                  data-testid="resume-file-input"
                  onChange={(e) => handleFileUpload(e.target.files)}
                  className="hidden"
                />
                <UploadCloud className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
                <h3 className="text-sm font-semibold text-slate-900">
                  {isUploading ? "Extracting text & analyzing binary document..." : "Upload Existing Resume (.pdf or .docx)"}
                </h3>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Original file is preserved untouched in IndexedDB. Binary text is extracted and scored across 8 ATS & quality dimensions.
                </p>
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
                >
                  {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                  Select PDF / DOCX File
                </button>
              </div>
            </div>

            {/* Saved Resumes List */}
            <div className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">Saved Resumes</h2>
              {resumes.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                  No resumes in your vault yet. Upload an existing resume above or switch to Workflow A to build one from your Profile.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {resumes.map((resume) => {
                    const isPrimary = resume.isPrimary;
                    const originLabel =
                      resume.origin === "generated-from-profile"
                        ? "Generated from Profile"
                        : resume.origin === "improved-version"
                        ? "Improved Version"
                        : "Uploaded Original";

                    return (
                      <div
                        key={resume.id}
                        data-testid={`resume-card-${resume.id}`}
                        className={`bg-white rounded-xl border p-5 transition-all ${
                          isPrimary ? "border-emerald-500 shadow-sm" : "border-slate-200"
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                              {renamingId === resume.id ? (
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={newTitle}
                                    onChange={(e) => setNewTitle(e.target.value)}
                                    className="px-2 py-1 text-sm border border-slate-300 rounded"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (newTitle.trim()) {
                                        resumeService.renameResume(resume.id, newTitle);
                                        loadWorkspaceData(resume.id);
                                      }
                                      setRenamingId(null);
                                    }}
                                    className="text-xs px-2 py-1 bg-emerald-600 text-white rounded"
                                  >
                                    Save
                                  </button>
                                </div>
                              ) : (
                                <h3 className="text-base font-bold text-slate-900 break-words">{resume.title}</h3>
                              )}

                              {isPrimary && (
                                <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-100 text-emerald-800">
                                  Primary
                                </span>
                              )}
                              <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-slate-100 text-slate-700">
                                {originLabel}
                              </span>
                              {resume.analysisReport && (
                                <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                                  Quality {resume.analysisReport.resumeQualityScore} · ATS {resume.analysisReport.atsCompatibilityScore}
                                </span>
                              )}
                            </div>

                            <div className="text-xs text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
                              <span>Target: {resume.targetRole || "General Engineering"}</span>
                              <span>File: {resume.originalFilename} ({resume.fileSizeFormatted})</span>
                              {resume.extractedData && (
                                <span>Extraction: {resume.extractedData.extractionStatus} ({resume.extractedData.extractionConfidence}%)</span>
                              )}
                            </div>

                            {resume.contentSummary && (
                              <p className="text-xs text-slate-600 line-clamp-2">{resume.contentSummary}</p>
                            )}

                            {resume.skillsExtracted.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {resume.skillsExtracted.slice(0, 10).map((skill) => (
                                  <span
                                    key={skill}
                                    className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]"
                                  >
                                    {skill}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedResumeId(resume.id);
                                setActiveTab("analyze");
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                            >
                              <Sparkles className="w-3.5 h-3.5" /> Analyze
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedResumeId(resume.id);
                                setEditorDoc(resumeService.getOrBuildPreviewDocument(resume));
                                setActiveTab("editor");
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium"
                            >
                              <Eye className="w-3.5 h-3.5" /> Edit & Export
                            </button>
                            {!isPrimary && (
                              <button
                                type="button"
                                onClick={() => {
                                  resumeService.setPrimary(resume.id);
                                  loadWorkspaceData(resume.id);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs"
                              >
                                <Star className="w-3.5 h-3.5" /> Primary
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(resume.id);
                                setNewTitle(resume.title);
                              }}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                              title="Rename"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const { url, filename } = await resumeService.downloadResume(resume.id);
                                triggerDownload(url, filename);
                              }}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                              title="Download Original"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                resumeService.deleteResume(resume.id);
                                loadWorkspaceData();
                              }}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-500 hover:text-rose-600"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: WORKFLOW A — BUILD FROM PROFILE */}
        {activeTab === "generate" && profile && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-5">
              {/* Validation & Readiness Check */}
              {validation && (
                <div
                  className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                    validation.isValid
                      ? validation.warnings.length > 0
                        ? "bg-amber-50 border-amber-200 text-amber-900"
                        : "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-rose-50 border-rose-200 text-rose-900"
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>
                      {validation.isValid
                        ? `Profile Validated (${completeness?.overallPercentage || 0}% Ready)`
                        : "Blocking Profile Errors Found"}
                    </span>
                    <Link href="/profile" className="underline inline-flex items-center gap-1">
                      Open Profile <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                  {validation.errors.map((err, i) => (
                    <div key={i}>• Error ({err.field}): {err.message}</div>
                  ))}
                  {validation.warnings.slice(0, 3).map((warn, i) => (
                    <div key={i}>• Advisory ({warn.field}): {warn.message}</div>
                  ))}
                </div>
              )}

              {/* Target & Template Config */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <h2 className="text-base font-bold text-slate-900">1. Target Role & Job Context</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Resume Title (optional)</label>
                    <input
                      type="text"
                      value={genTitle}
                      onChange={(e) => setGenTitle(e.target.value)}
                      placeholder="e.g., Stripe Backend SDE Resume"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Target Role *</label>
                    <input
                      type="text"
                      value={genTargetRole}
                      data-testid="gen-target-role-input"
                      onChange={(e) => setGenTargetRole(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-slate-700 mb-1">Target Company (optional)</label>
                    <input
                      type="text"
                      value={genTargetCompany}
                      data-testid="gen-target-company-input"
                      onChange={(e) => setGenTargetCompany(e.target.value)}
                      placeholder="e.g., Razorpay, Amazon, Google"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-slate-700 mb-1">Job Description (optional — aligns skill prioritization)</label>
                    <textarea
                      rows={3}
                      value={genJobDescription}
                      onChange={(e) => setGenJobDescription(e.target.value)}
                      placeholder="Paste JD text to prioritize relevant skills, projects, and highlight gaps without inventing facts..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    />
                  </div>
                </div>
              </div>

              {/* Template Selection */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h2 className="text-base font-bold text-slate-900">2. Choose Resume Template</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {RESUME_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      data-testid={`template-option-${tpl.id}`}
                      onClick={() => setGenTemplateId(tpl.id)}
                      className={`text-left p-3.5 rounded-xl border transition-all ${
                        genTemplateId === tpl.id
                          ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-500"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">{tpl.name}</div>
                      <div className="text-[11px] text-slate-600 mt-1">{tpl.tagline}</div>
                      <div className="text-[10.5px] text-emerald-700 mt-1 font-medium">{tpl.intendedUse}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Selective Inclusion Checkboxes */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <h2 className="text-base font-bold text-slate-900">3. Select Verified Profile Items</h2>
                <p className="text-xs text-slate-500">Only checked items are included. No skills or metrics will ever be fabricated.</p>

                {/* Skills */}
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-800">Technical Skills ({selectedSkills.length}/{profile.technicalSkills.length})</div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.technicalSkills.map((sk) => {
                      const checked = selectedSkills.includes(sk.skillName);
                      return (
                        <button
                          key={sk.skillName}
                          type="button"
                          onClick={() =>
                            setSelectedSkills((prev) =>
                              checked ? prev.filter((s) => s !== sk.skillName) : [...prev, sk.skillName]
                            )
                          }
                          className={`px-2.5 py-1 rounded-full text-[11px] border transition-colors ${
                            checked
                              ? "bg-emerald-600 text-white border-emerald-600"
                              : "bg-slate-50 text-slate-600 border-slate-200"
                          }`}
                        >
                          {sk.skillName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Experience */}
                {profile.experience.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-800">Experience</div>
                    {profile.experience.map((exp) => {
                      const expKey = `${exp.organization}::${exp.jobTitle}`;
                      const checked = selectedExpKeys.includes(expKey);
                      return (
                        <label key={expKey} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedExpKeys((prev) =>
                                checked ? prev.filter((k) => k !== expKey) : [...prev, expKey]
                              )
                            }
                          />
                          <span>{exp.jobTitle} — {exp.organization}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* Projects */}
                {profile.projects.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-800">Projects</div>
                    {profile.projects.map((proj) => {
                      const checked = selectedProjectTitles.includes(proj.projectTitle);
                      return (
                        <label key={proj.projectTitle} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedProjectTitles((prev) =>
                                checked ? prev.filter((t) => t !== proj.projectTitle) : [...prev, proj.projectTitle]
                              )
                            }
                          />
                          <span>{proj.projectTitle}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* Education */}
                {profile.education.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-800">Education</div>
                    {profile.education.map((edu, idx) => {
                      const checked = selectedEduIndices.includes(idx);
                      return (
                        <label key={idx} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedEduIndices((prev) =>
                                checked ? prev.filter((i) => i !== idx) : [...prev, idx]
                              )
                            }
                          />
                          <span>{edu.degreeOrQualification} — {edu.institutionName}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* Certifications & Achievements */}
                {(profile.certifications.length > 0 || (profile.achievements || []).length > 0) && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-800">Certifications & Achievements</div>
                    {profile.certifications.map((cert) => {
                      const checked = selectedCertNames.includes(cert.certificationName);
                      return (
                        <label key={cert.certificationName} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedCertNames((prev) =>
                                checked ? prev.filter((n) => n !== cert.certificationName) : [...prev, cert.certificationName]
                              )
                            }
                          />
                          <span>Cert: {cert.certificationName}</span>
                        </label>
                      );
                    })}
                    {(profile.achievements || []).map((ach) => {
                      const checked = selectedAchTitles.includes(ach.title);
                      return (
                        <label key={ach.title} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedAchTitles((prev) =>
                                checked ? prev.filter((t) => t !== ach.title) : [...prev, ach.title]
                              )
                            }
                          />
                          <span>Award: {ach.title}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* Optional toggles */}
                <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100 text-xs text-slate-700">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={includeSoftSkills} onChange={(e) => setIncludeSoftSkills(e.target.checked)} />
                    Soft Skills
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={includeOptional} onChange={(e) => setIncludeOptional(e.target.checked)} />
                    Leadership / Optional
                  </label>
                </div>

                <button
                  type="button"
                  data-testid="generate-resume-btn"
                  disabled={!validation?.isValid}
                  onClick={handleGenerateFromProfile}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-50"
                >
                  Generate Tailored Resume
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: WORKFLOW B — ANALYZE & IMPROVE */}
        {activeTab === "analyze" && (
          <div className="space-y-6">
            {resumes.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                Upload or generate a resume first to inspect extraction, profile diff, and ATS analysis.
              </div>
            ) : (
              <>
                {/* Resume Switcher & Actions Bar */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1">
                    <label className="text-xs font-semibold text-slate-700 shrink-0">Active Resume:</label>
                    <select
                      value={selectedResumeId || ""}
                      onChange={(e) => loadWorkspaceData(e.target.value)}
                      className="flex-1 max-w-md px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                    >
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title} ({r.origin || "uploaded"})
                        </option>
                      ))}
                    </select>
                  </div>
                  {activeResume && (
                    <button
                      type="button"
                      data-testid="generate-improved-version-btn"
                      onClick={handleGenerateImprovedVersion}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      Generate Improved Version (Keep Original)
                    </button>
                  )}
                </div>

                {/* Extraction Review Panel (when uploaded / extractedData present) */}
                {activeResume?.extractedData && (
                  <div data-testid="extraction-review-panel" className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">Document Extraction Review</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            activeResume.extractedData.extractionStatus === "success"
                              ? "bg-emerald-100 text-emerald-800"
                              : activeResume.extractedData.extractionStatus === "partial"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {activeResume.extractedData.extractionStatus.toUpperCase()} · {activeResume.extractedData.extractionConfidence}% Confidence
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleSaveReviewedExtraction}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        Save Reviewed Fields
                      </button>
                    </div>

                    {activeResume.extractedData.warnings.length > 0 && (
                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                        {activeResume.extractedData.warnings.map((w, i) => (
                          <div key={i}>• {w}</div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <input
                        type="text"
                        value={editExtractedName}
                        onChange={(e) => setEditExtractedName(e.target.value)}
                        placeholder="Extracted Candidate Name"
                        className="px-3 py-2 rounded-lg border border-slate-200"
                      />
                      <input
                        type="text"
                        value={editExtractedEmail}
                        onChange={(e) => setEditExtractedEmail(e.target.value)}
                        placeholder="Extracted Email"
                        className="px-3 py-2 rounded-lg border border-slate-200"
                      />
                      <input
                        type="text"
                        value={editExtractedSkills}
                        onChange={(e) => setEditExtractedSkills(e.target.value)}
                        placeholder="Comma-separated extracted skills"
                        className="px-3 py-2 rounded-lg border border-slate-200"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={editExtractedSummary}
                      onChange={(e) => setEditExtractedSummary(e.target.value)}
                      placeholder="Extracted summary / objective"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
                    />
                  </div>
                )}

                {/* Profile <-> Resume Diff & Selective Sync */}
                {activeResume && diffReport && (
                  <div data-testid="profile-diff-panel" className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <GitCompare className="w-4 h-4 text-emerald-600" />
                        <h3 className="text-sm font-bold text-slate-900">Profile vs Resume Comparison</h3>
                      </div>
                      {(diffReport.missingInProfile.skills.length > 0 || diffReport.missingInProfile.certifications.length > 0) && (
                        <button
                          type="button"
                          data-testid="sync-to-profile-btn"
                          onClick={handleImportMissingToProfile}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                        >
                          Import Selected Missing Items to Profile
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                        <div className="font-semibold text-slate-800">
                          Found in Resume, Missing in Profile ({diffReport.missingInProfile.skills.length})
                        </div>
                        {diffReport.missingInProfile.skills.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {diffReport.missingInProfile.skills.map((skill) => {
                              const checked = syncSkillSelection.includes(skill);
                              return (
                                <label key={skill} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      setSyncSkillSelection((prev) =>
                                        checked ? prev.filter((s) => s !== skill) : [...prev, skill]
                                      )
                                    }
                                  />
                                  <span>{skill}</span>
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-slate-500">All detected resume skills are already in your Profile.</span>
                        )}
                      </div>

                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                        <div className="font-semibold text-slate-800">
                          In Profile, Omitted from Resume ({diffReport.missingInResume.skills.length})
                        </div>
                        <p className="text-slate-600">
                          {diffReport.missingInResume.skills.slice(0, 8).join(", ") || "None"}
                        </p>
                      </div>

                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                        <div className="font-semibold text-slate-800">
                          Discrepancies ({diffReport.discrepancies.length})
                        </div>
                        {diffReport.discrepancies.length > 0 ? (
                          diffReport.discrepancies.map((d) => (
                            <div key={d.field} className="text-amber-800">
                              {d.field}: Profile &ldquo;{d.profileValue}&rdquo; vs Resume &ldquo;{d.resumeValue}&rdquo;
                            </div>
                          ))
                        ) : (
                          <span className="text-slate-500">Contact fields match your Profile cleanly.</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Deep 8-Category Analysis + Recommendations + AI */}
                {activeResume && (
                  <ResumeAnalysisPanel
                    resume={activeResume}
                    onReanalyze={async ({ targetRole, targetCompany, jobDescription }) => {
                      await resumeService.reanalyzeResume(activeResume.id, {
                        targetRole,
                        targetCompany,
                        jobDescription,
                      });
                      loadWorkspaceData(activeResume.id);
                      showToast("Re-evaluated Resume Quality, ATS Compatibility, and Job Relevance scores.");
                    }}
                    onAcceptRec={(recId, applyToDoc) => {
                      const updated = resumeService.updateRecommendationStatus(activeResume.id, recId, "accepted", applyToDoc);
                      if (updated) {
                        loadWorkspaceData(updated.id);
                        showToast("Accepted & applied recommendation cleanly.");
                      }
                    }}
                    onRejectRec={(recId) => {
                      const updated = resumeService.updateRecommendationStatus(activeResume.id, recId, "rejected", false);
                      if (updated) {
                        loadWorkspaceData(updated.id);
                        showToast("Rejected recommendation.");
                      }
                    }}
                    onManualEditRec={(recId, customText) => {
                      if (!activeResume.document) return;
                      const currentRec = activeResume.analysisReport?.recommendations.find((r) => r.id === recId);
                      if (!currentRec) return;
                      resumeService.updateResumeDocument(activeResume.id, {
                        ...activeResume.document,
                        summary:
                          currentRec.targetSection === "summary"
                            ? customText
                            : activeResume.document.summary,
                      });
                      resumeService.updateRecommendationStatus(activeResume.id, recId, "accepted", false);
                      loadWorkspaceData(activeResume.id);
                      showToast("Saved custom manual edit.");
                    }}
                    onFetchAiSuggestions={async () => {
                      setIsFetchingAi(true);
                      setAiStatusMessage(null);
                      const result = await fetchGroundedGeminiResumeSuggestions({
                        document: activeResume.document,
                        extracted: activeResume.extractedData,
                        targetRole: activeResume.targetRole || "Software Development Engineer",
                        targetCompany: activeResume.targetCompany,
                      });
                      if (result.suggestions.length > 0) {
                        resumeService.appendExternalRecommendations(activeResume.id, result.suggestions);
                        loadWorkspaceData(activeResume.id);
                      }
                      setAiStatusMessage(
                        result.source === "gemini"
                          ? `Added ${result.suggestions.length} grounded Gemini suggestion(s).`
                          : result.error || "Using deterministic recommendations (Gemini unavailable)."
                      );
                      setIsFetchingAi(false);
                    }}
                    isFetchingAi={isFetchingAi}
                    aiStatusMessage={aiStatusMessage}
                  />
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 4: EDITOR, PREVIEW & EXPORT */}
        {activeTab === "editor" && (
          <div className="space-y-4">
            {!editorDoc ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                Select or generate a resume first to open the interactive Editor and Live Preview.
              </div>
            ) : (
              <>
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
                  <div className="text-xs font-semibold text-slate-700">
                    Editing: <span className="text-slate-900">{activeResume?.title || editorDoc.targetRole}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="export-pdf-btn"
                      onClick={() => handleExport("pdf")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" /> Export PDF
                    </button>
                    <button
                      type="button"
                      data-testid="export-docx-btn"
                      onClick={() => handleExport("docx")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" /> Export DOCX
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium"
                    >
                      <Printer className="w-3.5 h-3.5" /> Print
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  <div className="xl:col-span-5 print:hidden">
                    <ResumeEditorPanel
                      doc={editorDoc}
                      onChange={setEditorDoc}
                      onSave={handleSaveEditorDoc}
                    />
                  </div>
                  <div className="xl:col-span-7">
                    <ResumeDocumentPreview doc={editorDoc} />
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
