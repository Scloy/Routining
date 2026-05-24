import { useState, useEffect, useCallback } from 'react';
import { db } from '../database/db';
import { generateRoutineSuggestions, type RoutineSuggestion } from '../utils/routineAssistant';
import { useRoutineStore } from '../stores/routineStore';
import { formatDate } from '../utils/time';

export function useRoutineAssistant() {
  const [suggestions, setSuggestions] = useState<RoutineSuggestion[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const updateBlock = useRoutineStore((s) => s.updateBlock);

  const loadSuggestions = useCallback(async () => {
    setLoading(true);
    try {
      // Get last 30 days of blocks
      const today = new Date();
      const thirtyDaysAgo = new Date(today);
      thirtyDaysAgo.setDate(today.getDate() - 30);
      const minDate = formatDate(thirtyDaysAgo);

      const historyBlocks = await db.routineBlocks
        .where('date')
        .aboveOrEqual(minDate)
        .toArray();

      const mappedHistory = historyBlocks.map((b) => ({
        title: b.title,
        startTime: b.startTime,
        endTime: b.endTime,
        type: b.type,
        status: b.status,
        date: b.date,
        id: b.id,
      }));

      const generated = generateRoutineSuggestions(mappedHistory);
      setSuggestions(generated);
    } catch (err) {
      console.error('Error generating routine suggestions:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSuggestions();
  }, [loadSuggestions]);

  const applySuggestion = useCallback(
    async (suggestion: RoutineSuggestion) => {
      try {
        if (suggestion.type === 'change_block_time' && suggestion.proposedChange.startTime) {
          await updateBlock(suggestion.blockId, {
            startTime: suggestion.proposedChange.startTime,
            endTime: suggestion.proposedChange.endTime,
          });
        }
        // Mark as applied (remove from list)
        setSuggestions((prev) => prev.filter((s) => s.id !== suggestion.id));
      } catch (err) {
        console.error('Error applying suggestion:', err);
      }
    },
    [updateBlock]
  );

  const dismissSuggestion = useCallback((id: string) => {
    setDismissed((prev) => new Set(prev).add(id));
    setSuggestions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const visibleSuggestions = suggestions.filter((s) => !dismissed.has(s.id));

  return {
    suggestions: visibleSuggestions,
    loading,
    applySuggestion,
    dismissSuggestion,
    refreshSuggestions: loadSuggestions,
  };
}
