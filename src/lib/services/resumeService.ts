import { storage } from "@/lib/storage";
import { fileStorage } from "@/lib/indexedDb";
import { SEED_RESUMES } from "@/lib/mock-data";
import { authService } from "./authService";
import { Resume } from "@/types";

function getResumesKey(userId?: string): string {
  const user = authService.getCurrentUser();
  const uid = userId || user?.id || "user_demo_01";
  return uid === "user_demo_01" ? "user_resumes_demo" : `user_resumes_${uid}`;
}

export const resumeService = {
  getResumes(): Resume[] {
    const user = authService.getCurrentUser();
    const isDemo = !user || user.id === "user_demo_01" || user.email === "arjun.sharma@college.edu";
    const key = getResumesKey(user?.id);

    if (isDemo) {
      return storage.get<Resume[]>(key, SEED_RESUMES);
    }

    // New/registered users start with an EMPTY resumes collection (NO DEMO RESUMES)
    return storage.get<Resume[]>(key, []);
  },

  async uploadResume(params: {
    title: string;
    originalFilename: string;
    fileType: 'pdf' | 'docx';
    fileSize: number;
    targetRole?: string;
    description?: string;
    fileBlob?: Blob | File;
  }): Promise<Resume> {
    const user = authService.getCurrentUser();
    const userId = user?.id || "user_demo_01";
    const list = this.getResumes();
    const key = getResumesKey(userId);

    const formattedSize = params.fileSize > 1024 * 1024
      ? `${(params.fileSize / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(params.fileSize / 1024))} KB`;

    // Dynamic skill extraction heuristic based on filename, role, and text
    const defaultSkills = ["Data Structures", "Algorithms", "TypeScript", "Next.js", "Git", "REST APIs"];
    const textLower = (params.title + " " + (params.targetRole || "")).toLowerCase();
    
    if (textLower.includes("frontend") || textLower.includes("react") || textLower.includes("web")) {
      defaultSkills.push("React 19", "Tailwind CSS", "CSS3 / Modern Layouts", "State Management");
    }
    if (textLower.includes("backend") || textLower.includes("system") || textLower.includes("cloud")) {
      defaultSkills.push("PostgreSQL", "Docker", "Microservices", "Redis Caching", "Go");
    }
    if (textLower.includes("data") || textLower.includes("ml") || textLower.includes("ai")) {
      defaultSkills.push("Python", "Pandas", "Scikit-Learn", "Model Evaluation");
    }

    const newResumeId = `res_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // Store actual file binary in IndexedDB
    if (params.fileBlob) {
      try {
        await fileStorage.saveResumeFile(newResumeId, params.fileBlob, params.originalFilename);
      } catch (err) {
        console.warn("Failed to save resume binary to IndexedDB:", err);
      }
    }

    const newResume: Resume = {
      id: newResumeId,
      userId,
      title: params.title.trim(),
      originalFilename: params.originalFilename,
      fileType: params.fileType,
      fileSize: params.fileSize,
      fileSizeFormatted: formattedSize,
      isPrimary: list.length === 0, // First uploaded resume is automatically primary
      targetRole: params.targetRole || "Software Development Engineer (SDE-1)",
      description: params.description || `Uploaded on ${new Date().toLocaleDateString()}`,
      skillsExtracted: Array.from(new Set(defaultSkills)),
      uploadedAt: new Date().toISOString(),
      contentSummary: `Parsed candidate document for ${params.targetRole || "engineering roles"}. Skills extracted: ${defaultSkills.slice(0, 4).join(", ")}.`,
    };

    list.unshift(newResume);
    storage.set(key, list);
    return newResume;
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
    const dummyText = `MockMate Candidate Resume\nTitle: ${resume?.title || "Resume"}\nSkills: ${resume?.skillsExtracted?.join(", ") || ""}\nRole: ${resume?.targetRole || ""}`;
    const blob = new Blob([dummyText], { type: "text/plain" });
    return {
      url: URL.createObjectURL(blob),
      filename: `${resume?.title || "Candidate_Resume"}.txt`,
    };
  },

  renameResume(id: string, newTitle: string): Resume[] {
    const user = authService.getCurrentUser();
    const key = getResumesKey(user?.id);
    const list = this.getResumes().map((r) =>
      r.id === id ? { ...r, title: newTitle.trim() } : r
    );
    storage.set(key, list);
    return list;
  },
};
