import { create } from 'zustand';
import { db } from '../database/db';
import { generateId } from '../utils/id';
import type { FocusSession, FocusType, FocusStatus } from '../types/focus';
import { useSettingsStore } from './settingsStore';
import { useInsightsStore } from './insightsStore';
import { useStreakStore } from './streakStore';
import { useMissionsStore } from './missionsStore';
import { useAutomationStore } from './useAutomationStore';

interface FocusStore {
  sessions: FocusSession[];
  activeSession: FocusSession | null;
  loading: boolean;
  
  // Pomodoro Cycle State
  currentPhase: 'focus' | 'short_break' | 'long_break' | 'idle';
  completedCycles: number;
  linkedTaskId: string | null;
  linkedBlockId: string | null;

  loadSessions: () => Promise<void>;
  startSession: (type: FocusType, duration: number, title?: string, taskId?: string, blockId?: string) => Promise<FocusSession>;
  updateSession: (id: string, updates: Partial<FocusSession>) => Promise<void>;
  completeSession: (id: string, elapsed: number) => Promise<void>;
  cancelSession: (id: string) => Promise<void>;
  
  // Pomodoro Cycle Actions
  startPomodoroCycle: (taskId?: string, blockId?: string) => Promise<void>;
  completePomodoroPhase: (elapsed: number) => Promise<void>;
  skipPomodoroPhase: () => void;
  resetPomodoroCycle: () => void;
  incrementDistractionCount: () => Promise<void>;
}

export const useFocusStore = create<FocusStore>((set, get) => ({
  sessions: [],
  activeSession: null,
  loading: false,
  
  currentPhase: 'idle',
  completedCycles: 0,
  linkedTaskId: null,
  linkedBlockId: null,

  loadSessions: async () => {
    set({ loading: true });
    const sessions = await db.focusSessions.orderBy('startedAt').reverse().limit(50).toArray();
    const active = sessions.find((s) => s.status === 'active' || s.status === 'paused') || null;
    
    // Attempt to restore cycle state if active session is pomodoro/breaks
    let restoredPhase: 'focus' | 'short_break' | 'long_break' | 'idle' = 'idle';
    if (active) {
      if (active.type === 'pomodoro') restoredPhase = 'focus';
      else if (active.type === 'short_break') restoredPhase = 'short_break';
      else if (active.type === 'long_break') restoredPhase = 'long_break';
    }

    set({ 
      sessions, 
      activeSession: active, 
      loading: false,
      currentPhase: restoredPhase,
      linkedTaskId: active?.linkedTaskId || null,
      linkedBlockId: active?.linkedBlockId || null,
    });
  },

  startSession: async (type, duration, title, taskId, blockId) => {
    const session: FocusSession = {
      id: generateId(),
      title,
      duration,
      elapsed: 0,
      type,
      status: 'active',
      startedAt: Date.now(),
      linkedTaskId: taskId,
      linkedBlockId: blockId,
      distractionCount: 0,
    };
    await db.focusSessions.add(session);
    const { sessions } = get();
    set({ sessions: [session, ...sessions], activeSession: session });
    return session;
  },

  updateSession: async (id, updates) => {
    await db.focusSessions.update(id, updates);
    const { sessions, activeSession } = get();
    set({
      sessions: sessions.map((s) => (s.id === id ? { ...s, ...updates } : s)),
      activeSession: activeSession?.id === id ? { ...activeSession, ...updates } : activeSession,
    });
  },

  completeSession: async (id, elapsed) => {
    const updates = { status: 'completed' as FocusStatus, elapsed, completedAt: Date.now() };
    await db.focusSessions.update(id, updates);
    const { sessions } = get();
    
    // Award XP for each minute of focus
    const minutesFocused = Math.max(1, Math.round(elapsed / 60));
    await useInsightsStore.getState().earnXP(minutesFocused * 1, `Minutos de foco! +${minutesFocused} XP`);

    set({
      sessions: sessions.map((s) => (s.id === id ? { ...s, ...updates } : s)),
      activeSession: null,
    });

    const targetSession = sessions.find((s) => s.id === id);
    const isProductive = targetSession && (targetSession.type === 'pomodoro' || targetSession.type === 'deep' || targetSession.type === 'quick');
    if (isProductive) {
      await useStreakStore.getState().registerActivity('focus');
      await useMissionsStore.getState().incrementMissionProgress('focus', minutesFocused);
      
      // Trigger IFTTT Automations
      await useAutomationStore.getState().runAutomationsForEvent({
        type: 'focus_session_completed',
        minMinutes: minutesFocused,
      });
    }
  },

  cancelSession: async (id) => {
    await db.focusSessions.update(id, { status: 'cancelled' });
    const { sessions } = get();
    set({
      sessions: sessions.map((s) => (s.id === id ? { ...s, status: 'cancelled' as FocusStatus } : s)),
      activeSession: null,
      currentPhase: 'idle',
      linkedTaskId: null,
      linkedBlockId: null,
    });
  },

  startPomodoroCycle: async (taskId, blockId) => {
    const settings = useSettingsStore.getState().settings;
    const plan = settings.focusPlan || { focusMinutesPerSession: 25 };
    const workDuration = (plan.focusMinutesPerSession || settings.pomodoroWorkMinutes || 25) * 60;
    
    set({
      currentPhase: 'focus',
      linkedTaskId: taskId || null,
      linkedBlockId: blockId || null,
    });

    await get().startSession('pomodoro', workDuration, 'Foco Pomodoro', taskId, blockId);
  },

  completePomodoroPhase: async (elapsed) => {
    const { activeSession, currentPhase, completedCycles, linkedTaskId, linkedBlockId } = get();
    if (!activeSession) return;

    // Complete the current session first
    await get().completeSession(activeSession.id, elapsed);

    const settings = useSettingsStore.getState().settings;
    const plan = settings.focusPlan || {
      focusMinutesPerSession: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      cyclesUntilLongBreak: 4,
    };
    
    let nextPhase: 'focus' | 'short_break' | 'long_break' | 'idle' = 'idle';
    let nextCycles = completedCycles;
    let nextDuration = 0;
    let nextTitle = '';
    let nextType: FocusType = 'pomodoro';

    if (currentPhase === 'focus') {
      nextCycles += 1;
      const sessionsBeforeLong = plan.cyclesUntilLongBreak || settings.pomodoroSessionsBeforeLongBreak || 4;
      
      if (nextCycles >= sessionsBeforeLong) {
        nextPhase = 'long_break';
        nextDuration = (plan.longBreakMinutes || settings.pomodoroLongBreakMinutes || 15) * 60;
        nextTitle = 'Pausa Longa';
        nextType = 'long_break';
      } else {
        nextPhase = 'short_break';
        nextDuration = (plan.shortBreakMinutes || settings.pomodoroBreakMinutes || 5) * 60;
        nextTitle = 'Pausa Curta';
        nextType = 'short_break';
      }
    } else {
      // It was a break, transition back to focus
      nextPhase = 'focus';
      nextDuration = (plan.focusMinutesPerSession || settings.pomodoroWorkMinutes || 25) * 60;
      nextTitle = 'Foco Pomodoro';
      nextType = 'pomodoro';
      if (currentPhase === 'long_break') {
        nextCycles = 0; // reset cycle counter
      }
    }

    set({
      currentPhase: nextPhase,
      completedCycles: nextCycles,
    });

    // Automatically trigger next phase
    await get().startSession(nextType, nextDuration, nextTitle, linkedTaskId || undefined, linkedBlockId || undefined);
  },

  skipPomodoroPhase: () => {
    const { activeSession, currentPhase, completedCycles, linkedTaskId, linkedBlockId } = get();
    if (activeSession) {
      get().cancelSession(activeSession.id);
    }

    const settings = useSettingsStore.getState().settings;
    const plan = settings.focusPlan || {
      focusMinutesPerSession: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      cyclesUntilLongBreak: 4,
    };

    let nextPhase: 'focus' | 'short_break' | 'long_break' | 'idle' = 'idle';
    let nextCycles = completedCycles;
    let nextDuration = 0;
    let nextTitle = '';
    let nextType: FocusType = 'pomodoro';

    if (currentPhase === 'focus' || currentPhase === 'idle') {
      nextCycles += 1;
      const sessionsBeforeLong = plan.cyclesUntilLongBreak || settings.pomodoroSessionsBeforeLongBreak || 4;
      
      if (nextCycles >= sessionsBeforeLong) {
        nextPhase = 'long_break';
        nextDuration = (plan.longBreakMinutes || settings.pomodoroLongBreakMinutes || 15) * 60;
        nextTitle = 'Pausa Longa';
        nextType = 'long_break';
      } else {
        nextPhase = 'short_break';
        nextDuration = (plan.shortBreakMinutes || settings.pomodoroBreakMinutes || 5) * 60;
        nextTitle = 'Pausa Curta';
        nextType = 'short_break';
      }
    } else {
      nextPhase = 'focus';
      nextDuration = (plan.focusMinutesPerSession || settings.pomodoroWorkMinutes || 25) * 60;
      nextTitle = 'Foco Pomodoro';
      nextType = 'pomodoro';
      if (currentPhase === 'long_break') {
        nextCycles = 0;
      }
    }

    set({
      currentPhase: nextPhase,
      completedCycles: nextCycles,
    });

    get().startSession(nextType, nextDuration, nextTitle, linkedTaskId || undefined, linkedBlockId || undefined);
  },

  resetPomodoroCycle: () => {
    const { activeSession } = get();
    if (activeSession) {
      get().cancelSession(activeSession.id);
    }
    set({
      currentPhase: 'idle',
      completedCycles: 0,
      linkedTaskId: null,
      linkedBlockId: null,
    });
  },

  incrementDistractionCount: async () => {
    const { activeSession } = get();
    if (activeSession && activeSession.status === 'active') {
      const newCount = (activeSession.distractionCount || 0) + 1;
      await get().updateSession(activeSession.id, { distractionCount: newCount });
    }
  },
}));

