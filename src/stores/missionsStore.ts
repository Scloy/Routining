import { create } from 'zustand';
import { db } from '../database/db';
import type { Mission } from '../types/mission';
import { MISSION_TEMPLATES } from '../types/mission';
import { useInsightsStore } from './insightsStore';
import { useStreakStore } from './streakStore';

interface MissionsState {
  missions: Mission[];
  loading: boolean;
  loadMissions: () => Promise<void>;
  incrementMissionProgress: (type: 'routine' | 'habit' | 'focus' | 'task', amount: number) => Promise<void>;
  resetWeeklyMissions: (force?: boolean) => Promise<void>;
}

const getWeekIdentifier = (): string => {
  const today = new Date();
  const day = today.getDay();
  // Get Monday of the current week
  const diff = today.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(today.setDate(diff));
  return monday.toISOString().split('T')[0];
};

export const useMissionsStore = create<MissionsState>((set, get) => ({
  missions: [],
  loading: false,

  loadMissions: async () => {
    set({ loading: true });
    
    const weekId = getWeekIdentifier();
    
    // Retrieve missions from DB
    const storedMissions = await db.weeklyMissions.toArray();
    
    // Check if we need to reset/generate weekly missions
    const isNewWeek = storedMissions.length === 0 || storedMissions.some(m => m.weekIdentifier !== weekId);
    
    if (isNewWeek) {
      await get().resetWeeklyMissions();
    } else {
      set({ missions: storedMissions, loading: false });
    }
  },

  resetWeeklyMissions: async (force = false) => {
    set({ loading: true });
    const weekId = getWeekIdentifier();
    
    if (force || (await db.weeklyMissions.count()) === 0 || (await db.weeklyMissions.toArray()).some(m => m.weekIdentifier !== weekId)) {
      // Clear old missions
      await db.weeklyMissions.clear();
      
      const newMissions: Mission[] = [];
      const types: ('routine' | 'habit' | 'focus' | 'task')[] = ['routine', 'habit', 'focus', 'task'];
      
      for (const type of types) {
        const templates = MISSION_TEMPLATES.filter(t => t.type === type);
        if (templates.length > 0) {
          const randomIndex = Math.floor(Math.random() * templates.length);
          const template = templates[randomIndex];
          
          newMissions.push({
            id: `${type}_${weekId}`,
            title: template.title,
            description: template.description,
            type: template.type,
            target: template.target,
            progress: 0,
            period: 'weekly',
            rewardXp: template.rewardXp,
            completed: false,
            weekIdentifier: weekId,
          });
        }
      }
      
      // Save to database
      for (const mission of newMissions) {
        await db.weeklyMissions.put(mission);
      }
      
      set({ missions: newMissions, loading: false });
    } else {
      const storedMissions = await db.weeklyMissions.toArray();
      set({ missions: storedMissions, loading: false });
    }
  },

  incrementMissionProgress: async (type, amount) => {
    const { missions } = get();
    let updated = false;
    
    const updatedMissions = await Promise.all(
      missions.map(async (mission) => {
        if (mission.type === type && !mission.completed) {
          updated = true;
          const newProgress = Math.min(mission.target, mission.progress + amount);
          const completed = newProgress >= mission.target;
          
          const updatedMission = {
            ...mission,
            progress: newProgress,
            completed,
          };
          
          // Save to db
          await db.weeklyMissions.put(updatedMission);
          
          if (completed) {
            // Earn XP
            const insightsStore = useInsightsStore.getState();
            await insightsStore.earnXP(
              mission.rewardXp,
              `Missão Semanal Cumprida: ${mission.title}! +${mission.rewardXp} XP`
            );
            
            // 30% chance to earn a streak shield
            if (Math.random() < 0.3) {
              const streakStore = useStreakStore.getState();
              await streakStore.addShields(1);
              // Earn XP notify message does show, we can also trigger a visual cue
              await insightsStore.earnXP(
                10,
                `Bônus Extra: Você ganhou 1 Escudo de Ofensiva! (+10 XP)`
              );
            }
          }
          
          return updatedMission;
        }
        return mission;
      })
    );
    
    if (updated) {
      set({ missions: updatedMissions });
    }
  },
}));
