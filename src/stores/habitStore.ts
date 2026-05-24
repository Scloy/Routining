import { create } from 'zustand';
import { db } from '../database/db';
import { generateId } from '../utils/id';
import { getToday } from '../utils/time';
import type { Habit, HabitLog } from '../types/habit';
import { useInsightsStore } from './insightsStore';
import { useStreakStore } from './streakStore';
import { useMissionsStore } from './missionsStore';
import { useAutomationStore } from './useAutomationStore';
import { calculateHabitStreak } from '../utils/habitStreak';

interface HabitStore {
  habits: Habit[];
  todayLogs: HabitLog[];
  loading: boolean;
  loadHabits: () => Promise<void>;
  loadTodayLogs: () => Promise<void>;
  addHabit: (habit: Omit<Habit, 'id' | 'createdAt' | 'updatedAt' | 'currentStreak' | 'bestStreak'>) => Promise<void>;
  updateHabit: (id: string, updates: Partial<Habit>) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  toggleHabit: (habitId: string) => Promise<void>;
  incrementHabit: (habitId: string) => Promise<void>;
  recalculateHabitStreak: (habitId: string) => Promise<void>;
}

export const useHabitStore = create<HabitStore>((set, get) => ({
  habits: [],
  todayLogs: [],
  loading: false,

  loadHabits: async () => {
    set({ loading: true });
    const habits = await db.habits.toArray();
    set({ habits, loading: false });
  },

  loadTodayLogs: async () => {
    const today = getToday();
    const logs = await db.habitLogs.where('date').equals(today).toArray();
    set({ todayLogs: logs });
  },

  addHabit: async (habitData) => {
    const now = Date.now();
    const habit: Habit = {
      ...habitData,
      id: generateId(),
      currentStreak: 0,
      bestStreak: 0,
      createdAt: now,
      updatedAt: now,
    };
    await db.habits.add(habit);
    const { habits } = get();
    set({ habits: [...habits, habit] });
  },

  updateHabit: async (id, updates) => {
    await db.habits.update(id, { ...updates, updatedAt: Date.now() });
    const { habits } = get();
    set({
      habits: habits.map((h) => (h.id === id ? { ...h, ...updates, updatedAt: Date.now() } : h)),
    });
  },

  deleteHabit: async (id) => {
    await db.habits.delete(id);
    const { habits } = get();
    set({ habits: habits.filter((h) => h.id !== id) });
  },

  toggleHabit: async (habitId) => {
    const today = getToday();
    const existing = await db.habitLogs
      .where('[habitId+date]')
      .equals([habitId, today])
      .first();

    if (existing) {
      const updatedCompleted = !existing.completed;
      const updated = {
        ...existing,
        completed: updatedCompleted,
        completedAt: updatedCompleted ? Date.now() : undefined,
      };
      await db.habitLogs.update(existing.id, updated);
      if (updatedCompleted) {
        await useInsightsStore.getState().earnXPByEvent('COMPLETE_HABIT');
        await useStreakStore.getState().registerActivity('habit');
        await useMissionsStore.getState().incrementMissionProgress('habit', 1);
        await useAutomationStore.getState().runAutomationsForEvent({
          type: 'habit_completed',
          habitId,
        });
      }
    } else {
      const log: HabitLog = {
        id: generateId(),
        habitId,
        date: today,
        completed: true,
        count: 1,
        completedAt: Date.now(),
      };
      await db.habitLogs.add(log);
      await useInsightsStore.getState().earnXPByEvent('COMPLETE_HABIT');
      await useStreakStore.getState().registerActivity('habit');
      await useMissionsStore.getState().incrementMissionProgress('habit', 1);
      await useAutomationStore.getState().runAutomationsForEvent({
        type: 'habit_completed',
        habitId,
      });
    }
    await get().recalculateHabitStreak(habitId);
    await get().loadTodayLogs();
  },

  incrementHabit: async (habitId) => {
    const today = getToday();
    const existing = await db.habitLogs
      .where('[habitId+date]')
      .equals([habitId, today])
      .first();

    const habit = get().habits.find((h) => h.id === habitId);
    if (!habit) return;

    if (existing) {
      const newCount = existing.count + 1;
      const completed = newCount >= habit.targetCount;
      const wasCompleted = existing.completed;
      await db.habitLogs.update(existing.id, {
        count: newCount,
        completed,
        completedAt: completed ? Date.now() : undefined,
      });
      if (completed && !wasCompleted) {
        await useInsightsStore.getState().earnXPByEvent('COMPLETE_HABIT');
        await useStreakStore.getState().registerActivity('habit');
        await useMissionsStore.getState().incrementMissionProgress('habit', 1);
        await useAutomationStore.getState().runAutomationsForEvent({
          type: 'habit_completed',
          habitId,
        });
      }
    } else {
      const completed = 1 >= habit.targetCount;
      const log: HabitLog = {
        id: generateId(),
        habitId,
        date: today,
        completed,
        count: 1,
        completedAt: completed ? Date.now() : undefined,
      };
      await db.habitLogs.add(log);
      if (completed) {
        await useInsightsStore.getState().earnXPByEvent('COMPLETE_HABIT');
        await useStreakStore.getState().registerActivity('habit');
        await useMissionsStore.getState().incrementMissionProgress('habit', 1);
        await useAutomationStore.getState().runAutomationsForEvent({
          type: 'habit_completed',
          habitId,
        });
      }
    }
    await get().recalculateHabitStreak(habitId);
    await get().loadTodayLogs();
  },

  recalculateHabitStreak: async (habitId) => {
    const habit = get().habits.find((h) => h.id === habitId);
    if (!habit) return;
    const logs = await db.habitLogs.where('habitId').equals(habitId).toArray();
    const { currentStreak, bestStreak } = calculateHabitStreak(habit, logs);
    await get().updateHabit(habitId, { currentStreak, bestStreak });
  },
}));


