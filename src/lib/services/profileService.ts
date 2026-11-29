import { storage } from "@/lib/storage";
import { SEED_PROFILE } from "@/lib/mock-data";
import { authService } from "./authService";
import { validateStructuredProfile, assessProfileCompleteness } from "@/lib/validation";
import {
  UserProfile,
  TechnicalSkill,
  ProjectItem,
  ExperienceItem,
  EducationItem,
  CertificationItem,
  AchievementItem,
  ResumeTemplateId,
  ProfileValidationReport,
  ProfileCompletenessReport,
} from "@/types";

export function normalizeUserProfile(raw: UserProfile): UserProfile {
  return {
    ...raw,
    location: raw.location || "",
    linkedinUrl: raw.linkedinUrl || "",
    githubUrl: raw.githubUrl || "",
    portfolioUrl: raw.portfolioUrl || "",
    websiteUrl: raw.websiteUrl || "",
    softSkills: Array.isArray(raw.softSkills) ? raw.softSkills : [],
    education: Array.isArray(raw.education) ? raw.education : [],
    technicalSkills: Array.isArray(raw.technicalSkills) ? raw.technicalSkills : [],
    experience: Array.isArray(raw.experience) ? raw.experience : [],
    projects: Array.isArray(raw.projects) ? raw.projects : [],
    certifications: Array.isArray(raw.certifications) ? raw.certifications : [],
    achievements: Array.isArray(raw.achievements) ? raw.achievements : [],
    optionalSections: {
      leadership: raw.optionalSections?.leadership || [],
      volunteering: raw.optionalSections?.volunteering || [],
      extracurriculars: raw.optionalSections?.extracurriculars || [],
      publications: raw.optionalSections?.publications || [],
      relevantCoursework: raw.optionalSections?.relevantCoursework || [],
    },
    careerGoals: {
      targetJobRole: raw.careerGoals?.targetJobRole || "",
      preferredCompanies: raw.careerGoals?.preferredCompanies || [],
      careerObjectives: raw.careerGoals?.careerObjectives || "",
      professionalSummary: raw.careerGoals?.professionalSummary || "",
      careerInterests: raw.careerGoals?.careerInterests || [],
      preferredIndustry: raw.careerGoals?.preferredIndustry || "",
      areasForImprovement: raw.careerGoals?.areasForImprovement || "",
      preferredWorkLocation: raw.careerGoals?.preferredWorkLocation || "",
    },
  };
}

export const profileService = {
  getProfile(): UserProfile {
    const currentUser = authService.getCurrentUser();

    // 1. If not logged in, return default demo profile as preview
    if (!currentUser) {
      return normalizeUserProfile(storage.get<UserProfile>(`user_profile_${SEED_PROFILE.userId}`, SEED_PROFILE));
    }

    // 2. Demo user account (Arjun Sharma)
    if (currentUser.id === "user_demo_01" || currentUser.email === "arjun.sharma@college.edu") {
      return normalizeUserProfile(storage.get<UserProfile>(`user_profile_user_demo_01`, SEED_PROFILE));
    }

    // 3. User-scoped profile for registered users — strictly empty fallback (NO DEMO DATA LEAKAGE)
    const userKey = `user_profile_${currentUser.id}`;
    const emptyFallback: UserProfile = {
      id: `profile_${currentUser.id}`,
      userId: currentUser.id,
      fullName: currentUser.name,
      email: currentUser.email,
      phoneNumber: "",
      location: "",
      linkedinUrl: "",
      githubUrl: "",
      portfolioUrl: "",
      websiteUrl: "",
      bio: "",
      education: [
        {
          institutionName: currentUser.college || "",
          degreeOrQualification: currentUser.education || "",
          branchOrSpecialization: currentUser.branch || "",
          startYear: new Date().getFullYear() - 3,
          graduationYear: currentUser.graduationYear || new Date().getFullYear() + 1,
          currentStudyStatus: true,
          gradeOrPercentage: "",
          relevantCoursework: [],
        },
      ],
      technicalSkills: [],
      softSkills: [],
      experience: [],
      projects: [],
      certifications: [],
      achievements: [],
      optionalSections: {
        leadership: [],
        volunteering: [],
        extracurriculars: [],
        publications: [],
        relevantCoursework: [],
      },
      careerGoals: {
        targetJobRole: "",
        preferredCompanies: [],
        careerObjectives: "",
        professionalSummary: "",
        careerInterests: [],
        preferredIndustry: "",
        areasForImprovement: "",
        preferredWorkLocation: "",
      },
      createdAt: currentUser.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return normalizeUserProfile(storage.get<UserProfile>(userKey, emptyFallback));
  },

  validateProfileData(profile?: UserProfile, templateId?: ResumeTemplateId): ProfileValidationReport {
    return validateStructuredProfile(normalizeUserProfile(profile || this.getProfile()), templateId);
  },

  getCompletenessReport(profile?: UserProfile): ProfileCompletenessReport {
    return assessProfileCompleteness(normalizeUserProfile(profile || this.getProfile()));
  },

  saveProfile(updates: Partial<UserProfile>): UserProfile {
    const current = this.getProfile();
    const updated: UserProfile = normalizeUserProfile({
      ...current,
      ...updates,
      careerGoals: {
        ...current.careerGoals,
        ...(updates.careerGoals || {}),
      },
      optionalSections: {
        ...current.optionalSections,
        ...(updates.optionalSections || {}),
      },
      updatedAt: new Date().toISOString(),
    });

    const currentUser = authService.getCurrentUser();
    const userId = currentUser ? currentUser.id : "user_demo_01";
    storage.set(`user_profile_${userId}`, updated);

    // Keep auth user in sync
    if (currentUser && (updates.fullName || updates.email || updates.avatarUrl)) {
      authService.updateCurrentUser({
        name: updates.fullName || current.fullName,
        email: updates.email || current.email,
        avatarUrl: updates.avatarUrl !== undefined ? updates.avatarUrl : current.avatarUrl,
      });
    }

    return updated;
  },

  /**
   * Non-destructively imports selected missing items extracted from an uploaded resume
   * into the user's master profile without overwriting existing entries.
   */
  syncMissingFromResumeExtraction(additions: {
    skills?: string[];
    projects?: ProjectItem[];
    experience?: ExperienceItem[];
    education?: EducationItem[];
    certifications?: CertificationItem[];
    achievements?: AchievementItem[];
    contact?: {
      phoneNumber?: string;
      location?: string;
      linkedinUrl?: string;
      githubUrl?: string;
      portfolioUrl?: string;
    };
  }): { updatedProfile: UserProfile; addedCount: number } {
    const current = this.getProfile();
    let addedCount = 0;

    const nextSkills: TechnicalSkill[] = [...current.technicalSkills];
    const skillSet = new Set(nextSkills.map((s) => s.skillName.toLowerCase()));
    for (const sk of additions.skills || []) {
      const clean = sk.trim();
      if (clean && !skillSet.has(clean.toLowerCase())) {
        nextSkills.push({ skillName: clean, category: "Technologies", proficiencyLevel: "intermediate" });
        skillSet.add(clean.toLowerCase());
        addedCount++;
      }
    }

    const nextProjects: ProjectItem[] = [...current.projects];
    const projSet = new Set(nextProjects.map((p) => p.projectTitle.toLowerCase()));
    for (const pr of additions.projects || []) {
      const title = (pr.projectTitle || "").trim();
      if (title && !projSet.has(title.toLowerCase())) {
        nextProjects.push(pr);
        projSet.add(title.toLowerCase());
        addedCount++;
      }
    }

    const nextExp: ExperienceItem[] = [...current.experience];
    const expSet = new Set(nextExp.map((e) => `${e.organization.toLowerCase()}::${e.jobTitle.toLowerCase()}`));
    for (const ex of additions.experience || []) {
      const key = `${(ex.organization || "").toLowerCase()}::${(ex.jobTitle || "").toLowerCase()}`;
      if (ex.organization && ex.jobTitle && !expSet.has(key)) {
        nextExp.push(ex);
        expSet.add(key);
        addedCount++;
      }
    }

    const nextEdu: EducationItem[] = [...current.education];
    const eduSet = new Set(nextEdu.map((e) => `${e.institutionName.toLowerCase()}::${e.degreeOrQualification.toLowerCase()}`));
    for (const ed of additions.education || []) {
      const key = `${(ed.institutionName || "").toLowerCase()}::${(ed.degreeOrQualification || "").toLowerCase()}`;
      if (ed.institutionName && ed.degreeOrQualification && !eduSet.has(key)) {
        nextEdu.push(ed);
        eduSet.add(key);
        addedCount++;
      }
    }

    const nextCerts: CertificationItem[] = [...current.certifications];
    const certSet = new Set(nextCerts.map((c) => c.certificationName.toLowerCase()));
    for (const ct of additions.certifications || []) {
      if (ct.certificationName && !certSet.has(ct.certificationName.toLowerCase())) {
        nextCerts.push(ct);
        certSet.add(ct.certificationName.toLowerCase());
        addedCount++;
      }
    }

    const nextAchv: AchievementItem[] = [...(current.achievements || [])];
    const achSet = new Set(nextAchv.map((a) => a.title.toLowerCase()));
    for (const ac of additions.achievements || []) {
      if (ac.title && !achSet.has(ac.title.toLowerCase())) {
        nextAchv.push(ac);
        achSet.add(ac.title.toLowerCase());
        addedCount++;
      }
    }

    const contactPatch: Partial<UserProfile> = {};
    if (additions.contact?.phoneNumber && !current.phoneNumber) {
      contactPatch.phoneNumber = additions.contact.phoneNumber;
      addedCount++;
    }
    if (additions.contact?.location && !current.location) {
      contactPatch.location = additions.contact.location;
      addedCount++;
    }
    if (additions.contact?.linkedinUrl && !current.linkedinUrl) {
      contactPatch.linkedinUrl = additions.contact.linkedinUrl;
      addedCount++;
    }
    if (additions.contact?.githubUrl && !current.githubUrl) {
      contactPatch.githubUrl = additions.contact.githubUrl;
      addedCount++;
    }
    if (additions.contact?.portfolioUrl && !current.portfolioUrl) {
      contactPatch.portfolioUrl = additions.contact.portfolioUrl;
      addedCount++;
    }

    const updatedProfile = this.saveProfile({
      ...contactPatch,
      technicalSkills: nextSkills,
      projects: nextProjects,
      experience: nextExp,
      education: nextEdu,
      certifications: nextCerts,
      achievements: nextAchv,
    });
    return { updatedProfile, addedCount };
  },

  resetToDefault(): UserProfile {
    const currentUser = authService.getCurrentUser();
    if (!currentUser || currentUser.id === "user_demo_01" || currentUser.email === "arjun.sharma@college.edu") {
      storage.set("user_profile_user_demo_01", SEED_PROFILE);
      return SEED_PROFILE;
    }

    // For registered user, reset to empty profile schema with their registered identity
    const emptyProfile: UserProfile = {
      id: `profile_${currentUser.id}`,
      userId: currentUser.id,
      fullName: currentUser.name,
      email: currentUser.email,
      phoneNumber: "",
      bio: "",
      education: [
        {
          institutionName: currentUser.college || "",
          degreeOrQualification: currentUser.education || "",
          branchOrSpecialization: currentUser.branch || "",
          startYear: new Date().getFullYear() - 3,
          graduationYear: currentUser.graduationYear || new Date().getFullYear() + 1,
          currentStudyStatus: true,
          gradeOrPercentage: "",
        },
      ],
      technicalSkills: [],
      experience: [],
      projects: [],
      certifications: [],
      careerGoals: {
        targetJobRole: "",
        preferredCompanies: [],
        careerObjectives: "",
        areasForImprovement: "",
        preferredWorkLocation: "",
      },
      createdAt: currentUser.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    storage.set(`user_profile_${currentUser.id}`, emptyProfile);
    return emptyProfile;
  },
};
