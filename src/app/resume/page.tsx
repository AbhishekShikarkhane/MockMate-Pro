"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  Trash2,
  Edit2,
  Star,
  Download,
  Eye,
  FileCheck,
  AlertCircle,
  Plus,
  Loader2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { resumeService } from "@/lib/services/resumeService";
import { notificationService } from "@/lib/services/notificationService";
import { Resume } from "@/types";

export default function ResumePage() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedResumeForPreview, setSelectedResumeForPreview] = useState<Resume | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setResumes(resumeService.getResumes());
  }, []);

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setUploadError(null);
    setUploadSuccess(null);

    // Validation: File type
    const validExtensions = [".pdf", ".docx"];
    const extension = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
    if (!validExtensions.includes(extension)) {
      setUploadError(`Invalid file format "${extension}". Only PDF (.pdf) and Word (.docx) documents are supported.`);
      return;
    }

    // Validation: File size <= 10MB
    const MAX_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setUploadError(`File size exceeds 10MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB). Please upload a smaller document.`);
      return;
    }

    setIsUploading(true);

    try {
      const isPdf = extension === ".pdf";
      const uploaded = await resumeService.uploadResume({
        title: file.name,
        originalFilename: file.name,
        fileType: isPdf ? "pdf" : "docx",
        fileSize: file.size,
        targetRole: "Software Development Engineer (SDE-1)",
        description: `Candidate document uploaded on ${new Date().toLocaleDateString()}`,
        fileBlob: file,
      });

      notificationService.addNotification({
        userId: uploaded.userId,
        title: `Resume Uploaded: ${uploaded.originalFilename}`,
        message: `Your resume was stored in client-side IndexedDB and parsed for interview skill targeting (${uploaded.skillsExtracted.slice(0, 3).join(", ")}).`,
        type: "info",
        read: false,
        actionUrl: "/resume",
      });

      setResumes(resumeService.getResumes());
      setUploadSuccess(`"${file.name}" uploaded, parsed, and stored in IndexedDB successfully!`);
      setTimeout(() => setUploadSuccess(null), 3500);
    } catch (err: any) {
      setUploadError(`Failed to store resume: ${err.message || "Unknown error"}`);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSetPrimary = (id: string) => {
    const updated = resumeService.setPrimary(id);
    setResumes(updated);
  };

  const handleDelete = async (id: string) => {
    const updated = await resumeService.deleteResume(id);
    setResumes(updated);
  };

  const startRename = (r: Resume) => {
    setRenamingId(r.id);
    setNewTitle(r.title);
  };

  const saveRename = (id: string) => {
    if (newTitle.trim()) {
      const updated = resumeService.renameResume(id, newTitle.trim());
      setResumes(updated);
    }
    setRenamingId(null);
  };

  const handleDownload = async (r: Resume) => {
    const { url, filename } = await resumeService.downloadResume(r.id);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
                <FileText className="w-3.5 h-3.5 text-emerald-600" />
                Resume Vault
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
                Candidate Resume Management
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload real resumes to IndexedDB to tailor AI interview questions to your actual project stack, internships, and algorithmic background.
              </p>
            </div>
          </div>
        </div>

        {/* Upload Feedback Alerts */}
        {uploadError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-800 flex items-center gap-2 animate-fade-in">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs text-emerald-800 flex items-center gap-2 animate-fade-in font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{uploadSuccess}</span>
          </div>
        )}

        {/* Drag & Drop Upload Zone */}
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
          onClick={() => fileInputRef.current?.click()}
          className={`flex flex-col items-center justify-center p-8 md:p-12 border-2 border-dashed rounded-3xl bg-white text-center cursor-pointer transition-all ${
            isDragging
              ? "border-emerald-500 bg-emerald-50/40 scale-[1.01]"
              : "border-slate-300 hover:border-emerald-400 hover:bg-slate-50/50"
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => handleFileUpload(e.target.files)}
            accept=".pdf,.docx"
            className="hidden"
          />

          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 shadow-xs">
            {isUploading ? <Loader2 className="w-7 h-7 animate-spin" /> : <UploadCloud className="w-7 h-7" />}
          </div>

          <h3 className="text-sm md:text-base font-bold text-slate-900">
            {isUploading ? "Uploading & Storing to IndexedDB..." : "Click to upload or drag and drop your resume"}
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            Supported formats: PDF, DOCX (Max size 10MB). Stored in browser IndexedDB for real persistence and downloading.
          </p>

          <span className="mt-4 px-3.5 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition-colors">
            Browse Document
          </span>
        </div>

        {/* Uploaded Resumes List */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900">
              Uploaded Resumes ({resumes.length})
            </h2>
            <span className="text-xs text-slate-400">
              Select one primary resume for AI session personalization
            </span>
          </div>

          <div className="space-y-3">
            {resumes.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                No resumes currently uploaded. Upload your CV above to get started.
              </div>
            ) : (
              resumes.map((r) => (
                <div
                  key={r.id}
                  className={`flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border transition-all ${
                    r.isPrimary
                      ? "bg-emerald-50/30 border-emerald-300 ring-1 ring-emerald-300/40"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start gap-3.5 max-w-xl">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5 text-emerald-700" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        {renamingId === r.id ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={newTitle}
                              onChange={(e) => setNewTitle(e.target.value)}
                              className="p-1 text-xs border border-slate-300 rounded-md font-semibold text-slate-900"
                            />
                            <button
                              onClick={() => saveRename(r.id)}
                              className="px-2 py-0.5 bg-emerald-600 text-white rounded text-xs font-semibold"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                            {r.title}
                            <button
                              onClick={() => startRename(r)}
                              className="text-slate-400 hover:text-slate-600"
                              title="Rename"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          </h4>
                        )}

                        {r.isPrimary && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                            Primary Resume
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-500 mt-0.5">
                        {r.fileSizeFormatted} • Uploaded on {new Date(r.uploadedAt).toLocaleDateString()}
                      </p>

                      <div className="flex flex-wrap gap-1 mt-2">
                        {r.skillsExtracted.slice(0, 6).map((sk, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 text-xs">
                    {!r.isPrimary && (
                      <button
                        onClick={() => handleSetPrimary(r.id)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                      >
                        <Star className="w-3.5 h-3.5 text-amber-500" /> Set Primary
                      </button>
                    )}

                    <button
                      onClick={() => setSelectedResumeForPreview(r)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                    >
                      <Eye className="w-3.5 h-3.5" /> Preview
                    </button>

                    <button
                      onClick={() => handleDownload(r)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium transition-colors"
                      title="Download File"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-700" /> Download
                    </button>

                    <button
                      onClick={() => handleDelete(r.id)}
                      className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                      title="Delete resume"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Resume Preview Modal */}
      {selectedResumeForPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-600" /> Resume Document Preview
              </h3>
              <button
                onClick={() => setSelectedResumeForPreview(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕ Close
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl space-y-3 text-slate-700">
              <div>
                <strong className="text-slate-900 block mb-0.5">Filename:</strong>
                <p className="font-mono text-emerald-800">{selectedResumeForPreview.originalFilename}</p>
              </div>

              <div>
                <strong className="text-slate-900 block mb-0.5">Target Engineering Role:</strong>
                <p className="font-semibold text-slate-800">{selectedResumeForPreview.targetRole || "Software Development Engineer"}</p>
              </div>

              <div>
                <strong className="text-slate-900 block mb-0.5">Extracted Profile Summary:</strong>
                <p className="leading-relaxed bg-white p-3 rounded-lg border border-slate-200 text-slate-700">
                  {selectedResumeForPreview.contentSummary || "Verified Candidate Profile parsed and indexed for AI interview personalization."}
                </p>
              </div>

              <div>
                <strong className="text-slate-900 block mb-1">Parsed Engineering Skills:</strong>
                <div className="flex flex-wrap gap-1.5">
                  {selectedResumeForPreview.skillsExtracted.map((sk, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-semibold">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => handleDownload(selectedResumeForPreview)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                <Download className="w-3.5 h-3.5" /> Download Document
              </button>
              <button
                onClick={() => setSelectedResumeForPreview(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
