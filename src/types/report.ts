export interface DailyCheckIn {
  id: string;
  date: string;
  mood: 1 | 2 | 3 | 4 | 5;
  energy: 1 | 2 | 3 | 4 | 5;
  notes?: string;
  completedBlocks: number;
  totalBlocks: number;
  createdAt: number;
}

export interface WeeklyReport {
  weekStart: string;
  weekEnd: string;
  totalBlocks: number;
  completedBlocks: number;
  missedBlocks: number;
  skippedBlocks: number;
  completionRate: number;
  totalFocusMinutes: number;
  habitsCompleted: number;
  habitsTotal: number;
  tasksCompleted: number;
  bestDay: string;
  worstDay: string;
}
