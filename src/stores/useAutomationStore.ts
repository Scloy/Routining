import { create } from 'zustand';
import { db } from '../database/db';
import { generateId } from '../utils/id';
import type { AutomationRule, AutomationEvent, AutomationAction } from '../types/automation';
import { useHabitStore } from './habitStore';
import { useTaskStore } from './taskStore';

interface AutomationStore {
  rules: AutomationRule[];
  loading: boolean;
  loadRules: () => Promise<void>;
  addRule: (rule: Omit<AutomationRule, 'id'>) => Promise<void>;
  toggleRule: (id: string) => Promise<void>;
  deleteRule: (id: string) => Promise<void>;
  runAutomationsForEvent: (event: AutomationEvent) => Promise<void>;
}

export const useAutomationStore = create<AutomationStore>((set, get) => ({
  rules: [],
  loading: false,

  loadRules: async () => {
    set({ loading: true });
    let rules = await db.automations.toArray();
    if (rules.length === 0) {
      // Seed default template rules (disabled by default)
      const habits = await db.habits.toArray();
      const exercicioHabit = habits.find(h => 
        h.title.toLowerCase().includes('exercit') || 
        h.title.toLowerCase().includes('treino') || 
        h.title.toLowerCase().includes('exercício')
      );
      const lerHabit = habits.find(h => 
        h.title.toLowerCase().includes('ler') || 
        h.title.toLowerCase().includes('estudo') || 
        h.title.toLowerCase().includes('leitura')
      );
      
      const defaultRules: AutomationRule[] = [
        {
          id: 'rule_default_focus',
          name: 'Foco longo ➔ Incrementar leitura',
          event: { type: 'focus_session_completed', minMinutes: 30 },
          action: { type: 'increment_habit', habitId: lerHabit?.id || 'placeholder_ler', amount: 1 },
          enabled: false
        },
        {
          id: 'rule_default_exercise',
          name: 'Bloco de Exercício ➔ Marcar Exercício feito',
          event: { type: 'block_completed', blockType: 'exercise' },
          action: { type: 'complete_habit', habitId: exercicioHabit?.id || 'placeholder_exercicio' },
          enabled: false
        }
      ];

      for (const rule of defaultRules) {
        await db.automations.put(rule);
      }
      rules = await db.automations.toArray();
    }
    set({ rules, loading: false });
  },

  addRule: async (ruleData) => {
    const rule: AutomationRule = {
      ...ruleData,
      id: generateId()
    };
    await db.automations.add(rule);
    const { rules } = get();
    set({ rules: [...rules, rule] });
  },

  toggleRule: async (id) => {
    const { rules } = get();
    const rule = rules.find(r => r.id === id);
    if (rule) {
      const updated = { ...rule, enabled: !rule.enabled };
      await db.automations.update(id, { enabled: updated.enabled });
      set({ rules: rules.map(r => r.id === id ? updated : r) });
    }
  },

  deleteRule: async (id) => {
    await db.automations.delete(id);
    const { rules } = get();
    set({ rules: rules.filter(r => r.id !== id) });
  },

  runAutomationsForEvent: async (event) => {
    let { rules } = get();
    // Lazy load if empty
    if (rules.length === 0) {
      rules = await db.automations.toArray();
      set({ rules });
    }

    const activeRules = rules.filter(r => r.enabled);
    for (const rule of activeRules) {
      let isMatch = false;

      if (rule.event.type === event.type) {
        if (event.type === 'block_completed' && rule.event.type === 'block_completed') {
          isMatch = !rule.event.blockType || rule.event.blockType === event.blockType;
        } else if (event.type === 'focus_session_completed' && rule.event.type === 'focus_session_completed') {
          const minMin = rule.event.minMinutes || 0;
          const actualMin = event.minMinutes || 0;
          isMatch = actualMin >= minMin;
        } else if (event.type === 'habit_completed' && rule.event.type === 'habit_completed') {
          isMatch = !rule.event.habitId || rule.event.habitId === event.habitId;
        }
      }

      if (isMatch) {
        const { action } = rule;
        const habitStore = useHabitStore.getState();
        const taskStore = useTaskStore.getState();

        if (action.type === 'complete_habit') {
          // Pre-check today logs to avoid infinite toggling
          const completedToday = habitStore.todayLogs.some(
            log => log.habitId === action.habitId && log.completed
          );
          if (!completedToday) {
            await habitStore.toggleHabit(action.habitId);
          }
        } else if (action.type === 'increment_habit') {
          await habitStore.incrementHabit(action.habitId);
        } else if (action.type === 'create_task') {
          await taskStore.addTask({
            title: action.title,
            priority: (action.defaultPriority as any) || 'medium',
            status: 'pending',
            tags: ['automação']
          });
        }
      }
    }
  }
}));
