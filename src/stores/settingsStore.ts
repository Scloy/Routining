import { create } from 'zustand';
import { db } from '../database/db';
import type { AppSettings, FocusPlanSettings, ExperienceProfile } from '../types/settings';
import { DEFAULT_SETTINGS } from '../types/settings';

interface SettingsStore {
  settings: AppSettings;
  loading: boolean;
  loadSettings: () => Promise<void>;
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;
  updateFocusPlan: (updates: Partial<FocusPlanSettings>) => Promise<void>;
  updateExperienceProfile: (profile: ExperienceProfile) => Promise<void>;
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loading: false,

  loadSettings: async () => {
    set({ loading: true });
    let settings = await db.settings.get('main');
    if (settings) {
      // Force settings to run in pro, competitive, dashboard mode
      if (settings.mode !== 'pro' || settings.experienceProfile !== 'competitive' || settings.experienceMode !== 'dashboard') {
        settings = {
          ...settings,
          mode: 'pro' as const,
          experienceProfile: 'competitive' as const,
          experienceMode: 'dashboard' as const
        };
        await db.settings.put(settings);
      }
      set({ settings, loading: false });
    } else {
      const defaultSettingsWithForced = {
        ...DEFAULT_SETTINGS,
        mode: 'pro' as const,
        experienceProfile: 'competitive' as const,
        experienceMode: 'dashboard' as const
      };
      await db.settings.put(defaultSettingsWithForced);
      set({ settings: defaultSettingsWithForced, loading: false });
    }
  },

  updateSettings: async (updates) => {
    const { settings } = get();
    const newSettings = { 
      ...settings, 
      ...updates,
      mode: 'pro' as const,
      experienceProfile: 'competitive' as const,
      experienceMode: 'dashboard' as const
    };
    await db.settings.put(newSettings);
    set({ settings: newSettings });
  },

  updateFocusPlan: async (updates) => {
    const { settings } = get();
    const currentPlan = settings.focusPlan || DEFAULT_SETTINGS.focusPlan!;
    const newFocusPlan = { ...currentPlan, ...updates };
    await get().updateSettings({ focusPlan: newFocusPlan });
  },

  updateExperienceProfile: async (profile) => {
    await get().updateSettings({ experienceProfile: profile });
  },
}));

