import { create } from 'zustand';
import { db } from '../database/db';
import { generateId } from '../utils/id';
import { getToday } from '../utils/time';
import type { RoutineBlock, BlockStatus, RoutineBlockType } from '../types/routine';
import { useInsightsStore } from './insightsStore';
import { useStreakStore } from './streakStore';
import { useMissionsStore } from './missionsStore';
import { useHabitStore } from './habitStore';
import { useAutomationStore } from './useAutomationStore';

interface RoutineStore {
  blocks: RoutineBlock[];
  loading: boolean;
  activeHabitPrompt: { blockTitle: string; habitId: string; habitTitle: string } | null;
  loadBlocks: (date?: string) => Promise<void>;
  addBlock: (block: Omit<RoutineBlock, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateBlock: (id: string, updates: Partial<RoutineBlock>) => Promise<void>;
  updateBlockStatus: (id: string, status: BlockStatus) => Promise<void>;
  deleteBlock: (id: string) => Promise<void>;
  setActiveHabitPrompt: (prompt: { blockTitle: string; habitId: string; habitTitle: string } | null) => void;
}

export const useRoutineStore = create<RoutineStore>((set, get) => ({
  blocks: [],
  loading: false,
  activeHabitPrompt: null,

  loadBlocks: async (date?: string) => {
    set({ loading: true });
    const targetDate = date || getToday();
    const blocks = await db.routineBlocks
      .where('date')
      .equals(targetDate)
      .toArray();
    set({ blocks, loading: false });
  },

  addBlock: async (blockData) => {
    const now = Date.now();
    const block: RoutineBlock = {
      ...blockData,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    await db.routineBlocks.add(block);
    const { blocks } = get();
    if (block.date === getToday()) {
      set({ blocks: [...blocks, block] });
    }
  },

  updateBlock: async (id, updates) => {
    await db.routineBlocks.update(id, { ...updates, updatedAt: Date.now() });
    const { blocks } = get();
    set({
      blocks: blocks.map((b) => (b.id === id ? { ...b, ...updates, updatedAt: Date.now() } : b)),
    });
  },

  updateBlockStatus: async (id, status) => {
    await db.routineBlocks.update(id, { status, updatedAt: Date.now() });
    const { blocks } = get();
    set({
      blocks: blocks.map((b) =>
        b.id === id ? { ...b, status, updatedAt: Date.now() } : b
      ),
    });

    if (status === 'completed') {
      await useInsightsStore.getState().earnXPByEvent('COMPLETE_ROUTINE_BLOCK');
      await useStreakStore.getState().registerActivity('routine');
      await useMissionsStore.getState().incrementMissionProgress('routine', 1);

      // Trigger habit stacking logic
      const block = blocks.find((b) => b.id === id);
      if (block) {
        // Run internal automations
        await useAutomationStore.getState().runAutomationsForEvent({
          type: 'block_completed',
          blockType: block.type,
        });

        // Check for habit stacks
        if (block.linkedHabits && block.linkedHabits.length > 0) {
          const habitStore = useHabitStore.getState();
          for (const link of block.linkedHabits) {
            if (link.triggerType === 'on_block_completed') {
              const habit = habitStore.habits.find((h) => h.id === link.habitId);
              if (habit) {
                const isCompletedToday = habitStore.todayLogs.some(
                  (log) => log.habitId === link.habitId && log.completed
                );
                if (!isCompletedToday) {
                  set({
                    activeHabitPrompt: {
                      blockTitle: block.title,
                      habitId: link.habitId,
                      habitTitle: habit.title,
                    },
                  });
                  break; // show one prompt at a time
                }
              }
            }
          }
        }
      }
    }
  },

  deleteBlock: async (id) => {
    await db.routineBlocks.delete(id);
    const { blocks } = get();
    set({ blocks: blocks.filter((b) => b.id !== id) });
  },

  setActiveHabitPrompt: (prompt) => {
    set({ activeHabitPrompt: prompt });
  },
}));

