export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'pending' | 'completed' | 'postponed' | 'cancelled';

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string;
  dueTime?: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
  linkedBlockId?: string;
}

export const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string; emoji: string }> = {
  low: { label: 'Baixa', color: '#636e72', emoji: 'Circle' },
  medium: { label: 'Média', color: '#fdcb6e', emoji: 'AlertCircle' },
  high: { label: 'Alta', color: '#e17055', emoji: 'AlertTriangle' },
  urgent: { label: 'Urgente', color: '#d63031', emoji: 'AlertOctagon' },
};
