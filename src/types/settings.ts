export type AppMode = 'basic' | 'pro';
export type AppTheme = 'dark' | 'light';
export type AppLanguage = 'pt-BR' | 'en';

export type ExperienceProfile = 'zen' | 'competitive' | 'minimal';
export type ExperienceMode = 'corridor' | 'dashboard';

export interface FocusPlanSettings {
  sessionsPerDayTarget: number;
  focusMinutesPerSession: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesUntilLongBreak: number;
  doNotDisturbWindows: { start: string; end: string }[]; // HH:MM
}

export interface AppSettings {
  id: string;
  mode: AppMode;
  theme: AppTheme;
  language: AppLanguage;
  notifications: boolean;
  soundEnabled: boolean;
  pomodoroWorkMinutes: number;
  pomodoroBreakMinutes: number;
  pomodoroLongBreakMinutes: number;
  pomodoroSessionsBeforeLongBreak: number;
  level: number;
  xp: number;
  unlockedAchievements: string[];
  userName?: string;
  currentStreak?: number;
  longestStreak?: number;
  lastActivityDate?: string;
  routineStreak?: number;
  lastRoutineActivityDate?: string;
  habitStreak?: number;
  lastHabitActivityDate?: string;
  focusStreak?: number;
  lastFocusActivityDate?: string;
  streakRampDownMode?: 'soft' | 'medium' | 'hard';
  streakShields?: number;
  experienceProfile?: ExperienceProfile;
  experienceMode?: ExperienceMode;
  focusPlan?: FocusPlanSettings;
  lightWeekActive?: boolean;
  hasCompletedOnboarding?: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'main',
  mode: 'pro',
  theme: 'dark',
  language: 'pt-BR',
  notifications: true,
  soundEnabled: true,
  pomodoroWorkMinutes: 25,
  pomodoroBreakMinutes: 5,
  pomodoroLongBreakMinutes: 15,
  pomodoroSessionsBeforeLongBreak: 4,
  level: 1,
  xp: 0,
  unlockedAchievements: [],
  currentStreak: 0,
  longestStreak: 0,
  lastActivityDate: '',
  routineStreak: 0,
  lastRoutineActivityDate: '',
  habitStreak: 0,
  lastHabitActivityDate: '',
  focusStreak: 0,
  lastFocusActivityDate: '',
  streakRampDownMode: 'soft',
  streakShields: 0,
  experienceProfile: 'competitive',
  experienceMode: 'dashboard',
  lightWeekActive: false,
  focusPlan: {
    sessionsPerDayTarget: 4,
    focusMinutesPerSession: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    cyclesUntilLongBreak: 4,
    doNotDisturbWindows: []
  }
};


