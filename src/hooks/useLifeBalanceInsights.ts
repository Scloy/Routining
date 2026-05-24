import { useMemo } from 'react';
import type { RoutineBlock } from '../types/routine';
import type { LifeArea } from '../types/lifeArea';
import { parseTimeToMinutes } from '../utils/time';

export interface AreaBalance {
  areaId: string;
  areaName: string;
  areaColor: string;
  areaIcon: string;
  totalMinutes: number;
  completedBlocks: number;
  totalBlocks: number;
  percentage: number;
}

export interface LifeBalanceData {
  areaBalances: AreaBalance[];
  totalMinutes: number;
  neglectedAreas: AreaBalance[];
  topArea: AreaBalance | null;
}

export function useLifeBalanceInsights(
  blocks: RoutineBlock[],
  areas: LifeArea[]
): LifeBalanceData {
  return useMemo(() => {
    if (areas.length === 0) {
      return { areaBalances: [], totalMinutes: 0, neglectedAreas: [], topArea: null };
    }

    const areaMap = new Map<string, AreaBalance>();

    // Initialize all areas
    for (const area of areas) {
      areaMap.set(area.id, {
        areaId: area.id,
        areaName: area.name,
        areaColor: area.color || '#636e72',
        areaIcon: area.icon || 'Pin',
        totalMinutes: 0,
        completedBlocks: 0,
        totalBlocks: 0,
        percentage: 0,
      });
    }

    // Also track "Sem área" for blocks without an area
    const noAreaKey = '__no_area__';
    areaMap.set(noAreaKey, {
      areaId: noAreaKey,
      areaName: 'Sem área',
      areaColor: '#636e72',
      areaIcon: 'Pin',
      totalMinutes: 0,
      completedBlocks: 0,
      totalBlocks: 0,
      percentage: 0,
    });

    // Aggregate blocks
    for (const block of blocks) {
      const key = block.lifeAreaId || noAreaKey;
      const entry = areaMap.get(key);
      if (!entry) continue;

      const start = parseTimeToMinutes(block.startTime);
      const end = parseTimeToMinutes(block.endTime);
      const duration = Math.max(0, end - start);

      entry.totalMinutes += duration;
      entry.totalBlocks += 1;
      if (block.status === 'completed') {
        entry.completedBlocks += 1;
      }
    }

    let totalMinutes = 0;
    for (const entry of areaMap.values()) {
      totalMinutes += entry.totalMinutes;
    }

    // Calculate percentages
    for (const entry of areaMap.values()) {
      entry.percentage = totalMinutes > 0
        ? Math.round((entry.totalMinutes / totalMinutes) * 100)
        : 0;
    }

    const areaBalances = Array.from(areaMap.values())
      .filter((a) => a.totalBlocks > 0 || a.areaId !== noAreaKey)
      .sort((a, b) => b.totalMinutes - a.totalMinutes);

    // Neglected = areas with 0 blocks that have an actual areaId
    const neglectedAreas = areaBalances.filter(
      (a) => a.totalBlocks === 0 && a.areaId !== noAreaKey
    );

    const topArea = areaBalances.length > 0 ? areaBalances[0] : null;

    return { areaBalances, totalMinutes, neglectedAreas, topArea };
  }, [blocks, areas]);
}
