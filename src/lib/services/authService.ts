import { storage } from "@/lib/storage";
import { SEED_USER, SEED_PROFILE } from "@/lib/mock-data";
import { User, UserProfile } from "@/types";
import { validateLogin, validateRegistration, RegisterInput as ValidatedRegisterInput } from "@/lib/validation";

const AUTH_KEY = "auth_current_user";
const USERS_REGISTRY_KEY = "registered_users_registry";
const HASH_SALT = "mockmate_proto_sec_salt_2026_";

/**
 * PROTOTYPE DEMONSTRATION ONLY:
 * Deterministic client-side salted password hashing for prototype evaluation.
 *
 * NOTE ON SECURITY LIMITATIONS:
 * 1. This frontend prototype runs entirely client-side without an external backend or database.
 * 2. This hashing prevents storing raw, plaintext passwords in browser localStorage.
 * 3. This implementation is strictly for UI/UX demonstration and is NOT production-grade security.
 *    (Production applications require server-side hashing via Argon2id or bcrypt, constant-time
 *    comparisons, secure HTTP-only cookies, and transport-layer TLS).
 * 4. Passwords and credentials must NEVER be logged, transmitted, or exposed.
 */
export function hashPassword(password: string): string {
  if (!password) return "";
  const salted = HASH_SALT + password;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c64e6d;
  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const part1 = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(16, "0");

  let h3 = 0x811c9dc5;
  let h4 = 0x27d4eb2f;
  for (let i = salted.length - 1; i >= 0; i--) {
    const ch = salted.charCodeAt(i);
    h3 = Math.imul(h3 ^ ch, 16777619);
    h4 = Math.imul(h4 ^ ch, 2166136261);
  }
  const part2 = (4294967296 * (2097151 & h4) + (h3 >>> 0)).toString(16).padStart(16, "0");
  return `sec_${part1}${part2}`;
}

export interface RegisterInput {
  name: string;
  email: string;
  password?: string;
  confirmPassword?: string;
  college?: string;
  education?: string;
  branch?: string;
}

export const authService = {
  getRegisteredUsers(): User[] {
    const list = storage.get<User[]>(USERS_REGISTRY_KEY, []);
    const demoWithHash: User = {
      ...SEED_USER,
      passwordHash: hashPassword("Password123!"),
    };

    // Ensure demo user is present in registry with password hash
    const demoIndex = list.findIndex(
      (u) => u.id === SEED_USER.id || u.email.toLowerCase() === SEED_USER.email.toLowerCase()
    );

    if (demoIndex === -1) {
      list.unshift(demoWithHash);
      storage.set(USERS_REGISTRY_KEY, list);
    } else if (!list[demoIndex].passwordHash) {
      list[demoIndex].passwordHash = demoWithHash.passwordHash;
      storage.set(USERS_REGISTRY_KEY, list);
    }

    return list;
  },

  getCurrentUser(): User | null {
    // Never fallback to SEED_USER automatically for unauthenticated sessions
    return storage.get<User | null>(AUTH_KEY, null);
  },

  isAuthenticated(): boolean {
    const user = this.getCurrentUser();
    return Boolean(user && user.id && user.email);
  },

  isDemoUser(): boolean {
    const user = this.getCurrentUser();
    if (!user) return false;
    return user.id === SEED_USER.id || user.email.toLowerCase() === SEED_USER.email.toLowerCase();
  },

  login(email: string, password?: string): { success: boolean; user?: User; error?: string } {
    const val = validateLogin({ email, password: password || "" });
    if (!val.isValid) {
      return { success: false, error: val.firstError };
    }

    const trimmed = (val.data?.email || email).toLowerCase();
    const users = this.getRegisteredUsers();

    // Check if user exists in registry
    const matched = users.find((u) => u.email.toLowerCase() === trimmed);

    if (!matched) {
      return {
        success: false,
        error: `Account with email "${email}" not found. Please register a new student account or sign in with the 1-click Demo Account.`,
      };
    }

    // Verify password hash
    const inputHash = hashPassword(val.data?.password || password || "");
    const isDemo =
      matched.id === SEED_USER.id || matched.email.toLowerCase() === SEED_USER.email.toLowerCase();

    if (isDemo) {
      // Demo user accepts Password123! or matching hash
      if (matched.passwordHash && matched.passwordHash !== inputHash && password !== "Password123!") {
        return {
          success: false,
          error: "Incorrect password. Please verify your credentials and try again.",
        };
      }
    } else {
      if (matched.passwordHash && matched.passwordHash !== inputHash) {
        return {
          success: false,
          error: "Incorrect password. Please verify your credentials and try again.",
        };
      }
    }

    storage.set(AUTH_KEY, matched);
    return { success: true, user: matched };
  },

  register(details: RegisterInput): { success: boolean; user?: User; error?: string } {
    const val = validateRegistration({
      name: details.name,
      email: details.email,
      password: details.password || "Password123!",
      confirmPassword: details.confirmPassword,
      college: details.college || "University",
      education: details.education,
      branch: details.branch,
    });

    if (!val.isValid) {
      return { success: false, error: val.firstError };
    }

    const trimmedEmail = (val.data?.email || details.email).toLowerCase();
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
      name: val.data?.name || details.name.trim(),
      email: trimmedEmail,
      passwordHash: hashPassword(val.data?.password || details.password || ""),
      college: val.data?.college || "University",
      education: val.data?.education || "B.Tech in Computer Science",
      branch: val.data?.branch || "Computer Science",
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
    const demoWithHash: User = {
      ...SEED_USER,
      passwordHash: hashPassword("Password123!"),
    };
    storage.set(AUTH_KEY, demoWithHash);
    // Ensure demo profile is initialized
    const demoProfile = storage.get<UserProfile>(`user_profile_${SEED_USER.id}`, SEED_PROFILE);
    storage.set(`user_profile_${SEED_USER.id}`, demoProfile);
    return demoWithHash;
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
    const idx = users.findIndex(
      (u) => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase()
    );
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
