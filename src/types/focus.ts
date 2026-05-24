export type FocusType = 'pomodoro' | 'deep' | 'quick' | 'short_break' | 'long_break';
export type FocusStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface FocusSession {
  id: string;
  title?: string;
  duration: number;
  elapsed: number;
  type: FocusType;
  status: FocusStatus;
  startedAt: number;
  completedAt?: number;
  linkedTaskId?: string;
  linkedBlockId?: string;
  distractionCount?: number;
}

export const FOCUS_TYPE_CONFIG: Record<FocusType, { label: string; emoji: string; defaultMinutes: number }> = {
  pomodoro: { label: 'Pomodoro', emoji: 'Flame', defaultMinutes: 25 },
  deep: { label: 'Foco Profundo', emoji: 'Brain', defaultMinutes: 90 },
  quick: { label: 'Rápido', emoji: 'Zap', defaultMinutes: 15 },
  short_break: { label: 'Pausa Curta', emoji: 'Coffee', defaultMinutes: 5 },
  long_break: { label: 'Pausa Longa', emoji: 'Compass', defaultMinutes: 15 },
};

