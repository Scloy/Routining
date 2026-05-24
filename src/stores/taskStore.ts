import { create } from 'zustand';
import { db } from '../database/db';
import { generateId } from '../utils/id';
import type { Task, TaskStatus, TaskPriority } from '../types/task';
import { useInsightsStore } from './insightsStore';
import { useStreakStore } from './streakStore';
import { useMissionsStore } from './missionsStore';

interface TaskStore {
  tasks: Task[];
  loading: boolean;
  loadTasks: () => Promise<void>;
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  updateTaskStatus: (id: string, status: TaskStatus) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
}

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],
  loading: false,

  loadTasks: async () => {
    set({ loading: true });
    const tasks = await db.tasks.toArray();
    set({ tasks, loading: false });
  },

  addTask: async (taskData) => {
    const now = Date.now();
    const task: Task = {
      ...taskData,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    await db.tasks.add(task);
    const { tasks } = get();
    set({ tasks: [...tasks, task] });
  },

  updateTask: async (id, updates) => {
    await db.tasks.update(id, { ...updates, updatedAt: Date.now() });
    const { tasks } = get();
    set({
      tasks: tasks.map((t) => (t.id === id ? { ...t, ...updates, updatedAt: Date.now() } : t)),
    });
  },

  updateTaskStatus: async (id, status) => {
    const updates: Partial<Task> = { status, updatedAt: Date.now() };
    if (status === 'completed') updates.completedAt = Date.now();
    await db.tasks.update(id, updates);
    const { tasks } = get();
    set({
      tasks: tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    });

    if (status === 'completed') {
      await useInsightsStore.getState().earnXPByEvent('COMPLETE_TASK');
      await useStreakStore.getState().registerActivity('task');
      await useMissionsStore.getState().incrementMissionProgress('task', 1);
    }
  },


  deleteTask: async (id) => {
    await db.tasks.delete(id);
    const { tasks } = get();
    set({ tasks: tasks.filter((t) => t.id !== id) });
  },
}));
