import { storage } from "@/lib/storage";
import { authService } from "@/lib/services/authService";
import { UserMediaPreferences } from "@/types";

export const DEFAULT_MEDIA_PREFERENCES: UserMediaPreferences = {
  speechSynthesisEnabled: true,
  completionSoundEnabled: true,
  microphoneEnabled: true,
  cameraEnabled: true,
};

const PREFS_KEY_PREFIX = "user_media_prefs_";

export const mediaPreferencesService = {
  /**
   * Retrieves the storage key scoped strictly to the current authenticated candidate
   */
  getStorageKey(userId?: string): string {
    const activeUserId = userId || authService.getCurrentUser()?.id;
    return activeUserId ? `${PREFS_KEY_PREFIX}${activeUserId}` : "media_prefs_guest";
  },

  /**
   * Returns current user-scoped media preferences with safe fallbacks
   */
  getPreferences(userId?: string): UserMediaPreferences {
    const key = this.getStorageKey(userId);
    return storage.get<UserMediaPreferences>(key, { ...DEFAULT_MEDIA_PREFERENCES });
  },

  /**
   * Persists partial or full user-scoped media preferences
   */
  savePreferences(updates: Partial<UserMediaPreferences>, userId?: string): UserMediaPreferences {
    const current = this.getPreferences(userId);
    const updated: UserMediaPreferences = {
      ...current,
      ...updates,
    };
    const key = this.getStorageKey(userId);
    storage.set(key, updated);
    return updated;
  },

  /**
   * Resets media preferences to default
   */
  resetPreferences(userId?: string): UserMediaPreferences {
    const key = this.getStorageKey(userId);
    storage.set(key, { ...DEFAULT_MEDIA_PREFERENCES });
    return { ...DEFAULT_MEDIA_PREFERENCES };
  },
};
