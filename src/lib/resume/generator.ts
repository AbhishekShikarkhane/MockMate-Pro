import {
  ProfileResumeDiffReport,
  ResumeDocument,
  ResumeDocumentExperienceEntry,
  ResumeDocumentProjectEntry,
  ResumeExtractedData,
  ResumeRecommendation,
  ResumeSectionKey,
  ResumeTemplateId,
  UserProfile,
} from "@/types";
import { validateStructuredProfile } from "@/lib/validation";

export interface ResumeTemplateMeta {
  id: ResumeTemplateId;
  name: string;
  tagline: string;
  intendedUse: string;
  defaultOrder: ResumeSectionKey[];
}

export const RESUME_TEMPLATES: ResumeTemplateMeta[] = [
  {
    id: "ats-professional",
    name: "ATS Professional",
    tagline: "Single-column structured layout with clean standard headings",
    intendedUse: "Standard corporate portals and strict ATS parsing",
    defaultOrder: ["summary", "skills", "experience", "projects", "education", "certifications", "achievements", "optional"],
  },
  {
    id: "modern-professional",
    name: "Modern Professional",
    tagline: "Crisp typographic accent hierarchy with balanced spacing",
    intendedUse: "Direct recruiter review across product tech companies",
    defaultOrder: ["summary", "experience", "projects", "skills", "education", "certifications", "achievements", "optional"],
  },
  {
    id: "technical",
    name: "Technical Engineering",
    tagline: "Skills & architecture projects highlighted upfront",
    intendedUse: "Software Engineering, Systems, Cloud & Backend roles",
    defaultOrder: ["summary", "skills", "projects", "experience", "education", "certifications", "achievements", "optional"],
  },
  {
    id: "graduate-fresher",
    name: "Graduate / Fresher",
    tagline: "Academic pedigree, coursework, and projects prioritized",
    intendedUse: "Campus placements, internships, and entry-level roles",
    defaultOrder: ["summary", "education", "skills", "projects", "experience", "certifications", "achievements", "optional"],
  },
];

export function getTemplateMeta(templateId: ResumeTemplateId): ResumeTemplateMeta {
  return RESUME_TEMPLATES.find((t) => t.id === templateId) || RESUME_TEMPLATES[0];
}

export interface ProfileResumeSelection {
  includedSkills?: string[];
  includedProjectTitles?: string[];
  includedExperienceKeys?: string[];
  includedEducationIndices?: number[];
  includedCertNames?: string[];
  includedAchievementTitles?: string[];
  includeSoftSkills?: boolean;
  includeOptionalSections?: boolean;
}

function buildFactualSummary(profile: UserProfile, targetRole: string): string {
  const custom = (profile.careerGoals?.professionalSummary || "").trim();
  if (custom) return custom;
  const bio = (profile.bio || "").trim();
  if (bio) return bio;

  const primaryEdu = profile.education?.[0];
  const topSkills = (profile.technicalSkills || [])
    .slice(0, 5)
    .map((s) => s.skillName)
    .filter(Boolean);
  const expCount = (profile.experience || []).length;
  const projCount = (profile.projects || []).length;

  const parts: string[] = [];
  if (primaryEdu?.degreeOrQualification && primaryEdu?.institutionName) {
    parts.push(`${primaryEdu.degreeOrQualification} candidate at ${primaryEdu.institutionName}`);
  } else {
    parts.push("Engineering candidate");
  }
  if (targetRole) parts[0] += ` targeting ${targetRole} roles`;
  if (topSkills.length > 0) parts.push(`with hands-on experience in ${topSkills.join(", ")}`);
  if (expCount > 0 || projCount > 0) {
    const scope: string[] = [];
    if (expCount > 0) scope.push(`${expCount} industry/internship role${expCount > 1 ? "s" : ""}`);
    if (projCount > 0) scope.push(`${projCount} technical project${projCount > 1 ? "s" : ""}`);
    parts.push(`backed by ${scope.join(" and ")}`);
  }
  return parts.join(" ") + ".";
}

function formatExperienceBullets(exp: UserProfile["experience"][number]): string[] {
  const raw = [
    ...(exp.responsibilities || []),
    ...(exp.achievements || []),
    ...(exp.measurableResults || []),
  ]
    .map((s) => s.trim())
    .filter(Boolean);

  if (raw.length > 0) {
    return Array.from(new Set(raw));
  }
  if (exp.description && exp.description.trim()) {
    return exp.description
      .split(/\.\s+(?=[A-Z0-9])|\n+/)
      .map((s) => s.replace(/\.$/, "").trim())
      .filter(Boolean);
  }
  return [];
}

function formatProjectBullets(proj: UserProfile["projects"][number]): string[] {
  const bullets: string[] = [];
  if (proj.description?.trim()) bullets.push(proj.description.trim());
  if (proj.problemSolved?.trim()) bullets.push(`Problem Addressed: ${proj.problemSolved.trim()}`);
  if (proj.implementationDetails?.trim()) bullets.push(`Architecture: ${proj.implementationDetails.trim()}`);
  if (proj.measurableImpact?.trim()) bullets.push(`Impact: ${proj.measurableImpact.trim()}`);
  return Array.from(new Set(bullets));
}

/**
 * Workflow A: Generates a structured ResumeDocument strictly from genuine UserProfile facts.
 * Never fabricates missing degrees, metrics, technologies, or experience.
 */
export function generateResumeFromProfile(params: {
  profile: UserProfile;
  templateId: ResumeTemplateId;
  targetRole: string;
  targetCompany?: string;
  jobDescription?: string;
  selection?: ProfileResumeSelection;
}): {
  document: ResumeDocument;
  advisories: string[];
  validation: ReturnType<typeof validateStructuredProfile>;
} {
  const { profile, templateId, targetRole, targetCompany, jobDescription, selection } = params;
  const validation = validateStructuredProfile(profile, templateId);
  const templateMeta = getTemplateMeta(templateId);
  const advisories: string[] = [
    ...validation.warnings.map((w) => w.message),
    ...validation.suggestions.map((s) => s.message),
  ];

  const jdLower = `${targetRole} ${targetCompany || ""} ${jobDescription || ""}`.toLowerCase();

  // Prioritize relevant skills first when targetRole/JD provided, keeping only real skills owned by user
  const allSkills = (profile.technicalSkills || []).filter((s) => s.skillName.trim());
  const filteredSkills =
    selection?.includedSkills !== undefined
      ? allSkills.filter((s) => selection.includedSkills!.includes(s.skillName))
      : allSkills;
  const sortedSkills = [...filteredSkills].sort((a, b) => {
    const aMatch = jdLower.includes(a.skillName.toLowerCase()) ? 1 : 0;
    const bMatch = jdLower.includes(b.skillName.toLowerCase()) ? 1 : 0;
    return bMatch - aMatch;
  });

  const rawProjs = (profile.projects || []).filter((p) => p.projectTitle.trim());
  const filteredProjs =
    selection?.includedProjectTitles !== undefined
      ? rawProjs.filter((p) => selection.includedProjectTitles!.includes(p.projectTitle))
      : rawProjs;
  const sortedProjs: ResumeDocumentProjectEntry[] = [...filteredProjs]
    .sort((a, b) => {
      const aScore = (a.technologies || []).filter((t) => jdLower.includes(t.toLowerCase())).length;
      const bScore = (b.technologies || []).filter((t) => jdLower.includes(t.toLowerCase())).length;
      return bScore - aScore;
    })
    .map((p) => ({
      projectTitle: p.projectTitle,
      role: p.role,
      duration: p.duration || (p.startDate && p.completionDate ? `${p.startDate} – ${p.completionDate}` : undefined),
      bullets: formatProjectBullets(p),
      technologies: p.technologies || [],
      repositoryUrl: p.repositoryUrl,
      projectUrl: p.projectUrl,
    }));

  const rawExp = (profile.experience || []).filter((e) => e.organization.trim() && e.jobTitle.trim());
  const filteredExp =
    selection?.includedExperienceKeys !== undefined
      ? rawExp.filter((e) => selection.includedExperienceKeys!.includes(`${e.organization}::${e.jobTitle}`))
      : rawExp;
  const mappedExp: ResumeDocumentExperienceEntry[] = filteredExp.map((e) => ({
    organization: e.organization,
    jobTitle: e.jobTitle,
    employmentType: e.employmentType,
    startDate: e.startDate,
    endDate: e.currentRoleStatus ? "Present" : e.endDate,
    currentRoleStatus: e.currentRoleStatus,
    bullets: formatExperienceBullets(e),
    technologiesUsed: e.technologiesUsed || [],
  }));

  const filteredEdu =
    selection?.includedEducationIndices !== undefined
      ? (profile.education || []).filter((_, i) => selection.includedEducationIndices!.includes(i))
      : profile.education || [];

  const filteredCerts =
    selection?.includedCertNames !== undefined
      ? (profile.certifications || []).filter((c) => selection.includedCertNames!.includes(c.certificationName))
      : profile.certifications || [];

  const filteredAch =
    selection?.includedAchievementTitles !== undefined
      ? (profile.achievements || []).filter((a) => selection.includedAchievementTitles!.includes(a.title))
      : profile.achievements || [];

  const softSkills = selection?.includeSoftSkills === false ? [] : profile.softSkills || [];
  const optSections =
    selection?.includeOptionalSections === false
      ? { leadership: [], volunteering: [], extracurriculars: [], publications: [], relevantCoursework: [] }
      : profile.optionalSections || {};

  // Auto-enable ONLY non-empty sections so generated resumes never print blank headings
  const hasOptionalData =
    (optSections.leadership?.length || 0) > 0 ||
    (optSections.volunteering?.length || 0) > 0 ||
    (optSections.extracurriculars?.length || 0) > 0 ||
    (optSections.publications?.length || 0) > 0;

  const summary = buildFactualSummary(profile, targetRole);

  const enabledSections: ResumeSectionKey[] = templateMeta.defaultOrder.filter((sec) => {
    if (sec === "summary") return Boolean(summary.trim());
    if (sec === "skills") return sortedSkills.length > 0 || softSkills.length > 0;
    if (sec === "experience") return mappedExp.length > 0;
    if (sec === "projects") return sortedProjs.length > 0;
    if (sec === "education") return filteredEdu.length > 0;
    if (sec === "certifications") return filteredCerts.length > 0;
    if (sec === "achievements") return filteredAch.length > 0;
    if (sec === "optional") return hasOptionalData;
    return false;
  });

  const document: ResumeDocument = {
    id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    templateId,
    targetRole: targetRole || profile.careerGoals?.targetJobRole || "Software Engineer",
    targetCompany,
    header: {
      fullName: profile.fullName,
      email: profile.email,
      phoneNumber: profile.phoneNumber || "",
      location: profile.location || "",
      linkedinUrl: profile.linkedinUrl || "",
      githubUrl: profile.githubUrl || "",
      portfolioUrl: profile.portfolioUrl || "",
      websiteUrl: profile.websiteUrl || "",
    },
    summary,
    sectionOrder: [...templateMeta.defaultOrder],
    enabledSections,
    education: filteredEdu,
    technicalSkills: sortedSkills,
    softSkills,
    experience: mappedExp,
    projects: sortedProjs,
    certifications: filteredCerts,
    achievements: filteredAch,
    optionalSections: optSections,
    updatedAt: new Date().toISOString(),
  };

  return { document, advisories: Array.from(new Set(advisories)), validation };
}

/**
 * Converts reviewed ResumeExtractedData into an editable ResumeDocument for Workflow B.
 */
export function buildDocumentFromExtraction(params: {
  extracted: ResumeExtractedData;
  templateId: ResumeTemplateId;
  targetRole: string;
  targetCompany?: string;
}): ResumeDocument {
  const { extracted, templateId, targetRole, targetCompany } = params;
  const meta = getTemplateMeta(templateId);

  const experience: ResumeDocumentExperienceEntry[] = extracted.experience.map((e) => ({
    organization: e.organization,
    jobTitle: e.jobTitle,
    employmentType: e.employmentType,
    startDate: e.startDate,
    endDate: e.endDate,
    bullets:
      e.responsibilities && e.responsibilities.length > 0
        ? e.responsibilities
        : e.description
        ? [e.description]
        : [],
    technologiesUsed: e.technologiesUsed || [],
  }));

  const projects: ResumeDocumentProjectEntry[] = extracted.projects.map((p) => ({
    projectTitle: p.projectTitle,
    bullets: p.description ? [p.description] : [],
    technologies: p.technologies || [],
    repositoryUrl: p.repositoryUrl,
    projectUrl: p.projectUrl,
  }));

  const technicalSkills = extracted.skills.map((s) => ({
    skillName: s,
    category: "Technologies" as const,
    proficiencyLevel: "intermediate" as const,
  }));

  const summary = extracted.summary || "";
  const enabledSections = meta.defaultOrder.filter((sec) => {
    if (sec === "summary") return Boolean(summary);
    if (sec === "skills") return technicalSkills.length > 0;
    if (sec === "experience") return experience.length > 0;
    if (sec === "projects") return projects.length > 0;
    if (sec === "education") return extracted.education.length > 0;
    if (sec === "certifications") return extracted.certifications.length > 0;
    if (sec === "achievements") return extracted.achievements.length > 0;
    return false;
  });

  return {
    id: `doc_ext_${Date.now()}`,
    templateId,
    targetRole,
    targetCompany,
    header: {
      fullName: extracted.personal.fullName || "",
      email: extracted.personal.email || "",
      phoneNumber: extracted.personal.phoneNumber || "",
      location: extracted.personal.location || "",
      linkedinUrl: extracted.personal.linkedinUrl || "",
      githubUrl: extracted.personal.githubUrl || "",
      portfolioUrl: extracted.personal.portfolioUrl || "",
      websiteUrl: extracted.personal.websiteUrl || "",
    },
    summary,
    sectionOrder: [...meta.defaultOrder],
    enabledSections,
    education: extracted.education,
    technicalSkills,
    softSkills: [],
    experience,
    projects,
    certifications: extracted.certifications,
    achievements: extracted.achievements,
    optionalSections: {},
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Compares master UserProfile with uploaded/extracted Resume data to detect
 * missing items, duplicates, and factual discrepancies cleanly.
 */
export function compareProfileAndExtraction(
  profile: UserProfile,
  extracted: ResumeExtractedData
): ProfileResumeDiffReport {
  const profileSkills = (profile.technicalSkills || []).map((s) => s.skillName);
  const profileSkillLower = new Set(profileSkills.map((s) => s.toLowerCase()));
  const resumeSkillLower = new Set(extracted.skills.map((s) => s.toLowerCase()));

  const missingSkillsInProfile = extracted.skills.filter((s) => !profileSkillLower.has(s.toLowerCase()));
  const missingSkillsInResume = profileSkills.filter((s) => !resumeSkillLower.has(s.toLowerCase()));

  const profileProjLower = new Set((profile.projects || []).map((p) => p.projectTitle.toLowerCase()));
  const resumeProjLower = new Set(extracted.projects.map((p) => p.projectTitle.toLowerCase()));
  const missingProjectsInProfile = extracted.projects.filter((p) => !profileProjLower.has(p.projectTitle.toLowerCase()));
  const missingProjectsInResume = (profile.projects || [])
    .filter((p) => !resumeProjLower.has(p.projectTitle.toLowerCase()))
    .map((p) => p.projectTitle);

  const profileExpKeys = new Set(
    (profile.experience || []).map((e) => `${e.organization.toLowerCase()}::${e.jobTitle.toLowerCase()}`)
  );
  const resumeExpKeys = new Set(
    extracted.experience.map((e) => `${e.organization.toLowerCase()}::${e.jobTitle.toLowerCase()}`)
  );
  const missingExpInProfile = extracted.experience.filter(
    (e) => !profileExpKeys.has(`${e.organization.toLowerCase()}::${e.jobTitle.toLowerCase()}`)
  );
  const missingExpInResume = (profile.experience || [])
    .filter((e) => !resumeExpKeys.has(`${e.organization.toLowerCase()}::${e.jobTitle.toLowerCase()}`))
    .map((e) => `${e.jobTitle} at ${e.organization}`);

  const profileEduSet = new Set((profile.education || []).map((e) => e.institutionName.toLowerCase()));
  const missingEduInProfile = extracted.education.filter((e) => !profileEduSet.has(e.institutionName.toLowerCase()));
  const missingEduInResume = (profile.education || [])
    .filter((e) => !extracted.education.some((re) => re.institutionName.toLowerCase() === e.institutionName.toLowerCase()))
    .map((e) => e.institutionName);

  const profileCertSet = new Set((profile.certifications || []).map((c) => c.certificationName.toLowerCase()));
  const missingCertsInProfile = extracted.certifications.filter(
    (c) => !profileCertSet.has(c.certificationName.toLowerCase())
  );

  const contactFields: { field: string; value: string }[] = [];
  if (extracted.personal.phoneNumber && !profile.phoneNumber) {
    contactFields.push({ field: "phoneNumber", value: extracted.personal.phoneNumber });
  }
  if (extracted.personal.linkedinUrl && !profile.linkedinUrl) {
    contactFields.push({ field: "linkedinUrl", value: extracted.personal.linkedinUrl });
  }
  if (extracted.personal.githubUrl && !profile.githubUrl) {
    contactFields.push({ field: "githubUrl", value: extracted.personal.githubUrl });
  }

  const discrepancies: ProfileResumeDiffReport["discrepancies"] = [];
  if (extracted.personal.email && profile.email && extracted.personal.email.toLowerCase() !== profile.email.toLowerCase()) {
    discrepancies.push({ field: "Email", profileValue: profile.email, resumeValue: extracted.personal.email });
  }
  if (
    extracted.personal.phoneNumber &&
    profile.phoneNumber &&
    extracted.personal.phoneNumber.replace(/\D/g, "") !== profile.phoneNumber.replace(/\D/g, "")
  ) {
    discrepancies.push({
      field: "Phone Number",
      profileValue: profile.phoneNumber,
      resumeValue: extracted.personal.phoneNumber,
    });
  }

  // Detect duplicates in extracted skills/projects
  const duplicatesInResume: string[] = [];
  const seenSkillNames = new Set<string>();
  extracted.skills.forEach((s) => {
    const k = s.toLowerCase();
    if (seenSkillNames.has(k)) duplicatesInResume.push(`Duplicate skill: ${s}`);
    seenSkillNames.add(k);
  });

  return {
    missingInProfile: {
      skills: missingSkillsInProfile,
      projects: missingProjectsInProfile,
      experience: missingExpInProfile,
      education: missingEduInProfile,
      certifications: missingCertsInProfile,
      contactFields,
    },
    missingInResume: {
      skills: missingSkillsInResume,
      projects: missingProjectsInResume,
      experience: missingExpInResume,
      education: missingEduInResume,
    },
    discrepancies,
    duplicatesInResume,
  };
}

/**
 * Applies an approved recommendation solely to the customized ResumeDocument
 * without mutating the user's master Profile.
 */
export function applyRecommendationToDocument(
  doc: ResumeDocument,
  rec: ResumeRecommendation
): ResumeDocument {
  const next: ResumeDocument = { ...doc, updatedAt: new Date().toISOString() };
  if (rec.targetSection === "summary") {
    next.summary = rec.suggestedImprovement;
    if (!next.enabledSections.includes("summary")) {
      next.enabledSections = [...next.enabledSections, "summary"];
    }
    return next;
  }
  if (rec.targetSection === "projects") {
    next.projects = next.projects.map((p, idx) => {
      if (rec.targetIndex !== undefined && rec.targetIndex !== idx) return p;
      const replaced = p.bullets.map((b) =>
        b === rec.originalContent ? rec.suggestedImprovement : b
      );
      if (!replaced.includes(rec.suggestedImprovement) && rec.targetIndex === idx) {
        replaced.push(rec.suggestedImprovement);
      }
      return { ...p, bullets: replaced };
    });
    return next;
  }
  if (rec.targetSection === "experience") {
    next.experience = next.experience.map((e, idx) => {
      if (rec.targetIndex !== undefined && rec.targetIndex !== idx) return e;
      const replaced = e.bullets.map((b) =>
        b === rec.originalContent ? rec.suggestedImprovement : b
      );
      if (!replaced.includes(rec.suggestedImprovement) && rec.targetIndex === idx) {
        replaced.push(rec.suggestedImprovement);
      }
      return { ...e, bullets: replaced };
    });
    return next;
  }
  return next;
}
