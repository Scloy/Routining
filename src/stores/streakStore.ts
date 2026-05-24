import { create } from 'zustand';
import { db } from '../database/db';
import { useSettingsStore } from './settingsStore';
import { useInsightsStore } from './insightsStore';
import { getToday, formatDate } from '../utils/time';
import { AppSettings } from '../types/settings';
import { shouldSuggestLightWeek } from '../utils/compassionateCopy';

interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string;
  
  routineStreak: number;
  lastRoutineActivityDate: string;
  
  habitStreak: number;
  lastHabitActivityDate: string;
  
  focusStreak: number;
  lastFocusActivityDate: string;
  
  streakShields: number;
  streakRampDownMode: 'soft' | 'medium' | 'hard';
  
  activityHistory: Record<string, boolean>; // last 7 days: { 'YYYY-MM-DD': boolean }
  lightWeekSuggested: boolean;
  lightWeekActive: boolean;
  loading: boolean;
  
  loadStreak: () => Promise<void>;
  registerActivity: (category: 'routine' | 'habit' | 'focus' | 'task') => Promise<void>;
  addShields: (amount: number) => Promise<void>;
  updateStreakRampDownMode: (mode: 'soft' | 'medium' | 'hard') => Promise<void>;
  activateLightWeek: () => Promise<void>;
  dismissLightWeek: () => void;
}

const calculateMissedDays = (lastDateStr: string, todayStr: string): number => {
  if (!lastDateStr) return 0;
  const lastDate = new Date(lastDateStr + 'T12:00:00');
  const today = new Date(todayStr + 'T12:00:00');
  const diffTime = today.getTime() - lastDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays - 1);
};

const applyRampDown = (s: number, unprotectedMissed: number, mode: 'soft' | 'medium' | 'hard'): number => {
  if (unprotectedMissed <= 0 || s <= 0) return s;
  let current = s;
  for (let i = 0; i < unprotectedMissed; i++) {
    if (current <= 0) break;
    if (mode === 'soft') {
      const next = Math.floor(current * 0.8);
      current = next >= current ? current - 1 : next;
    } else if (mode === 'medium') {
      const next = Math.floor(current * 0.5);
      current = next >= current ? current - 1 : next;
    } else {
      current = 0;
      break;
    }
  }
  return Math.max(0, current);
};

export const useStreakStore = create<StreakState>((set, get) => ({
  currentStreak: 0,
  longestStreak: 0,
  lastActivityDate: '',
  
  routineStreak: 0,
  lastRoutineActivityDate: '',
  
  habitStreak: 0,
  lastHabitActivityDate: '',
  
  focusStreak: 0,
  lastFocusActivityDate: '',
  
  streakShields: 0,
  streakRampDownMode: 'soft',
  
  activityHistory: {},
  lightWeekSuggested: false,
  lightWeekActive: false,
  loading: false,

  loadStreak: async () => {
    set({ loading: true });
    
    // Ensure settings are loaded
    await useSettingsStore.getState().loadSettings();
    const settings = useSettingsStore.getState().settings;
    
    const todayStr = getToday();
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayStr = formatDate(yesterday);
    
    let currentStreak = settings.currentStreak || 0;
    let longestStreak = settings.longestStreak || 0;
    let lastActivityDate = settings.lastActivityDate || '';
    
    let routineStreak = settings.routineStreak || 0;
    let lastRoutineActivityDate = settings.lastRoutineActivityDate || '';
    
    let habitStreak = settings.habitStreak || 0;
    let lastHabitActivityDate = settings.lastHabitActivityDate || '';
    
    let focusStreak = settings.focusStreak || 0;
    let lastFocusActivityDate = settings.lastFocusActivityDate || '';
    
    let streakShields = settings.streakShields || 0;
    const streakRampDownMode = settings.streakRampDownMode || 'soft';
    
    // Calculate global missed days
    const globalMissed = calculateMissedDays(lastActivityDate, todayStr);
    let shieldConsumed = 0;
    let settingsUpdated = false;
    
    if (globalMissed > 0) {
      shieldConsumed = Math.min(globalMissed, streakShields);
      streakShields -= shieldConsumed;
      
      const unprotectedGlobalMissed = globalMissed - shieldConsumed;
      if (unprotectedGlobalMissed > 0) {
        currentStreak = applyRampDown(currentStreak, unprotectedGlobalMissed, streakRampDownMode);
      }
      
      lastActivityDate = yesterdayStr;
      settingsUpdated = true;
    }
    
    // Calculate category missed days
    const routineMissed = calculateMissedDays(lastRoutineActivityDate, todayStr);
    if (routineMissed > 0) {
      const unprotectedRoutineMissed = Math.max(0, routineMissed - shieldConsumed);
      if (unprotectedRoutineMissed > 0) {
        routineStreak = applyRampDown(routineStreak, unprotectedRoutineMissed, streakRampDownMode);
      }
      lastRoutineActivityDate = yesterdayStr;
      settingsUpdated = true;
    }
    
    const habitMissed = calculateMissedDays(lastHabitActivityDate, todayStr);
    if (habitMissed > 0) {
      const unprotectedHabitMissed = Math.max(0, habitMissed - shieldConsumed);
      if (unprotectedHabitMissed > 0) {
        habitStreak = applyRampDown(habitStreak, unprotectedHabitMissed, streakRampDownMode);
      }
      lastHabitActivityDate = yesterdayStr;
      settingsUpdated = true;
    }
    
    const focusMissed = calculateMissedDays(lastFocusActivityDate, todayStr);
    if (focusMissed > 0) {
      const unprotectedFocusMissed = Math.max(0, focusMissed - shieldConsumed);
      if (unprotectedFocusMissed > 0) {
        focusStreak = applyRampDown(focusStreak, unprotectedFocusMissed, streakRampDownMode);
      }
      lastFocusActivityDate = yesterdayStr;
      settingsUpdated = true;
    }
    
    if (settingsUpdated) {
      await useSettingsStore.getState().updateSettings({
        currentStreak,
        lastActivityDate,
        routineStreak,
        lastRoutineActivityDate,
        habitStreak,
        lastHabitActivityDate,
        focusStreak,
        lastFocusActivityDate,
        streakShields,
      });
    }
    
    // Build 7-day activity history (including today)
    const last7Days: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      last7Days.push(formatDate(d));
    }
    const minDateStr = last7Days[0];
    
    // Fetch completed items
    const completedBlocks = await db.routineBlocks
      .where('date')
      .aboveOrEqual(minDateStr)
      .toArray()
      .then(list => list.filter(b => b.status === 'completed'));
      
    const completedHabits = await db.habitLogs
      .where('date')
      .aboveOrEqual(minDateStr)
      .toArray()
      .then(list => list.filter(h => h.completed || h.count > 0));
      
    const minTimestamp = new Date(minDateStr + 'T00:00:00').getTime();
    
    const completedTasks = await db.tasks
      .where('status')
      .equals('completed')
      .toArray()
      .then(list => list.filter(t => t.completedAt !== undefined && t.completedAt >= minTimestamp));
      
    const completedFocus = await db.focusSessions
      .where('status')
      .equals('completed')
      .toArray()
      .then(list => list.filter(s => s.completedAt !== undefined && s.completedAt >= minTimestamp));
      
    const history: Record<string, boolean> = {};
    for (const d of last7Days) {
      const hasBlock = completedBlocks.some(b => b.date === d);
      const hasHabit = completedHabits.some(h => h.date === d);
      const hasTask = completedTasks.some(t => t.completedAt && formatDate(new Date(t.completedAt)) === d);
      const hasFocus = completedFocus.some(s => s.completedAt && formatDate(new Date(s.completedAt)) === d);
      
      history[d] = hasBlock || hasHabit || hasTask || hasFocus;
    }
    
    set({
      currentStreak,
      longestStreak,
      lastActivityDate,
      routineStreak,
      lastRoutineActivityDate,
      habitStreak,
      lastHabitActivityDate,
      focusStreak,
      lastFocusActivityDate,
      streakShields,
      streakRampDownMode,
      activityHistory: history,
      lightWeekSuggested: shouldSuggestLightWeek(history, currentStreak, longestStreak),
      lightWeekActive: settings.lightWeekActive || false,
      loading: false,
    });
  },

  registerActivity: async (category: 'routine' | 'habit' | 'focus' | 'task') => {
    const todayStr = getToday();
    const settingsStore = useSettingsStore.getState();
    const settings = settingsStore.settings;
    
    const lastActivityDate = settings.lastActivityDate || '';
    let currentStreak = settings.currentStreak || 0;
    let longestStreak = settings.longestStreak || 0;
    
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayStr = formatDate(yesterday);
    
    let globalUpdated = false;
    
    if (lastActivityDate !== todayStr) {
      if (lastActivityDate === yesterdayStr) {
        currentStreak += 1;
      } else {
        currentStreak = 1;
      }
      if (currentStreak > longestStreak) {
        longestStreak = currentStreak;
      }
      globalUpdated = true;
    }
    
    const updates: Partial<AppSettings> = {};
    
    if (globalUpdated) {
      updates.currentStreak = currentStreak;
      updates.longestStreak = longestStreak;
      updates.lastActivityDate = todayStr;
    }
    
    if (category !== 'task') {
      const streakKey = `${category}Streak` as 'routineStreak' | 'habitStreak' | 'focusStreak';
      const dateKey = `last${category.charAt(0).toUpperCase() + category.slice(1)}ActivityDate` as 'lastRoutineActivityDate' | 'lastHabitActivityDate' | 'lastFocusActivityDate';
      
      const catLastDate = settings[dateKey] || '';
      let catStreak = settings[streakKey] || 0;
      
      if (catLastDate !== todayStr) {
        if (catLastDate === yesterdayStr) {
          catStreak += 1;
        } else {
          catStreak = 1;
        }
        updates[streakKey] = catStreak;
        updates[dateKey] = todayStr;
      }
    }
    
    if (Object.keys(updates).length > 0) {
      await settingsStore.updateSettings(updates);
    }
    
    const insightsStore = useInsightsStore.getState();
    if (globalUpdated && currentStreak % 5 === 0) {
      await insightsStore.earnXP(50, `Parabéns! Ofensiva de ${currentStreak} dias! +50 XP`);
    } else {
      await insightsStore.checkAchievements();
    }
    
    await insightsStore.loadInsights();
    await get().loadStreak();
  },

  addShields: async (amount: number) => {
    const settingsStore = useSettingsStore.getState();
    const currentShields = settingsStore.settings.streakShields || 0;
    const newShields = currentShields + amount;
    await settingsStore.updateSettings({ streakShields: newShields });
    set({ streakShields: newShields });
  },

  updateStreakRampDownMode: async (mode: 'soft' | 'medium' | 'hard') => {
    const settingsStore = useSettingsStore.getState();
    await settingsStore.updateSettings({ streakRampDownMode: mode });
    set({ streakRampDownMode: mode });
  },

  activateLightWeek: async () => {
    const settingsStore = useSettingsStore.getState();
    await settingsStore.updateSettings({ lightWeekActive: true });
    set({ lightWeekActive: true, lightWeekSuggested: false });
  },

  dismissLightWeek: () => {
    set({ lightWeekSuggested: false });
  },
}));
