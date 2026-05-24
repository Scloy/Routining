import { create } from 'zustand';
import { db } from '../database/db';
import { generateId } from '../utils/id';
import { getToday } from '../utils/time';
import type { RoutineBuild, RoutineBuildBlock, BuildComparison } from '../types/routineBuild';

interface RoutineBuildStore {
  builds: RoutineBuild[];
  loading: boolean;
  loadBuilds: () => Promise<void>;
  createBuildFromCurrent: (name: string, description?: string) => Promise<void>;
  activateBuild: (id: string) => Promise<void>;
  deactivateBuild: (id: string) => Promise<void>;
  cloneBuild: (id: string, newName: string) => Promise<void>;
  deleteBuild: (id: string) => Promise<void>;
  getActiveBuild: () => RoutineBuild | undefined;
  getBuildBlocks: (buildId: string) => Promise<RoutineBuildBlock[]>;
  compareTwoBuilds: (buildAId: string, buildBId: string) => Promise<BuildComparison[]>;
}

export const useRoutineBuildStore = create<RoutineBuildStore>((set, get) => ({
  builds: [],
  loading: false,

  loadBuilds: async () => {
    set({ loading: true });
    const builds = await db.routineBuilds.toArray();
    set({ builds, loading: false });
  },

  createBuildFromCurrent: async (name, description) => {
    const today = getToday();
    const currentBlocks = await db.routineBlocks
      .where('date')
      .equals(today)
      .toArray();

    const buildId = generateId();
    const build: RoutineBuild = {
      id: buildId,
      name,
      description,
      active: false,
      createdAt: today,
    };

    await db.routineBuilds.add(build);

    // Snapshot current blocks as build blocks
    for (const block of currentBlocks) {
      const buildBlock: RoutineBuildBlock = {
        id: generateId(),
        buildId,
        blockTemplate: {
          title: block.title,
          startTime: block.startTime,
          endTime: block.endTime,
          type: block.type,
          note: block.note,
          dayOfWeek: block.dayOfWeek,
          color: block.color,
          lifeAreaId: block.lifeAreaId,
          projectId: block.projectId,
        },
      };
      await db.routineBuildBlocks.add(buildBlock);
    }

    set({ builds: [...get().builds, build] });
  },

  activateBuild: async (id) => {
    // Deactivate all others first
    const { builds } = get();
    for (const build of builds) {
      if (build.active) {
        await db.routineBuilds.update(build.id, { active: false });
      }
    }
    await db.routineBuilds.update(id, { active: true });
    set({
      builds: builds.map((b) => ({
        ...b,
        active: b.id === id,
      })),
    });
  },

  deactivateBuild: async (id) => {
    await db.routineBuilds.update(id, { active: false });
    set({
      builds: get().builds.map((b) =>
        b.id === id ? { ...b, active: false } : b
      ),
    });
  },

  cloneBuild: async (id, newName) => {
    const original = get().builds.find((b) => b.id === id);
    if (!original) return;

    const newBuildId = generateId();
    const cloned: RoutineBuild = {
      id: newBuildId,
      name: newName,
      description: original.description,
      active: false,
      createdAt: getToday(),
    };

    await db.routineBuilds.add(cloned);

    // Clone all build blocks
    const originalBlocks = await db.routineBuildBlocks
      .where('buildId')
      .equals(id)
      .toArray();

    for (const block of originalBlocks) {
      await db.routineBuildBlocks.add({
        id: generateId(),
        buildId: newBuildId,
        blockTemplate: { ...block.blockTemplate },
      });
    }

    set({ builds: [...get().builds, cloned] });
  },

  deleteBuild: async (id) => {
    await db.routineBuilds.delete(id);
    // Delete associated build blocks
    const blocks = await db.routineBuildBlocks
      .where('buildId')
      .equals(id)
      .toArray();
    for (const block of blocks) {
      await db.routineBuildBlocks.delete(block.id);
    }
    set({ builds: get().builds.filter((b) => b.id !== id) });
  },

  getActiveBuild: () => get().builds.find((b) => b.active),

  getBuildBlocks: async (buildId) => {
    return db.routineBuildBlocks.where('buildId').equals(buildId).toArray();
  },

  compareTwoBuilds: async (buildAId, buildBId) => {
    // Get blocks associated with each build's creation date
    const buildA = get().builds.find((b) => b.id === buildAId);
    const buildB = get().builds.find((b) => b.id === buildBId);
    if (!buildA || !buildB) return [];

    const blocksA = await db.routineBuildBlocks.where('buildId').equals(buildAId).toArray();
    const blocksB = await db.routineBuildBlocks.where('buildId').equals(buildBId).toArray();

    // Calculate total planned minutes for each build
    const calcMinutes = (blocks: RoutineBuildBlock[]): number => {
      return blocks.reduce((sum, b) => {
        const [sh, sm] = b.blockTemplate.startTime.split(':').map(Number);
        const [eh, em] = b.blockTemplate.endTime.split(':').map(Number);
        return sum + (eh * 60 + em) - (sh * 60 + sm);
      }, 0);
    };

    const minutesA = calcMinutes(blocksA);
    const minutesB = calcMinutes(blocksB);

    const comparisons: BuildComparison[] = [
      {
        buildAId,
        buildBId,
        metric: 'focusMinutes',
        buildAValue: minutesA,
        buildBValue: minutesB,
        delta: minutesB - minutesA,
      },
      {
        buildAId,
        buildBId,
        metric: 'completedBlocks',
        buildAValue: blocksA.length,
        buildBValue: blocksB.length,
        delta: blocksB.length - blocksA.length,
      },
    ];

    return comparisons;
  },
}));
