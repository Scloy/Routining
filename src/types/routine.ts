export type RoutineBlockType =
  | 'morning'
  | 'work'
  | 'study'
  | 'exercise'
  | 'meal'
  | 'break'
  | 'personal'
  | 'sleep'
  | 'health'
  | 'social'
  | 'other';

export type BlockStatus =
  | 'pending'
  | 'active'
  | 'completed'
  | 'skipped'
  | 'postponed'
  | 'missed';

export interface BlockHabitLink {
  id: string;
  habitId: string;
  triggerType: 'on_block_completed' | 'start_of_block' | 'end_of_block';
}

export interface RoutineBlock {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  type: RoutineBlockType;
  status: BlockStatus;
  note?: string;
  dayOfWeek: number[];
  color?: string;
  date: string;
  createdAt: number;
  updatedAt: number;
  linkedHabits?: BlockHabitLink[];
  lifeAreaId?: string;
  projectId?: string;
  groupId?: string;
}


export interface RoutineTemplate {
  id: string;
  name: string;
  blocks: Omit<RoutineBlock, 'id' | 'date' | 'status' | 'createdAt' | 'updatedAt'>[];
  createdAt: number;
}

export const BLOCK_TYPE_CONFIG: Record<RoutineBlockType, { label: string; emoji: string; color: string }> = {
  morning: { label: 'Manhã', emoji: 'Sunrise', color: '#f39c12' },
  work: { label: 'Trabalho', emoji: 'Briefcase', color: '#3498db' },
  study: { label: 'Estudo', emoji: 'BookOpen', color: '#d4a373' },
  exercise: { label: 'Exercício', emoji: 'Dumbbell', color: '#8b9a6b' },
  meal: { label: 'Refeição', emoji: 'Utensils', color: '#e76f51' },
  break: { label: 'Pausa', emoji: 'Coffee', color: '#c99b6d' },
  personal: { label: 'Pessoal', emoji: 'Target', color: '#b85233' },
  sleep: { label: 'Sono', emoji: 'Moon', color: '#4f5d34' },
  health: { label: 'Saúde', emoji: 'Heart', color: '#7db88e' },
  social: { label: 'Social', emoji: 'Users', color: '#c5d3a5' },
  other: { label: 'Outro', emoji: 'HelpCircle', color: '#9c9489' },
};

export const BLOCK_STATUS_CONFIG: Record<BlockStatus, { label: string; color: string }> = {
  pending: { label: 'Pendente', color: '#8a8279' },
  active: { label: 'Em andamento', color: '#d4a373' },
  completed: { label: 'Concluído', color: '#7db88e' },
  skipped: { label: 'Pulado', color: '#e9c46a' },
  postponed: { label: 'Adiado', color: '#e76f51' },
  missed: { label: 'Perdido', color: '#d62828' },
};
