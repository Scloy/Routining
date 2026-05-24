export type XPEvent = 'COMPLETE_TASK' | 'COMPLETE_HABIT' | 'COMPLETE_ROUTINE_BLOCK' | 'FOCUS_SESSION_MINUTE';

export const XP_VALUES: Record<XPEvent, number> = {
  COMPLETE_TASK: 15,
  COMPLETE_HABIT: 20,
  COMPLETE_ROUTINE_BLOCK: 10,
  FOCUS_SESSION_MINUTE: 1, // 1 XP per minute of focus
};

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  conditionType: 'tasks' | 'habits' | 'focus' | 'level' | 'streak';
  targetCount: number;
  xpReward: number;
  unlockedAt?: number;
}

export const XP_FOR_LEVEL = (level: number): number => {
  // Simple scaling level system: Level 1 -> 0 XP, Level 2 -> 100 XP, Level 3 -> 250 XP, etc.
  if (level <= 1) return 100;
  return Math.round(100 * Math.pow(1.5, level - 1));
};

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_steps',
    title: 'Primeiros Passos',
    description: 'Complete sua primeira tarefa',
    icon: 'Target',
    conditionType: 'tasks',
    targetCount: 1,
    xpReward: 50,
  },
  {
    id: 'task_master',
    title: 'Mestre das Tarefas',
    description: 'Complete 10 tarefas no aplicativo',
    icon: 'Trophy',
    conditionType: 'tasks',
    targetCount: 10,
    xpReward: 150,
  },
  {
    id: 'habit_builder',
    title: 'Criador de Hábitos',
    description: 'Complete hábitos 5 vezes',
    icon: 'Sprout',
    conditionType: 'habits',
    targetCount: 5,
    xpReward: 100,
  },
  {
    id: 'deep_focus',
    title: 'Foco Inabalável',
    description: 'Complete 60 minutos de foco',
    icon: 'Brain',
    conditionType: 'focus',
    targetCount: 60,
    xpReward: 120,
  },
  {
    id: 'level_five',
    title: 'Evolução Constante',
    description: 'Alcance o nível 5',
    icon: 'Sparkles',
    conditionType: 'level',
    targetCount: 5,
    xpReward: 200,
  },
  {
    id: 'streak_three',
    title: 'Ritmo Inicial',
    description: 'Mantenha uma ofensiva de 3 dias',
    icon: 'Zap',
    conditionType: 'streak',
    targetCount: 3,
    xpReward: 80,
  },
  {
    id: 'streak_seven',
    title: 'Imbatível',
    description: 'Mantenha uma ofensiva de 7 dias (Streak de 7 dias)',
    icon: 'Flame',
    conditionType: 'streak',
    targetCount: 7,
    xpReward: 150,
  },
];
