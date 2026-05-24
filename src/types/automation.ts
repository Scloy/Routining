export type AutomationEventType = 'block_completed' | 'focus_session_completed' | 'habit_completed';

export type AutomationEvent =
  | { type: 'block_completed'; blockType?: string }
  | { type: 'focus_session_completed'; minMinutes?: number }
  | { type: 'habit_completed'; habitId?: string };

export type AutomationAction =
  | { type: 'complete_habit'; habitId: string }
  | { type: 'increment_habit'; habitId: string; amount?: number }
  | { type: 'create_task'; title: string; defaultPriority?: string };

export interface AutomationRule {
  id: string;
  name: string;
  event: AutomationEvent;
  action: AutomationAction;
  enabled: boolean;
}
