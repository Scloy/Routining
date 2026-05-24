import { create } from 'zustand';
import { db } from '../database/db';
import { generateId } from '../utils/id';
import type { Goal, GoalType, GoalPeriod, GoalStatus } from '../types/goal';

interface GoalStore {
  goals: Goal[];
  loading: boolean;
  loadGoals: () => Promise<void>;
  addGoal: (goal: Omit<Goal, 'id' | 'status'>) => Promise<void>;
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  evaluateGoals: () => Promise<void>;
  getGoalProgress: (goal: Goal) => Promise<{ current: number; target: number; percent: number; isAhead: boolean; daysRemaining: number }>;
}

export const useGoalStore = create<GoalStore>((set, get) => ({
  goals: [],
  loading: false,

  loadGoals: async () => {
    set({ loading: true });
    const goals = await db.goals.toArray();
    set({ goals, loading: false });
    // Evaluate goals automatically in background
    await get().evaluateGoals();
  },

  addGoal: async (goalData) => {
    const goal: Goal = {
      ...goalData,
      id: generateId(),
      status: 'active'
    };
    await db.goals.add(goal);
    const { goals } = get();
    set({ goals: [...goals, goal] });
  },

  updateGoal: async (id, updates) => {
    await db.goals.update(id, updates);
    const { goals } = get();
    set({
      goals: goals.map(g => g.id === id ? { ...g, ...updates } : g)
    });
  },

  deleteGoal: async (id) => {
    await db.goals.delete(id);
    const { goals } = get();
    set({ goals: goals.filter(g => g.id !== id) });
  },

  evaluateGoals: async () => {
    const goals = await db.goals.toArray();
    const now = Date.now();
    let changed = false;

    for (const goal of goals) {
      if (goal.status === 'active') {
        const progress = await get().getGoalProgress(goal);
        const endTimestamp = new Date(goal.endDate + 'T23:59:59').getTime();
        
        if (progress.current >= goal.targetValue) {
          await db.goals.update(goal.id, { status: 'completed' });
          changed = true;
        } else if (now > endTimestamp) {
          await db.goals.update(goal.id, { status: 'failed' });
          changed = true;
        }
      }
    }

    if (changed) {
      const updatedGoals = await db.goals.toArray();
      set({ goals: updatedGoals });
    }
  },

  getGoalProgress: async (goal) => {
    const startTimestamp = new Date(goal.startDate + 'T00:00:00').getTime();
    const endTimestamp = new Date(goal.endDate + 'T23:59:59').getTime();

    let current = 0;

    if (goal.type === 'focus_minutes') {
      const sessions = await db.focusSessions
        .where('startedAt')
        .between(startTimestamp, endTimestamp, true, true)
        .toArray();
      const completedSessions = sessions.filter(s => s.status === 'completed');
      const totalElapsedSeconds = completedSessions.reduce((acc, curr) => acc + curr.elapsed, 0);
      current = Math.round(totalElapsedSeconds / 60); // minutes
    } else if (goal.type === 'completed_blocks') {
      const blocks = await db.routineBlocks
        .where('date')
        .between(goal.startDate, goal.endDate, true, true)
        .toArray();
      current = blocks.filter(b => b.status === 'completed').length;
    } else if (goal.type === 'completed_habits') {
      const logs = await db.habitLogs
        .where('date')
        .between(goal.startDate, goal.endDate, true, true)
        .toArray();
      current = logs.filter(l => l.completed).length;
    }

    const percent = Math.min(100, goal.targetValue > 0 ? Math.round((current / goal.targetValue) * 100) : 0);

    // Rhythm calculation
    const now = Date.now();
    const totalDuration = endTimestamp - startTimestamp;
    const elapsedDuration = Math.min(totalDuration, Math.max(0, now - startTimestamp));
    const expectedPercent = totalDuration > 0 ? elapsedDuration / totalDuration : 0;
    const expectedValue = expectedPercent * goal.targetValue;
    const isAhead = current >= expectedValue;

    const msRemaining = Math.max(0, endTimestamp - now);
    const daysRemaining = Math.ceil(msRemaining / (1000 * 60 * 60 * 24));

    return {
      current,
      target: goal.targetValue,
      percent,
      isAhead,
      daysRemaining
    };
  }
}));
