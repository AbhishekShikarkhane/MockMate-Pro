import type {
  UserProfile,
  ResumeTemplateId,
  ProfileValidationIssue,
  ProfileValidationReport,
  ProfileCompletenessReport,
  ProfileCategoryCompleteness,
} from "@/types";

/**
 * Centralized Application Validation Library for MockMate Prototype
 * Provides unified, reusable validation schemas, type checkers, and error formatters.
 */

export interface ValidationResult<T = any> {
  isValid: boolean;
  errors: Record<string, string>;
  firstError?: string;
  data?: T;
}

// ---------------------------------------------------------------------------
// 1. Primitive Sanitizers & Checkers
// ---------------------------------------------------------------------------

export const sanitizeString = (val: unknown): string => {
  if (typeof val !== "string") return "";
  return val.trim();
};

export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailRegex.test(sanitizeString(email));
};

export const isStrongPassword = (password: string): { valid: boolean; message?: string } => {
  if (!password || password.length < 6) {
    return { valid: false, message: "Password must be at least 6 characters." };
  }
  return { valid: true };
};

// ---------------------------------------------------------------------------
// 2. Authentication Validation
// ---------------------------------------------------------------------------

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  confirmPassword?: string;
  college: string;
  education?: string;
  branch?: string;
}

export function validateRegistration(input: RegisterInput): ValidationResult<RegisterInput> {
  const errors: Record<string, string> = {};
  const name = sanitizeString(input.name);
  const email = sanitizeString(input.email);
  const password = input.password || "";
  const confirmPassword = input.confirmPassword;
  const college = sanitizeString(input.college);
  const education = sanitizeString(input.education || "B.Tech in Computer Science");
  const branch = sanitizeString(input.branch || "Computer Science");

  if (!name) {
    errors.name = "Full name is required.";
  } else if (name.length < 2) {
    errors.name = "Full name must be at least 2 characters long.";
  } else if (name.length > 80) {
    errors.name = "Full name cannot exceed 80 characters.";
  }

  if (!email) {
    errors.email = "Email address is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Please provide a valid college or personal email address.";
  }

  const passCheck = isStrongPassword(password);
  if (!passCheck.valid) {
    errors.password = passCheck.message || "Invalid password.";
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  if (!college) {
    errors.college = "College or university name is required.";
  } else if (college.length < 3) {
    errors.college = "College name must be at least 3 characters.";
  }

  const firstError = Object.values(errors)[0];
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    firstError,
    data: { name, email, password, confirmPassword, college, education, branch },
  };
}

export interface LoginInput {
  email: string;
  password: string;
}

export function validateLogin(input: LoginInput): ValidationResult<LoginInput> {
  const errors: Record<string, string> = {};
  const email = sanitizeString(input.email);
  const password = input.password || "";

  if (!email) {
    errors.email = "Email address is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Please enter a valid email format.";
  }

  if (!password) {
    errors.password = "Password is required.";
  } else if (password.length < 4) {
    errors.password = "Password must be at least 4 characters.";
  }

  const firstError = Object.values(errors)[0];
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    firstError,
    data: { email, password },
  };
}

// ---------------------------------------------------------------------------
// 3. User Profile Validation
// ---------------------------------------------------------------------------

export interface ProfileInput {
  fullName: string;
  email?: string;
  college: string;
  education: string;
  branch: string;
  graduationYear?: number;
  cgpa?: number | string;
  bio?: string;
  targetRole?: string;
  targetCompanies?: string[];
  skills?: string[];
}

export function validateProfile(input: ProfileInput): ValidationResult<ProfileInput> {
  const errors: Record<string, string> = {};
  const fullName = sanitizeString(input.fullName);
  const college = sanitizeString(input.college);
  const education = sanitizeString(input.education);
  const branch = sanitizeString(input.branch);

  if (!fullName || fullName.length < 2) {
    errors.fullName = "Full name is required (at least 2 characters).";
  }

  if (!college) {
    errors.college = "College name is required.";
  }

  if (!education) {
    errors.education = "Education degree level is required.";
  }

  if (!branch) {
    errors.branch = "Branch / Major specialization is required.";
  }

  if (input.cgpa !== undefined && input.cgpa !== "") {
    const num = Number(input.cgpa);
    if (isNaN(num) || num < 0 || num > 10) {
      errors.cgpa = "CGPA must be a valid number between 0.0 and 10.0.";
    }
  }

  if (input.graduationYear !== undefined) {
    const yr = Number(input.graduationYear);
    const currYr = new Date().getFullYear();
    if (isNaN(yr) || yr < 1990 || yr > currYr + 8) {
      errors.graduationYear = `Graduation year must be between 1990 and ${currYr + 8}.`;
    }
  }

  const firstError = Object.values(errors)[0];
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    firstError,
    data: input,
  };
}

// ---------------------------------------------------------------------------
// 4. Preparation Plan Validation
// ---------------------------------------------------------------------------

export interface PlanCreateInput {
  targetCompany: string;
  jobRole: string;
  totalDays: number;
  dailyHours: number;
  difficulty: "Beginner" | "Intermediate" | "Intensive";
  targetSkills: string[];
}

export function validatePreparationPlan(input: PlanCreateInput): ValidationResult<PlanCreateInput> {
  const errors: Record<string, string> = {};
  const targetCompany = sanitizeString(input.targetCompany);
  const jobRole = sanitizeString(input.jobRole);

  if (!targetCompany) {
    errors.targetCompany = "Target company is required.";
  }

  if (!jobRole) {
    errors.jobRole = "Target job role is required.";
  }

  if (!input.totalDays || input.totalDays < 3 || input.totalDays > 90) {
    errors.totalDays = "Sprint duration must be between 3 and 90 days.";
  }

  if (!input.dailyHours || input.dailyHours < 0.5 || input.dailyHours > 12) {
    errors.dailyHours = "Daily study pace must be between 0.5 and 12 hours.";
  }

  if (!input.targetSkills || input.targetSkills.length === 0) {
    errors.targetSkills = "Please select or provide at least one target skill.";
  }

  const firstError = Object.values(errors)[0];
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    firstError,
    data: input,
  };
}

// ---------------------------------------------------------------------------
// 5. Question Generator Validation
// ---------------------------------------------------------------------------

export interface QuestionGenInput {
  company: string;
  jobRole: string;
  count: number;
  interviewType: string;
  difficulty: string;
}

export function validateQuestionGeneration(input: QuestionGenInput): ValidationResult<QuestionGenInput> {
  const errors: Record<string, string> = {};
  const company = sanitizeString(input.company);
  const jobRole = sanitizeString(input.jobRole);

  if (!company) {
    errors.company = "Target company must be specified.";
  }

  if (!jobRole) {
    errors.jobRole = "Target job role must be specified.";
  }

  if (!input.count || input.count < 1 || input.count > 10) {
    errors.count = "Question batch count must be between 1 and 10 questions.";
  }

  const firstError = Object.values(errors)[0];
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    firstError,
    data: input,
  };
}

// ---------------------------------------------------------------------------
// 6. Resume Upload Validation
// ---------------------------------------------------------------------------

export interface ResumeFileInput {
  name: string;
  size: number;
  type: string;
}

export function validateResumeUpload(file: ResumeFileInput): ValidationResult<ResumeFileInput> {
  const errors: Record<string, string> = {};
  const maxSizeBytes = 10 * 1024 * 1024; // 10MB
  const allowedExtensions = [".pdf", ".docx", ".doc", ".txt"];
  const lowerName = (file.name || "").toLowerCase();

  const hasValidExt = allowedExtensions.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    errors.type = "Unsupported file type. Please upload a PDF, DOCX, or TXT file.";
  }

  if (file.size <= 0) {
    errors.size = "File is empty. Please select a valid document.";
  } else if (file.size > maxSizeBytes) {
    errors.size = "File exceeds the 10MB limit. Please upload a smaller document.";
  }

  const firstError = Object.values(errors)[0];
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    firstError,
    data: file,
  };
}

// ---------------------------------------------------------------------------
// 7. Answer Submission Validation
// ---------------------------------------------------------------------------

export function validateAnswerSubmission(answer: string): {
  isValid: boolean;
  isEmpty: boolean;
  wordCount: number;
  message?: string;
} {
  const trimmed = sanitizeString(answer);
  if (!trimmed) {
    return {
      isValid: false,
      isEmpty: true,
      wordCount: 0,
      message: "Answer cannot be empty. Please enter your solution or notes.",
    };
  }

  const words = trimmed.split(/\s+/).filter(Boolean);
  return {
    isValid: true,
    isEmpty: false,
    wordCount: words.length,
  };
}

// ---------------------------------------------------------------------------
// 8. Interview Configuration Validation
// ---------------------------------------------------------------------------

export interface InterviewConfigInput {
  company: string;
  jobRole: string;
  interviewType: string;
  difficulty: string;
  count: number;
  durationMinutes: number;
  experienceLevel?: string;
  skillsOrTopics?: string;
}

export function validateInterviewConfiguration(input: InterviewConfigInput): ValidationResult<InterviewConfigInput> {
  const errors: Record<string, string> = {};
  const company = sanitizeString(input.company);
  const jobRole = sanitizeString(input.jobRole);

  if (!company) {
    errors.company = "Target company must be selected.";
  }
  if (!jobRole) {
    errors.jobRole = "Target job role must be specified.";
  }
  if (!input.count || input.count < 1 || input.count > 10) {
    errors.count = "Question count must be between 1 and 10 questions.";
  }
  if (!input.durationMinutes || input.durationMinutes < 5 || input.durationMinutes > 90) {
    errors.durationMinutes = "Interview duration must be between 5 and 90 minutes.";
  }

  const validTypes = new Set(['technical', 'hr', 'behavioral', 'mixed', 'mock', 'coding', 'system-design']);
  if (!input.interviewType || !validTypes.has(input.interviewType)) {
    errors.interviewType = "Please select a valid interview type.";
  }

  const validDifficulties = new Set(['easy', 'medium', 'hard']);
  if (!input.difficulty || !validDifficulties.has(input.difficulty)) {
    errors.difficulty = "Please select a valid difficulty level.";
  }

  const firstError = Object.values(errors)[0];
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    firstError,
    data: input,
  };
}

// ---------------------------------------------------------------------------
// 9. Structured Profile Validation & Completeness Engine (Resume-Ready)
// ---------------------------------------------------------------------------

export function isValidPhoneNumber(phone: string): boolean {
  const cleaned = sanitizeString(phone);
  if (!cleaned) return true; // Optional unless explicitly checked
  if (/[a-zA-Z]/.test(cleaned)) return false;
  if (!/^\+?[\d\s\-().]+$/.test(cleaned)) return false;
  const digits = cleaned.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

export function isValidHttpUrl(url: string): boolean {
  const cleaned = sanitizeString(url);
  if (!cleaned) return true;
  try {
    const parsed = new URL(cleaned);
    return (parsed.protocol === "http:" || parsed.protocol === "https:") && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

export function validateGradeFormat(rawGrade?: string | number): { valid: boolean; reason?: string } {
  if (rawGrade === undefined || rawGrade === null || String(rawGrade).trim() === "") {
    return { valid: true };
  }
  const str = String(rawGrade).trim();
  // Percentage pattern e.g. "92%", "92.4%"
  const pctMatch = str.match(/^(-?\d+(?:\.\d+)?)\s*%$/);
  if (pctMatch) {
    const num = Number(pctMatch[1]);
    if (isNaN(num) || num < 0 || num > 100) {
      return { valid: false, reason: `Percentage "${str}" must be between 0% and 100%.` };
    }
    return { valid: true };
  }
  // Fraction pattern e.g. "8.82/10", "3.9/4.0 GPA"
  const fracMatch = str.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(?:\s*(?:cgpa|gpa))?$/i);
  if (fracMatch) {
    const val = Number(fracMatch[1]);
    const scale = Number(fracMatch[2]);
    if (isNaN(val) || isNaN(scale) || scale <= 0 || val < 0 || val > scale) {
      return { valid: false, reason: `Grade "${str}" cannot be negative or exceed its scale (${scale}).` };
    }
    return { valid: true };
  }
  // Bare number or "8.82 CGPA" / "3.8 GPA"
  const numMatch = str.match(/^(-?\d+(?:\.\d+)?)(?:\s*(?:cgpa|gpa))?$/i);
  if (numMatch) {
    const val = Number(numMatch[1]);
    const isGpaExplicit = /\b(cgpa|gpa)\b/i.test(str);
    if (isNaN(val) || val < 0 || (isGpaExplicit ? val > 10 : val > 100)) {
      return { valid: false, reason: `Grade "${str}" is out of valid range (0–10 CGPA or 0–100%).` };
    }
    return { valid: true };
  }
  return { valid: false, reason: `Unrecognized grade format "${str}". Use e.g. "8.82 CGPA", "92%", or "3.8/4.0".` };
}

function parseComparableDate(raw?: string): number | null {
  if (!raw || !raw.trim()) return null;
  const s = raw.trim();
  if (/^\d{4}$/.test(s)) return Date.UTC(Number(s), 0, 1);
  if (/^\d{4}-\d{2}$/.test(s)) {
    const [y, m] = s.split("-").map(Number);
    if (m < 1 || m > 12) return NaN;
    return Date.UTC(y, m - 1, 1);
  }
  const ts = Date.parse(s);
  return isNaN(ts) ? NaN : ts;
}

export function validateStructuredProfile(
  profile: UserProfile,
  templateId?: ResumeTemplateId
): ProfileValidationReport {
  const errors: ProfileValidationIssue[] = [];
  const warnings: ProfileValidationIssue[] = [];
  const suggestions: ProfileValidationIssue[] = [];

  const pushIssue = (issue: ProfileValidationIssue) => {
    if (issue.severity === "error") errors.push(issue);
    else if (issue.severity === "warning") warnings.push(issue);
    else suggestions.push(issue);
  };

  // 1. Personal Info
  const fullName = sanitizeString(profile.fullName);
  const email = sanitizeString(profile.email);
  if (!fullName || fullName.length < 2) {
    pushIssue({
      id: "prof_err_name",
      severity: "error",
      section: "personal",
      field: "fullName",
      message: "Full name is required (at least 2 characters).",
      actionLabel: "Edit Full Name",
    });
  }
  if (!email || !isValidEmail(email)) {
    pushIssue({
      id: "prof_err_email",
      severity: "error",
      section: "personal",
      field: "email",
      message: "A valid email address is required.",
      actionLabel: "Fix Email",
    });
  }
  if (profile.phoneNumber && !isValidPhoneNumber(profile.phoneNumber)) {
    pushIssue({
      id: "prof_err_phone",
      severity: "error",
      section: "personal",
      field: "phoneNumber",
      message: `Phone number "${profile.phoneNumber}" is invalid. Use 7–15 digits (e.g. +91 98765 43210).`,
      actionLabel: "Fix Phone",
    });
  } else if (!sanitizeString(profile.phoneNumber)) {
    pushIssue({
      id: "prof_warn_phone",
      severity: "warning",
      section: "personal",
      field: "phoneNumber",
      message: "Add a phone number so recruiters can reach you directly from your resume.",
      actionLabel: "Add Phone",
    });
  }
  if (!sanitizeString(profile.location)) {
    pushIssue({
      id: "prof_warn_location",
      severity: "warning",
      section: "personal",
      field: "location",
      message: "Add your city/region (e.g., Bengaluru, India or Remote) for resume header completeness.",
      actionLabel: "Add Location",
    });
  }

  const urlChecks: { key: keyof UserProfile; label: string; severityIfMissing: "warning" | "suggestion" }[] = [
    { key: "linkedinUrl", label: "LinkedIn URL", severityIfMissing: "warning" },
    { key: "githubUrl", label: "GitHub URL", severityIfMissing: templateId === "technical" ? "warning" : "suggestion" },
    { key: "portfolioUrl", label: "Portfolio URL", severityIfMissing: "suggestion" },
    { key: "websiteUrl", label: "Personal Website URL", severityIfMissing: "suggestion" },
  ];
  for (const uc of urlChecks) {
    const val = sanitizeString(profile[uc.key]);
    if (val && !isValidHttpUrl(val)) {
      pushIssue({
        id: `prof_err_${String(uc.key)}`,
        severity: "error",
        section: "personal",
        field: String(uc.key),
        message: `${uc.label} must start with http:// or https:// and contain a valid domain.`,
        actionLabel: `Fix ${uc.label}`,
      });
    } else if (!val && (uc.key === "linkedinUrl" || uc.key === "githubUrl")) {
      pushIssue({
        id: `prof_miss_${String(uc.key)}`,
        severity: uc.severityIfMissing,
        section: "personal",
        field: String(uc.key),
        message: `Consider adding your ${uc.label} to boost recruiter trust and ATS verification.`,
        actionLabel: `Add ${uc.label}`,
      });
    }
  }

  // 2. Career Info
  const hasSummary = Boolean(sanitizeString(profile.careerGoals?.professionalSummary) || sanitizeString(profile.bio));
  if (!hasSummary) {
    pushIssue({
      id: "prof_warn_summary",
      severity: "warning",
      section: "career",
      field: "professionalSummary",
      message: "Add a concise professional summary or bio for your resume intro.",
      actionLabel: "Add Summary",
    });
  }
  if (!sanitizeString(profile.careerGoals?.targetJobRole)) {
    pushIssue({
      id: "prof_warn_role",
      severity: "warning",
      section: "career",
      field: "targetJobRole",
      message: "Specify a target job role (e.g., Software Development Engineer I) for tailored resume framing.",
      actionLabel: "Set Target Role",
    });
  }

  // 3. Education
  const currYear = new Date().getFullYear();
  const seenEdu = new Set<string>();
  (profile.education || []).forEach((edu, idx) => {
    const inst = sanitizeString(edu.institutionName);
    const deg = sanitizeString(edu.degreeOrQualification);
    if (!inst || !deg) {
      pushIssue({
        id: `prof_err_edu_empty_${idx}`,
        severity: "error",
        section: "education",
        message: `Education entry #${idx + 1} requires both Institution Name and Degree/Qualification.`,
      });
    }
    const startY = edu.startYear !== undefined ? Number(edu.startYear) : undefined;
    const endY = edu.graduationYear !== undefined ? Number(edu.graduationYear) : undefined;
    if (startY !== undefined && (isNaN(startY) || startY < 1970 || startY > currYear + 8)) {
      pushIssue({
        id: `prof_err_edu_start_${idx}`,
        severity: "error",
        section: "education",
        message: `Education #${idx + 1} start year (${edu.startYear}) must be between 1970 and ${currYear + 8}.`,
      });
    }
    if (endY !== undefined && (isNaN(endY) || endY < 1970 || endY > currYear + 10)) {
      pushIssue({
        id: `prof_err_edu_end_${idx}`,
        severity: "error",
        section: "education",
        message: `Education #${idx + 1} graduation year (${edu.graduationYear}) must be between 1970 and ${currYear + 10}.`,
      });
    }
    if (startY !== undefined && endY !== undefined && !isNaN(startY) && !isNaN(endY) && endY < startY) {
      pushIssue({
        id: `prof_err_edu_range_${idx}`,
        severity: "error",
        section: "education",
        message: `Education #${idx + 1} graduation year (${endY}) cannot be earlier than start year (${startY}).`,
      });
    }
    const gradeCheck = validateGradeFormat(edu.gradeOrPercentage);
    if (!gradeCheck.valid) {
      pushIssue({
        id: `prof_err_edu_grade_${idx}`,
        severity: "error",
        section: "education",
        message: `Education #${idx + 1}: ${gradeCheck.reason}`,
      });
    }
    const dupKey = `${inst.toLowerCase()}::${deg.toLowerCase()}`;
    if (inst && deg) {
      if (seenEdu.has(dupKey)) {
        pushIssue({
          id: `prof_err_edu_dup_${idx}`,
          severity: "error",
          section: "education",
          message: `Duplicate education entry detected: "${inst} — ${deg}".`,
        });
      }
      seenEdu.add(dupKey);
    }
  });
  if ((profile.education || []).length === 0) {
    pushIssue({
      id: "prof_warn_no_edu",
      severity: templateId === "graduate-fresher" ? "error" : "warning",
      section: "education",
      message:
        templateId === "graduate-fresher"
          ? "Graduate / Fresher resume template requires at least one Education entry."
          : "Add your educational background (institution, degree, graduation year).",
      actionLabel: "Add Education",
    });
  }

  // 4. Skills (detect blanks & duplicates)
  const seenSkills = new Set<string>();
  (profile.technicalSkills || []).forEach((sk, idx) => {
    const name = sanitizeString(sk.skillName);
    if (!name) {
      pushIssue({
        id: `prof_err_skill_empty_${idx}`,
        severity: "error",
        section: "skills",
        message: `Technical skill #${idx + 1} cannot be blank.`,
      });
    } else if (seenSkills.has(name.toLowerCase())) {
      pushIssue({
        id: `prof_err_skill_dup_${idx}`,
        severity: "error",
        section: "skills",
        message: `Duplicate technical skill detected: "${name}".`,
      });
    } else {
      seenSkills.add(name.toLowerCase());
    }
  });
  if ((profile.technicalSkills || []).length < 3) {
    pushIssue({
      id: "prof_warn_skills_count",
      severity: "warning",
      section: "skills",
      message: "List at least 3–5 concrete technical skills categorized by Languages, Frameworks, Databases, or Tools.",
      actionLabel: "Add Skills",
    });
  }
  if ((profile.softSkills || []).length === 0) {
    pushIssue({
      id: "prof_sug_soft_skills",
      severity: "suggestion",
      section: "skills",
      message: "Add 2–4 soft skills (e.g., Technical Communication, Ownership) for balanced candidate screening.",
    });
  }

  // 5. Projects (empty descriptions, invalid URLs, dates, duplicates)
  const seenProjects = new Set<string>();
  (profile.projects || []).forEach((proj, idx) => {
    const title = sanitizeString(proj.projectTitle);
    const desc = sanitizeString(proj.description);
    if (!title) {
      pushIssue({
        id: `prof_err_proj_title_${idx}`,
        severity: "error",
        section: "projects",
        message: `Project #${idx + 1} must have a project name.`,
      });
    }
    if (!desc) {
      pushIssue({
        id: `prof_err_proj_desc_${idx}`,
        severity: "error",
        section: "projects",
        message: `Project "${title || `#${idx + 1}`}" has an empty description.`,
      });
    } else if (desc.length < 25) {
      pushIssue({
        id: `prof_warn_proj_brief_${idx}`,
        severity: "warning",
        section: "projects",
        message: `Project "${title}" description is brief (${desc.length} chars). Add problem solved and implementation impact.`,
      });
    }
    if (proj.repositoryUrl && !isValidHttpUrl(proj.repositoryUrl)) {
      pushIssue({
        id: `prof_err_proj_repo_${idx}`,
        severity: "error",
        section: "projects",
        message: `Project "${title || `#${idx + 1}`}" GitHub/Repository link is not a valid URL.`,
      });
    }
    if (proj.projectUrl && !isValidHttpUrl(proj.projectUrl)) {
      pushIssue({
        id: `prof_err_proj_url_${idx}`,
        severity: "error",
        section: "projects",
        message: `Project "${title || `#${idx + 1}`}" live link is not a valid URL.`,
      });
    }
    const pStart = parseComparableDate(proj.startDate);
    const pEnd = parseComparableDate(proj.completionDate);
    if (pStart !== null && isNaN(pStart)) {
      pushIssue({
        id: `prof_err_proj_sdate_${idx}`,
        severity: "error",
        section: "projects",
        message: `Project "${title || `#${idx + 1}`}" has an invalid start date.`,
      });
    }
    if (pEnd !== null && isNaN(pEnd)) {
      pushIssue({
        id: `prof_err_proj_edate_${idx}`,
        severity: "error",
        section: "projects",
        message: `Project "${title || `#${idx + 1}`}" has an invalid completion date.`,
      });
    }
    if (pStart !== null && pEnd !== null && !isNaN(pStart) && !isNaN(pEnd) && pEnd < pStart) {
      pushIssue({
        id: `prof_err_proj_range_${idx}`,
        severity: "error",
        section: "projects",
        message: `Project "${title}" completion date cannot be earlier than its start date.`,
      });
    }
    if ((proj.technologies || []).length === 0) {
      pushIssue({
        id: `prof_warn_proj_tech_${idx}`,
        severity: "warning",
        section: "projects",
        message: `Specify technologies used in project "${title || `#${idx + 1}`}" to improve ATS matching.`,
      });
    }
    if (title) {
      if (seenProjects.has(title.toLowerCase())) {
        pushIssue({
          id: `prof_err_proj_dup_${idx}`,
          severity: "error",
          section: "projects",
          message: `Duplicate project title detected: "${title}".`,
        });
      }
      seenProjects.add(title.toLowerCase());
    }
  });
  if ((profile.projects || []).length === 0) {
    pushIssue({
      id: "prof_warn_no_proj",
      severity: "warning",
      section: "projects",
      message: "Add at least 1–2 technical projects to demonstrate applied engineering skills.",
      actionLabel: "Add Project",
    });
  }

  // 6. Experience (dates, required org/title, duplicates, impact warning)
  const seenExp = new Set<string>();
  (profile.experience || []).forEach((exp, idx) => {
    const org = sanitizeString(exp.organization);
    const role = sanitizeString(exp.jobTitle);
    if (!org || !role) {
      pushIssue({
        id: `prof_err_exp_empty_${idx}`,
        severity: "error",
        section: "experience",
        message: `Experience #${idx + 1} requires both Organization and Position/Job Title.`,
      });
    }
    const eStart = parseComparableDate(exp.startDate);
    const eEnd = parseComparableDate(exp.endDate);
    if (eStart !== null && isNaN(eStart)) {
      pushIssue({
        id: `prof_err_exp_sdate_${idx}`,
        severity: "error",
        section: "experience",
        message: `Experience "${org || `#${idx + 1}`}" has an invalid start date.`,
      });
    }
    if (!exp.currentRoleStatus && eEnd !== null && isNaN(eEnd)) {
      pushIssue({
        id: `prof_err_exp_edate_${idx}`,
        severity: "error",
        section: "experience",
        message: `Experience "${org || `#${idx + 1}`}" has an invalid end date.`,
      });
    }
    if (!exp.currentRoleStatus && eStart !== null && eEnd !== null && !isNaN(eStart) && !isNaN(eEnd) && eEnd < eStart) {
      pushIssue({
        id: `prof_err_exp_range_${idx}`,
        severity: "error",
        section: "experience",
        message: `Experience "${role} at ${org}" has an end date earlier than its start date.`,
      });
    }
    const hasDetails =
      Boolean(sanitizeString(exp.description)) ||
      (exp.responsibilities || []).some((r) => Boolean(sanitizeString(r))) ||
      (exp.achievements || []).some((a) => Boolean(sanitizeString(a)));
    if (!hasDetails) {
      pushIssue({
        id: `prof_warn_exp_desc_${idx}`,
        severity: "warning",
        section: "experience",
        message: `Experience "${role} at ${org}" has no responsibilities or achievements recorded yet.`,
      });
    }
    if (org && role) {
      const dupKey = `${org.toLowerCase()}::${role.toLowerCase()}::${sanitizeString(exp.startDate)}`;
      if (seenExp.has(dupKey)) {
        pushIssue({
          id: `prof_err_exp_dup_${idx}`,
          severity: "error",
          section: "experience",
          message: `Duplicate experience entry detected: "${role} at ${org}".`,
        });
      }
      seenExp.add(dupKey);
    }
  });

  // 7. Certifications & Optional Suggestions
  const seenCerts = new Set<string>();
  (profile.certifications || []).forEach((cert, idx) => {
    const cname = sanitizeString(cert.certificationName);
    const issuer = sanitizeString(cert.issuingOrganization);
    if (!cname || !issuer) {
      pushIssue({
        id: `prof_err_cert_empty_${idx}`,
        severity: "error",
        section: "certifications",
        message: `Certification #${idx + 1} requires both Certification Name and Issuing Organization.`,
      });
    }
    if (cert.credentialUrl && !isValidHttpUrl(cert.credentialUrl)) {
      pushIssue({
        id: `prof_err_cert_url_${idx}`,
        severity: "error",
        section: "certifications",
        message: `Certification "${cname || `#${idx + 1}`}" credential URL is invalid.`,
      });
    }
    if (cname) {
      if (seenCerts.has(cname.toLowerCase())) {
        pushIssue({
          id: `prof_err_cert_dup_${idx}`,
          severity: "error",
          section: "certifications",
          message: `Duplicate certification detected: "${cname}".`,
        });
      }
      seenCerts.add(cname.toLowerCase());
    }
  });
  if ((profile.certifications || []).length === 0) {
    pushIssue({
      id: "prof_sug_certs",
      severity: "suggestion",
      section: "certifications",
      message: "Optional: Add relevant industry certifications (AWS, GCP, Meta, Oracle) if earned.",
    });
  }
  if ((profile.achievements || []).length === 0) {
    pushIssue({
      id: "prof_sug_achv",
      severity: "suggestion",
      section: "achievements",
      message: "Optional: Highlight hackathon rankings, scholarships, or engineering awards.",
    });
  }

  // 8. Minimum substance check for resume generation
  const hasAnySubstance =
    (profile.education || []).length > 0 ||
    (profile.technicalSkills || []).length > 0 ||
    (profile.projects || []).length > 0 ||
    (profile.experience || []).length > 0;

  if (!hasAnySubstance) {
    pushIssue({
      id: "prof_err_no_substance",
      severity: "error",
      section: "education",
      message: "Add at least one Education, Technical Skill, Project, or Experience entry before generating a resume.",
    });
  }

  return {
    isValid: errors.length === 0,
    canGenerateResume: errors.length === 0 && hasAnySubstance,
    errors,
    warnings,
    suggestions,
  };
}

export function assessProfileCompleteness(profile: UserProfile): ProfileCompletenessReport {
  const hasFullTime = (profile.experience || []).some((e) => e.employmentType === "full-time");
  const careerStage: "fresher" | "experienced" = hasFullTime ? "experienced" : "fresher";

  const categories: ProfileCategoryCompleteness[] = [];
  const recommendedNextActions: { label: string; sectionKey: ProfileCategoryCompleteness["sectionKey"] }[] = [];
  const missingCritical: string[] = [];

  // 1. Personal Information (max 20)
  let pScore = 0;
  const pMissing: string[] = [];
  if (sanitizeString(profile.fullName).length >= 2) pScore += 5;
  else pMissing.push("Full Name");
  if (isValidEmail(profile.email)) pScore += 5;
  else pMissing.push("Valid Email");
  if (sanitizeString(profile.phoneNumber) && isValidPhoneNumber(profile.phoneNumber || "")) pScore += 4;
  else pMissing.push("Phone Number");
  if (sanitizeString(profile.location)) pScore += 2;
  else pMissing.push("Location");
  if (sanitizeString(profile.linkedinUrl) && isValidHttpUrl(profile.linkedinUrl || "")) pScore += 2;
  else pMissing.push("LinkedIn URL");
  if (
    (sanitizeString(profile.githubUrl) && isValidHttpUrl(profile.githubUrl || "")) ||
    (sanitizeString(profile.portfolioUrl) && isValidHttpUrl(profile.portfolioUrl || ""))
  ) {
    pScore += 2;
  } else {
    pMissing.push("GitHub / Portfolio Link");
  }
  categories.push({
    category: "Personal Information",
    sectionKey: "personal",
    score: pScore,
    maxScore: 20,
    percentage: Math.round((pScore / 20) * 100),
    status: pScore >= 18 ? "complete" : pScore >= 10 ? "partial" : "incomplete",
    missingItems: pMissing,
    reason: pMissing.length === 0 ? "All personal and professional links are configured." : `Missing: ${pMissing.join(", ")}.`,
  });
  if (pMissing.length > 0) {
    recommendedNextActions.push({ label: `Complete Personal Info (${pMissing[0]})`, sectionKey: "personal" });
    if (!sanitizeString(profile.fullName) || !isValidEmail(profile.email)) missingCritical.push("Personal Identity");
  }

  // 2. Career Information (max 15)
  let cScore = 0;
  const cMissing: string[] = [];
  if (sanitizeString(profile.careerGoals?.targetJobRole)) cScore += 6;
  else cMissing.push("Target Job Role");
  if (sanitizeString(profile.careerGoals?.professionalSummary) || sanitizeString(profile.bio).length >= 25) cScore += 6;
  else cMissing.push("Professional Summary / Bio");
  if (
    (profile.careerGoals?.preferredCompanies || []).length > 0 ||
    (profile.careerGoals?.careerInterests || []).length > 0 ||
    sanitizeString(profile.careerGoals?.preferredWorkLocation)
  ) {
    cScore += 3;
  } else {
    cMissing.push("Target Companies / Location / Interests");
  }
  categories.push({
    category: "Career Information",
    sectionKey: "career",
    score: cScore,
    maxScore: 15,
    percentage: Math.round((cScore / 15) * 100),
    status: cScore >= 13 ? "complete" : cScore >= 6 ? "partial" : "incomplete",
    missingItems: cMissing,
    reason: cMissing.length === 0 ? "Target role, summary, and career focus defined." : `Missing: ${cMissing.join(", ")}.`,
  });
  if (cMissing.length > 0) recommendedNextActions.push({ label: `Add ${cMissing[0]}`, sectionKey: "career" });

  // 3. Education (max 15)
  let eScore = 0;
  const eMissing: string[] = [];
  const validEdus = (profile.education || []).filter((e) => sanitizeString(e.institutionName) && sanitizeString(e.degreeOrQualification));
  if (validEdus.length > 0) {
    eScore += 8;
    const primaryEdu = validEdus[0];
    if (primaryEdu.graduationYear) eScore += 3;
    else eMissing.push("Graduation Year");
    if (sanitizeString(primaryEdu.gradeOrPercentage as string)) eScore += 2;
    else eMissing.push("CGPA / Percentage");
    if (sanitizeString(primaryEdu.branchOrSpecialization)) eScore += 2;
    else eMissing.push("Branch / Specialization");
  } else {
    eMissing.push("Institution & Degree");
    missingCritical.push("Education");
  }
  categories.push({
    category: "Education",
    sectionKey: "education",
    score: eScore,
    maxScore: 15,
    percentage: Math.round((eScore / 15) * 100),
    status: eScore >= 13 ? "complete" : eScore >= 8 ? "partial" : "incomplete",
    missingItems: eMissing,
    reason: eMissing.length === 0 ? "Academic credentials verified with dates and grades." : `Missing: ${eMissing.join(", ")}.`,
  });
  if (eMissing.length > 0) recommendedNextActions.push({ label: `Complete Education (${eMissing[0]})`, sectionKey: "education" });

  // 4. Skills (max 15)
  let sScore = 0;
  const sMissing: string[] = [];
  const techCount = (profile.technicalSkills || []).filter((s) => sanitizeString(s.skillName)).length;
  if (techCount >= 5) sScore += 12;
  else if (techCount >= 3) {
    sScore += 8;
    sMissing.push("At least 5 Technical Skills for breadth");
  } else if (techCount >= 1) {
    sScore += 4;
    sMissing.push("More Technical Skills (aim for 5+)");
  } else {
    sMissing.push("Technical Skills");
    missingCritical.push("Technical Skills");
  }
  if ((profile.softSkills || []).filter(Boolean).length >= 2) sScore += 3;
  else sMissing.push("Soft Skills");
  categories.push({
    category: "Skills",
    sectionKey: "skills",
    score: sScore,
    maxScore: 15,
    percentage: Math.round((sScore / 15) * 100),
    status: sScore >= 13 ? "complete" : sScore >= 8 ? "partial" : "incomplete",
    missingItems: sMissing,
    reason: sMissing.length === 0 ? `${techCount} technical and ${(profile.softSkills || []).length} soft skills recorded.` : `Improve: ${sMissing.join(", ")}.`,
  });
  if (sMissing.length > 0) recommendedNextActions.push({ label: `Update Skills (${sMissing[0]})`, sectionKey: "skills" });

  // 5. Projects (max 15)
  let prScore = 0;
  const prMissing: string[] = [];
  const validProjs = (profile.projects || []).filter((p) => sanitizeString(p.projectTitle) && sanitizeString(p.description).length >= 20);
  if (validProjs.length >= 2) prScore += 9;
  else if (validProjs.length === 1) {
    prScore += 5;
    prMissing.push("Second substantive Project");
  } else {
    prMissing.push("At least 1–2 detailed Projects");
    missingCritical.push("Projects");
  }
  if (validProjs.some((p) => (p.technologies || []).length > 0)) prScore += 3;
  else prMissing.push("Project Tech Stacks");
  if (validProjs.some((p) => Boolean(sanitizeString(p.measurableImpact) || sanitizeString(p.repositoryUrl)))) prScore += 3;
  else prMissing.push("Measurable Impact or Repository Link");
  categories.push({
    category: "Projects",
    sectionKey: "projects",
    score: prScore,
    maxScore: 15,
    percentage: Math.round((prScore / 15) * 100),
    status: prScore >= 13 ? "complete" : prScore >= 7 ? "partial" : "incomplete",
    missingItems: prMissing,
    reason: prMissing.length === 0 ? `${validProjs.length} well-documented projects with stacks and links.` : `Missing: ${prMissing.join(", ")}.`,
  });
  if (prMissing.length > 0) recommendedNextActions.push({ label: `Strengthen Projects (${prMissing[0]})`, sectionKey: "projects" });

  // 6. Experience (max 12)
  let exScore = 0;
  const exMissing: string[] = [];
  const validExps = (profile.experience || []).filter((e) => sanitizeString(e.organization) && sanitizeString(e.jobTitle));
  if (validExps.length > 0) {
    exScore += 7;
    if (validExps.some((e) => Boolean(sanitizeString(e.description)) || (e.responsibilities || []).length > 0)) exScore += 3;
    else exMissing.push("Experience responsibilities/description");
    if (validExps.some((e) => (e.measurableResults || []).length > 0 || /\d+%|\d+x|\d+\+/.test(e.description || ""))) exScore += 2;
    else exMissing.push("Measurable impact metrics");
  } else {
    exMissing.push(careerStage === "fresher" ? "Internship, freelance, or research entry (optional for freshers)" : "Work Experience details");
  }
  categories.push({
    category: "Experience",
    sectionKey: "experience",
    score: exScore,
    maxScore: 12,
    percentage: Math.round((exScore / 12) * 100),
    status: exScore >= 10 ? "complete" : exScore >= 7 ? "partial" : "incomplete",
    missingItems: exMissing,
    reason: exMissing.length === 0 ? `${validExps.length} experience entry with impact verified.` : exMissing.join(", "),
  });
  if (exMissing.length > 0) recommendedNextActions.push({ label: "Add or Enrich Experience", sectionKey: "experience" });

  // 7. Certifications & Achievements (max 8 — optional bonus, capped strictly at 8%)
  let caScore = 0;
  const caMissing: string[] = [];
  if ((profile.certifications || []).length > 0) caScore += 4;
  else caMissing.push("Certifications (optional)");
  if ((profile.achievements || []).length > 0) caScore += 4;
  else caMissing.push("Achievements / Awards (optional)");
  categories.push({
    category: "Certifications & Achievements",
    sectionKey: "certifications",
    score: caScore,
    maxScore: 8,
    percentage: Math.round((caScore / 8) * 100),
    status: caScore === 8 ? "complete" : caScore > 0 ? "partial" : "incomplete",
    missingItems: caMissing,
    reason: caMissing.length === 0 ? "Certifications and honors populated." : `Optional additions: ${caMissing.join(", ")}.`,
  });

  const totalEarned = categories.reduce((acc, c) => acc + c.score, 0);
  const totalMax = categories.reduce((acc, c) => acc + c.maxScore, 0);

  return {
    overallPercentage: Math.round((totalEarned / totalMax) * 100),
    careerStage,
    categories,
    missingCritical,
    recommendedNextActions: recommendedNextActions.slice(0, 4),
  };
}
