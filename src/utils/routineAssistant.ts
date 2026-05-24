import type { RoutineBlock } from '../types/routine';
import { parseTimeToMinutes } from './time';

export interface RoutineSuggestion {
  id: string;
  type:
    | 'change_block_time'
    | 'reduce_block_duration'
    | 'change_block_days'
    | 'deactivate_block'
    | 'boost_successful_block';
  blockTitle: string;
  blockId: string;
  proposedChange: Record<string, any>;
  reason: string;
  impact: 'high' | 'medium' | 'low';
}

interface BlockHistoryRecord {
  title: string;
  startTime: string;
  endTime: string;
  type: string;
  status: string;
  date: string;
  id: string;
}

/**
 * Analyzes routine block history and generates intelligent adjustment suggestions.
 */
export function generateRoutineSuggestions(
  historyBlocks: BlockHistoryRecord[]
): RoutineSuggestion[] {
  const suggestions: RoutineSuggestion[] = [];

  if (historyBlocks.length < 3) return suggestions;

  // Group blocks by title (recurring blocks)
  const blocksByTitle = new Map<string, BlockHistoryRecord[]>();
  for (const block of historyBlocks) {
    const existing = blocksByTitle.get(block.title) || [];
    existing.push(block);
    blocksByTitle.set(block.title, existing);
  }

  let suggestionIndex = 0;

  for (const [title, records] of blocksByTitle) {
    if (records.length < 3) continue;

    const total = records.length;
    const completed = records.filter((r) => r.status === 'completed').length;
    const skipped = records.filter((r) => r.status === 'skipped').length;
    const missed = records.filter((r) => r.status === 'missed').length;
    const postponed = records.filter((r) => r.status === 'postponed').length;
    const failed = skipped + missed + postponed;
    const completionRate = total > 0 ? completed / total : 0;
    const failureRate = total > 0 ? failed / total : 0;
    const lastRecord = records[records.length - 1];

    // 1. Frequently skipped/missed → suggest time change
    if (failureRate >= 0.6 && total >= 5) {
      const startMin = parseTimeToMinutes(lastRecord.startTime);
      // Suggest moving to evening if currently morning, or vice versa
      const suggestedHour = startMin < 720 ? 19 : 8;
      const suggestedTime = `${String(suggestedHour).padStart(2, '0')}:00`;
      const duration = parseTimeToMinutes(lastRecord.endTime) - startMin;
      const suggestedEnd = `${String(suggestedHour + Math.floor(duration / 60)).padStart(2, '0')}:${String(duration % 60).padStart(2, '0')}`;

      suggestions.push({
        id: `suggestion_${suggestionIndex++}`,
        type: 'change_block_time',
        blockTitle: title,
        blockId: lastRecord.id,
        proposedChange: { startTime: suggestedTime, endTime: suggestedEnd },
        reason: `Você completou "${title}" apenas ${Math.round(completionRate * 100)}% das vezes às ${lastRecord.startTime}. Que tal mover para ${suggestedTime}, quando sua taxa de conclusão pode ser maior?`,
        impact: 'high',
      });
    }

    // 2. Block too long and often incomplete → suggest reducing duration
    const avgDuration = records.reduce((sum, r) => {
      return sum + (parseTimeToMinutes(r.endTime) - parseTimeToMinutes(r.startTime));
    }, 0) / records.length;

    if (avgDuration > 90 && failureRate >= 0.4) {
      const reducedDuration = Math.max(30, Math.floor(avgDuration * 0.6));
      suggestions.push({
        id: `suggestion_${suggestionIndex++}`,
        type: 'reduce_block_duration',
        blockTitle: title,
        blockId: lastRecord.id,
        proposedChange: { durationMinutes: reducedDuration },
        reason: `O bloco "${title}" dura ${Math.round(avgDuration)} minutos e tem ${Math.round(failureRate * 100)}% de falhas. Reduzir para ~${reducedDuration} min pode ajudar a mantê-lo consistente.`,
        impact: 'medium',
      });
    }

    // 3. Always completed → suggest boosting
    if (completionRate >= 0.9 && total >= 7) {
      suggestions.push({
        id: `suggestion_${suggestionIndex++}`,
        type: 'boost_successful_block',
        blockTitle: title,
        blockId: lastRecord.id,
        proposedChange: {},
        reason: `Parabéns! Você completa "${title}" em ${Math.round(completionRate * 100)}% das vezes. Considere aumentar a duração ou intensidade para aproveitar esse momentum! 🚀`,
        impact: 'low',
      });
    }

    // 4. Very low completion → suggest deactivation
    if (completionRate <= 0.15 && total >= 5) {
      suggestions.push({
        id: `suggestion_${suggestionIndex++}`,
        type: 'deactivate_block',
        blockTitle: title,
        blockId: lastRecord.id,
        proposedChange: {},
        reason: `"${title}" foi concluído apenas ${Math.round(completionRate * 100)}% das vezes nos últimos ${total} dias. Talvez seja melhor pausá-lo e retomá-lo quando fizer mais sentido na sua rotina.`,
        impact: 'high',
      });
    }
  }

  // Sort by impact priority
  const impactOrder = { high: 0, medium: 1, low: 2 };
  suggestions.sort((a, b) => impactOrder[a.impact] - impactOrder[b.impact]);

  return suggestions.slice(0, 5); // Max 5 suggestions
}
