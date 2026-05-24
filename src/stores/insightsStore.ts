import { create } from 'zustand';
import { db } from '../database/db';
import { useSettingsStore } from './settingsStore';
import { ACHIEVEMENTS, XP_FOR_LEVEL, type Achievement, type XPEvent, XP_VALUES } from '../types/gamification';

export interface WeeklyComparison {
  thisWeekFocusMinutes: number;
  lastWeekFocusMinutes: number;
  focusDelta: number;
  focusPct: number;
  thisWeekBlocks: number;
  lastWeekBlocks: number;
  blocksDelta: number;
  blocksPct: number;
  thisWeekHabits: number;
  lastWeekHabits: number;
  habitsDelta: number;
  habitsPct: number;
  feedbackMessage: string;
}

interface InsightsState {
  weeklyCompletionRate: number;
  totalXP: number;
  currentLevel: number;
  nextLevelXP: number;
  achievements: Achievement[];
  loading: boolean;
  xpNotification: { show: boolean; amount: number; message: string } | null;
  loadInsights: () => Promise<void>;
  earnXP: (amount: number, reason: string) => Promise<void>;
  earnXPByEvent: (event: XPEvent, customMessage?: string) => Promise<void>;
  checkAchievements: () => Promise<void>;
  dismissXPNotification: () => void;
  getWeeklyComparison: () => Promise<WeeklyComparison>;
}

export const useInsightsStore = create<InsightsState>((set, get) => ({
  weeklyCompletionRate: 0,
  totalXP: 0,
  currentLevel: 1,
  nextLevelXP: 100,
  achievements: ACHIEVEMENTS,
  loading: false,
  xpNotification: null,

  dismissXPNotification: () => {
    set({ xpNotification: null });
  },

  loadInsights: async () => {
    set({ loading: true });
    
    // Ensure settings are loaded first
    await useSettingsStore.getState().loadSettings();
    const settings = useSettingsStore.getState().settings;
    
    // Calculate weekly completion rates
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const blocks = await db.routineBlocks.toArray();
    const completedBlocks = blocks.filter(b => b.status === 'completed').length;
    const totalBlocks = blocks.length;
    const rate = totalBlocks > 0 ? (completedBlocks / totalBlocks) * 100 : 0;
    
    // Map unlocked achievements
    const unlockedIds = settings.unlockedAchievements || [];
    const updatedAchievements = ACHIEVEMENTS.map(ach => ({
      ...ach,
      unlockedAt: unlockedIds.includes(ach.id) ? Date.now() : undefined
    }));

    set({
      weeklyCompletionRate: Math.round(rate),
      totalXP: settings.xp || 0,
      currentLevel: settings.level || 1,
      nextLevelXP: XP_FOR_LEVEL(settings.level || 1),
      achievements: updatedAchievements,
      loading: false
    });
  },

  earnXP: async (amount, reason) => {
    const settingsStore = useSettingsStore.getState();
    const currentSettings = settingsStore.settings;
    
    let xp = (currentSettings.xp || 0) + amount;
    let level = currentSettings.level || 1;
    let nextXP = XP_FOR_LEVEL(level);
    let leveledUp = false;

    while (xp >= nextXP) {
      xp -= nextXP;
      level += 1;
      nextXP = XP_FOR_LEVEL(level);
      leveledUp = true;
    }

    await settingsStore.updateSettings({ xp, level });
    
    set({
      totalXP: xp,
      currentLevel: level,
      nextLevelXP: nextXP,
      xpNotification: {
        show: true,
        amount,
        message: leveledUp ? `Subiu para o Nível ${level}!` : reason,
      }
    });

    // Check achievements after gaining XP (especially level-based or focus minutes)
    await get().checkAchievements();
  },

  earnXPByEvent: async (event, customMessage) => {
    const xpAmount = XP_VALUES[event];
    const messages: Record<XPEvent, string> = {
      COMPLETE_TASK: 'Tarefa concluída! +15 XP',
      COMPLETE_HABIT: 'Hábito concluído! +20 XP',
      COMPLETE_ROUTINE_BLOCK: 'Bloco de rotina concluído! +10 XP',
      FOCUS_SESSION_MINUTE: 'Minuto de foco! +1 XP',
    };
    await get().earnXP(xpAmount, customMessage || messages[event]);
  },

  checkAchievements: async () => {
    const settingsStore = useSettingsStore.getState();
    const settings = settingsStore.settings;
    const unlockedIds = [...(settings.unlockedAchievements || [])];
    
    // Fetch statistics to check conditions
    const tasksCount = (await db.tasks.toArray()).filter(t => t.status === 'completed').length;
    
    // Count habit logs
    const habitsCount = (await db.habitLogs.toArray()).length;
    
    // Count focus minutes
    const sessions = await db.focusSessions.toArray();
    const focusMinutes = Math.round(
      sessions
        .filter(s => s.status === 'completed')
        .reduce((acc, curr) => acc + (curr.elapsed || 0), 0) / 60
    );

    const level = settings.level || 1;

    let achievementsUnlockedThisTime = 0;
    let gainedXP = 0;

    for (const ach of ACHIEVEMENTS) {
      if (unlockedIds.includes(ach.id)) continue;

      let meetsCondition = false;
      if (ach.conditionType === 'tasks' && tasksCount >= ach.targetCount) {
        meetsCondition = true;
      } else if (ach.conditionType === 'habits' && habitsCount >= ach.targetCount) {
        meetsCondition = true;
      } else if (ach.conditionType === 'focus' && focusMinutes >= ach.targetCount) {
        meetsCondition = true;
      } else if (ach.conditionType === 'level' && level >= ach.targetCount) {
        meetsCondition = true;
      } else if (ach.conditionType === 'streak' && (settings.currentStreak || 0) >= ach.targetCount) {
        meetsCondition = true;
      }

      if (meetsCondition) {
        unlockedIds.push(ach.id);
        gainedXP += ach.xpReward;
        achievementsUnlockedThisTime++;
      }
    }

    if (achievementsUnlockedThisTime > 0) {
      await settingsStore.updateSettings({ unlockedAchievements: unlockedIds });
      
      // Update local state achievements
      const updatedAchievements = ACHIEVEMENTS.map(ach => ({
        ...ach,
        unlockedAt: unlockedIds.includes(ach.id) ? Date.now() : undefined
      }));
      
      set({ achievements: updatedAchievements });
      
      // Award XP for achievements
      await get().earnXP(gainedXP, `Desbloqueou ${achievementsUnlockedThisTime} conquista(s)! +${gainedXP} XP`);
    }
  },

  getWeeklyComparison: async () => {
    const today = new Date();
    const day = today.getDay();
    
    // Monday of this week
    const diffToMonday = today.getDate() - day + (day === 0 ? -6 : 1);
    const thisWeekMonday = new Date(new Date(today).setDate(diffToMonday));
    thisWeekMonday.setHours(0, 0, 0, 0);
    
    const lastWeekMonday = new Date(thisWeekMonday);
    lastWeekMonday.setDate(lastWeekMonday.getDate() - 7);
    
    const lastWeekSunday = new Date(thisWeekMonday);
    lastWeekSunday.setMilliseconds(lastWeekSunday.getMilliseconds() - 1);
    
    const formatLocalDate = (d: Date): string => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const r = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${r}`;
    };
    
    const thisWeekMondayStr = formatLocalDate(thisWeekMonday);
    const todayStr = formatLocalDate(today);
    const lastWeekMondayStr = formatLocalDate(lastWeekMonday);
    const lastWeekSundayStr = formatLocalDate(lastWeekSunday);
    
    // Fetch blocks
    const blocks = await db.routineBlocks.toArray();
    const thisWeekBlocks = blocks.filter(b => b.status === 'completed' && b.date >= thisWeekMondayStr && b.date <= todayStr).length;
    const lastWeekBlocks = blocks.filter(b => b.status === 'completed' && b.date >= lastWeekMondayStr && b.date <= lastWeekSundayStr).length;
    
    // Fetch habits
    const habitLogs = await db.habitLogs.toArray();
    const thisWeekHabits = habitLogs.filter(h => (h.completed || h.count > 0) && h.date >= thisWeekMondayStr && h.date <= todayStr).length;
    const lastWeekHabits = habitLogs.filter(h => (h.completed || h.count > 0) && h.date >= lastWeekMondayStr && h.date <= lastWeekSundayStr).length;
    
    // Fetch focus minutes
    const thisWeekMondayTimestamp = thisWeekMonday.getTime();
    const lastWeekMondayTimestamp = lastWeekMonday.getTime();
    const lastWeekSundayTimestamp = lastWeekSunday.getTime();
    
    const focusSessions = await db.focusSessions.toArray();
    const thisWeekFocusMinutes = Math.round(
      focusSessions
        .filter(s => s.status === 'completed' && s.completedAt !== undefined && s.completedAt >= thisWeekMondayTimestamp)
        .reduce((acc, curr) => acc + (curr.elapsed || 0), 0) / 60
    );
    const lastWeekFocusMinutes = Math.round(
      focusSessions
        .filter(s => s.status === 'completed' && s.completedAt !== undefined && s.completedAt >= lastWeekMondayTimestamp && s.completedAt <= lastWeekSundayTimestamp)
        .reduce((acc, curr) => acc + (curr.elapsed || 0), 0) / 60
    );
    
    const focusDelta = thisWeekFocusMinutes - lastWeekFocusMinutes;
    const focusPct = lastWeekFocusMinutes > 0 ? Math.round((focusDelta / lastWeekFocusMinutes) * 100) : (focusDelta > 0 ? 100 : 0);
    
    const blocksDelta = thisWeekBlocks - lastWeekBlocks;
    const blocksPct = lastWeekBlocks > 0 ? Math.round((blocksDelta / lastWeekBlocks) * 100) : (blocksDelta > 0 ? 100 : 0);
    
    const habitsDelta = thisWeekHabits - lastWeekHabits;
    const habitsPct = lastWeekHabits > 0 ? Math.round((habitsDelta / lastWeekHabits) * 100) : (habitsDelta > 0 ? 100 : 0);
    
    // Generate copywriting feedback
    let feedbackMessage = '';
    const positiveCount = (focusDelta > 0 ? 1 : 0) + (blocksDelta > 0 ? 1 : 0) + (habitsDelta > 0 ? 1 : 0);
    const negativeCount = (focusDelta < 0 ? 1 : 0) + (blocksDelta < 0 ? 1 : 0) + (habitsDelta < 0 ? 1 : 0);
    
    if (positiveCount === 3) {
      feedbackMessage = 'Incrível! Você está voando e superando a semana passada em tudo! Mantém esse foco!';
    } else if (positiveCount > 0 && negativeCount === 0) {
      feedbackMessage = 'Excelente ritmo! Você está evoluindo e melhorando suas estatísticas. Continue assim!';
    } else if (positiveCount >= 1) {
      feedbackMessage = 'Ótimo esforço! Você está superando os números anteriores em algumas metas. Vamos subir o resto?';
    } else if (negativeCount > 0) {
      feedbackMessage = 'Semana mais tranquila? Tudo bem! Cada dia é uma nova oportunidade. Que tal focar um pouco mais hoje?';
    } else {
      feedbackMessage = 'Você está emparelhado com a semana passada! Dê um empurrãozinho extra para sair na frente!';
    }
    
    return {
      thisWeekFocusMinutes,
      lastWeekFocusMinutes,
      focusDelta,
      focusPct,
      thisWeekBlocks,
      lastWeekBlocks,
      blocksDelta,
      blocksPct,
      thisWeekHabits,
      lastWeekHabits,
      habitsDelta,
      habitsPct,
      feedbackMessage,
    };
  }
}));
