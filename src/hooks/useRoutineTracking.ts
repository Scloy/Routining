import { useMemo } from 'react';
import type { RoutineBlock } from '../types/routine';
import { parseTimeToMinutes, formatRemainingTime } from '../utils/time';

export interface TrackingState {
  currentBlock: (RoutineBlock & { isToleranceWindow?: boolean }) | null;
  nextBlock: RoutineBlock | null;
  remainingBlocks: RoutineBlock[];
  pastBlocks: RoutineBlock[];
  dayProgress: number;
  completedCount: number;
  totalCount: number;
  currentRemaining: string;
}

/**
 * Hook core de tracking: calcula a tarefa atual, próxima e restante
 * com base no horário atual e nos blocos do dia.
 */
export function useRoutineTracking(now: Date, blocks: RoutineBlock[]): TrackingState {
  return useMemo(() => {
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const sorted = [...blocks].sort((a, b) => {
      return parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
    });

    let currentBlock: (RoutineBlock & { isToleranceWindow?: boolean }) | null = null;
    let nextBlock: RoutineBlock | null = null;
    const remainingBlocks: RoutineBlock[] = [];
    const pastBlocks: RoutineBlock[] = [];

    const TOLERANCE_MINUTES = 15;

    for (const block of sorted) {
      const start = parseTimeToMinutes(block.startTime);
      const end = parseTimeToMinutes(block.endTime);
      const endWithTolerance = end + TOLERANCE_MINUTES;

      const isWithinBlock = currentMinutes >= start && currentMinutes < end;
      const isWithinTolerance = currentMinutes >= end && currentMinutes < endWithTolerance && block.status === 'pending';

      if (
        (isWithinBlock || isWithinTolerance) &&
        block.status !== 'completed' &&
        block.status !== 'skipped' &&
        block.status !== 'postponed'
      ) {
        currentBlock = {
          ...block,
          isToleranceWindow: isWithinTolerance,
        };
      } else if (start > currentMinutes) {
        if (!nextBlock) {
          nextBlock = block;
        } else {
          remainingBlocks.push(block);
        }
      } else {
        pastBlocks.push(block);
      }
    }

    // Se não tem bloco ativo mas tem próximo, pegamos o primeiro restante
    if (!nextBlock && remainingBlocks.length > 0) {
      nextBlock = remainingBlocks.shift()!;
    }

    const completedCount = sorted.filter(
      (b) => b.status === 'completed'
    ).length;
    const totalCount = sorted.length;
    const dayProgress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

    // Tempo restante do bloco ativo
    let currentRemaining = '';
    if (currentBlock) {
      const endMin = parseTimeToMinutes(currentBlock.endTime);
      const remaining = endMin - currentMinutes;
      if (currentBlock.isToleranceWindow) {
        // Show negative/overdue time or a message
        const overdue = currentMinutes - endMin;
        currentRemaining = `Atrasado por ${overdue} min (Janela de tolerância)`;
      } else {
        currentRemaining = formatRemainingTime(remaining);
      }
    }

    return {
      currentBlock,
      nextBlock,
      remainingBlocks,
      pastBlocks,
      dayProgress,
      completedCount,
      totalCount,
      currentRemaining,
    };
  }, [now, blocks]);
}

