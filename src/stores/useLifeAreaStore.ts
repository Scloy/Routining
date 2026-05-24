import { create } from 'zustand';
import { db } from '../database/db';
import { generateId } from '../utils/id';
import type { LifeArea, Project } from '../types/lifeArea';
import { DEFAULT_LIFE_AREAS } from '../types/lifeArea';

interface LifeAreaStore {
  areas: LifeArea[];
  projects: Project[];
  loading: boolean;
  loadAreas: () => Promise<void>;
  loadProjects: () => Promise<void>;
  addArea: (data: Omit<LifeArea, 'id' | 'createdAt'>) => Promise<void>;
  updateArea: (id: string, updates: Partial<LifeArea>) => Promise<void>;
  deleteArea: (id: string) => Promise<void>;
  addProject: (data: Omit<Project, 'id' | 'createdAt'>) => Promise<void>;
  updateProject: (id: string, updates: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  seedDefaults: () => Promise<void>;
  getAreaById: (id: string) => LifeArea | undefined;
  getProjectsByArea: (areaId: string) => Project[];
  getActiveProjects: () => Project[];
}

export const useLifeAreaStore = create<LifeAreaStore>((set, get) => ({
  areas: [],
  projects: [],
  loading: false,

  loadAreas: async () => {
    set({ loading: true });
    const areas = await db.lifeAreas.toArray();
    set({ areas, loading: false });
  },

  loadProjects: async () => {
    const projects = await db.projects.toArray();
    set({ projects });
  },

  addArea: async (data) => {
    const area: LifeArea = {
      ...data,
      id: generateId(),
      createdAt: Date.now(),
    };
    await db.lifeAreas.add(area);
    set({ areas: [...get().areas, area] });
  },

  updateArea: async (id, updates) => {
    await db.lifeAreas.update(id, updates);
    set({
      areas: get().areas.map((a) => (a.id === id ? { ...a, ...updates } : a)),
    });
  },

  deleteArea: async (id) => {
    await db.lifeAreas.delete(id);
    // Also delete associated projects
    const projectsToDelete = get().projects.filter((p) => p.lifeAreaId === id);
    for (const p of projectsToDelete) {
      await db.projects.delete(p.id);
    }
    set({
      areas: get().areas.filter((a) => a.id !== id),
      projects: get().projects.filter((p) => p.lifeAreaId !== id),
    });
  },

  addProject: async (data) => {
    const project: Project = {
      ...data,
      id: generateId(),
      createdAt: Date.now(),
    };
    await db.projects.add(project);
    set({ projects: [...get().projects, project] });
  },

  updateProject: async (id, updates) => {
    await db.projects.update(id, updates);
    set({
      projects: get().projects.map((p) =>
        p.id === id ? { ...p, ...updates } : p
      ),
    });
  },

  deleteProject: async (id) => {
    await db.projects.delete(id);
    set({ projects: get().projects.filter((p) => p.id !== id) });
  },

  seedDefaults: async () => {
    const existing = await db.lifeAreas.count();
    if (existing === 0) {
      for (const area of DEFAULT_LIFE_AREAS) {
        const newArea: LifeArea = {
          ...area,
          id: generateId(),
          createdAt: Date.now(),
        };
        await db.lifeAreas.add(newArea);
      }
    }
    await get().loadAreas();
  },

  getAreaById: (id) => get().areas.find((a) => a.id === id),

  getProjectsByArea: (areaId) =>
    get().projects.filter((p) => p.lifeAreaId === areaId),

  getActiveProjects: () => get().projects.filter((p) => p.active),
}));
