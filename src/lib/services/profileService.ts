import { storage } from "@/lib/storage";
import { SEED_PROFILE } from "@/lib/mock-data";
import { authService } from "./authService";
import { UserProfile, TechnicalSkill, ProjectItem, ExperienceItem, EducationItem } from "@/types";

export const profileService = {
  getProfile(): UserProfile {
    const currentUser = authService.getCurrentUser();

    // 1. If not logged in, return default demo profile as preview
    if (!currentUser) {
      return storage.get<UserProfile>(`user_profile_${SEED_PROFILE.userId}`, SEED_PROFILE);
    }

    // 2. Demo user account (Arjun Sharma)
    if (currentUser.id === "user_demo_01" || currentUser.email === "arjun.sharma@college.edu") {
      return storage.get<UserProfile>(`user_profile_user_demo_01`, SEED_PROFILE);
    }

    // 3. User-scoped profile for registered users — strictly empty fallback (NO DEMO DATA LEAKAGE)
    const userKey = `user_profile_${currentUser.id}`;
    const emptyFallback: UserProfile = {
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

    return storage.get<UserProfile>(userKey, emptyFallback);
  },

  saveProfile(updates: Partial<UserProfile>): UserProfile {
    const current = this.getProfile();
    const updated: UserProfile = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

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
