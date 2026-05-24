export type HabitFrequency = 'daily' | 'weekly' | 'custom';

export interface Habit {
  id: string;
  title: string;
  description?: string;
  frequency: HabitFrequency;
  daysOfWeek: number[];
  targetCount: number;
  currentStreak: number;
  bestStreak: number;
  weeklyTarget?: number; // Para frequência flexível, ex: 3 vezes por semana
  color?: string;
  icon?: string;
  createdAt: number;
  updatedAt: number;
  lifeAreaId?: string;
  projectId?: string;
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  completed: boolean;
  count: number;
  completedAt?: number;
}
