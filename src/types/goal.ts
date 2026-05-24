export type GoalType = 'focus_minutes' | 'completed_blocks' | 'completed_habits';
export type GoalPeriod = 'monthly' | 'quarterly';
export type GoalStatus = 'active' | 'completed' | 'failed';

export interface Goal {
  id: string;
  type: GoalType;
  period: GoalPeriod;
  targetValue: number;
  startDate: string; // ISO date string (YYYY-MM-DD)
  endDate: string;   // ISO date string (YYYY-MM-DD)
  status: GoalStatus;
}
