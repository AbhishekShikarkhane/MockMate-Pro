import { storage } from "@/lib/storage";
import { SEED_USER, SEED_PROFILE } from "@/lib/mock-data";
import { User, UserProfile } from "@/types";

const AUTH_KEY = "auth_current_user";
const USERS_REGISTRY_KEY = "registered_users_registry";

export interface RegisterInput {
  name: string;
  email: string;
  password?: string;
  college: string;
  education: string;
  branch: string;
}

export const authService = {
  getRegisteredUsers(): User[] {
    const list = storage.get<User[]>(USERS_REGISTRY_KEY, []);
    // Ensure demo user is present in registry
    if (!list.some((u) => u.id === SEED_USER.id || u.email.toLowerCase() === SEED_USER.email.toLowerCase())) {
      list.unshift(SEED_USER);
      storage.set(USERS_REGISTRY_KEY, list);
    }
    return list;
  },

  getCurrentUser(): User | null {
    // Never fallback to SEED_USER automatically for unauthenticated or new sessions
    return storage.get<User | null>(AUTH_KEY, null);
  },

  isDemoUser(): boolean {
    const user = this.getCurrentUser();
    if (!user) return false;
    return user.id === SEED_USER.id || user.email.toLowerCase() === SEED_USER.email.toLowerCase();
  },

  login(email: string, password?: string): { success: boolean; user?: User; error?: string } {
    const trimmed = email.trim().toLowerCase();
    const users = this.getRegisteredUsers();

    // Check if user exists in registry
    const matched = users.find((u) => u.email.toLowerCase() === trimmed);

    if (matched) {
      storage.set(AUTH_KEY, matched);
      return { success: true, user: matched };
    }

    // If logging in with demo user email
    if (trimmed === SEED_USER.email.toLowerCase()) {
      storage.set(AUTH_KEY, SEED_USER);
      return { success: true, user: SEED_USER };
    }

    return {
      success: false,
      error: `Account with email "${email}" not found. Please register a new student account or sign in with the 1-click Demo Account.`,
    };
  },

  register(details: RegisterInput): { success: boolean; user?: User; error?: string } {
    const trimmedEmail = details.email.trim().toLowerCase();
    const users = this.getRegisteredUsers();

    // Duplicate email check
    const existing = users.find((u) => u.email.toLowerCase() === trimmedEmail);
    if (existing) {
      return {
        success: false,
        error: `An account with email "${details.email}" already exists. Please sign in or use another email.`,
      };
    }

    const newUser: User = {
      id: `user_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: details.name.trim(),
      email: trimmedEmail,
      college: details.college.trim(),
      education: details.education.trim(),
      branch: details.branch.trim(),
      isOnboarded: false,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    storage.set(USERS_REGISTRY_KEY, users);
    storage.set(AUTH_KEY, newUser);

    // Initialize clean, user-scoped profile with ONLY submitted information (NO DEMO DATA LEAKAGE)
    const newProfile: UserProfile = {
      id: `profile_${newUser.id}`,
      userId: newUser.id,
      fullName: newUser.name,
      email: newUser.email,
      phoneNumber: "",
      bio: "",
      education: [
        {
          institutionName: newUser.college || "University",
          degreeOrQualification: newUser.education || "B.Tech in Computer Science",
          branchOrSpecialization: newUser.branch || "Computer Science",
          startYear: new Date().getFullYear() - 3,
          graduationYear: new Date().getFullYear() + 1,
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
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Store in user-scoped profile key ONLY
    storage.set(`user_profile_${newUser.id}`, newProfile);

    return { success: true, user: newUser };
  },

  loginAsDemo(): User {
    storage.set(AUTH_KEY, SEED_USER);
    // Ensure demo profile is initialized
    const demoProfile = storage.get<UserProfile>(`user_profile_${SEED_USER.id}`, SEED_PROFILE);
    storage.set(`user_profile_${SEED_USER.id}`, demoProfile);
    return SEED_USER;
  },

  updateCurrentUser(updates: Partial<User>): User {
    const user = this.getCurrentUser();
    if (!user) {
      throw new Error("No authenticated user to update");
    }
    const updated = { ...user, ...updates };
    storage.set(AUTH_KEY, updated);

    // Update in registry as well
    const users = this.getRegisteredUsers();
    const idx = users.findIndex((u) => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase());
    if (idx >= 0) {
      users[idx] = updated;
      storage.set(USERS_REGISTRY_KEY, users);
    }
    return updated;
  },

  completeOnboarding(): User {
    return this.updateCurrentUser({ isOnboarded: true });
  },

  logout(): void {
    storage.remove(AUTH_KEY);
  },
};
