import Dexie, { type Table } from 'dexie';
import type { RoutineBlock } from '../types/routine';
import type { Task } from '../types/task';
import type { Habit, HabitLog } from '../types/habit';
import type { FocusSession } from '../types/focus';
import type { DailyCheckIn } from '../types/report';
import type { AppSettings } from '../types/settings';
import type { Mission } from '../types/mission';
import type { Goal } from '../types/goal';
import type { AutomationRule } from '../types/automation';
import type { LifeArea, Project } from '../types/lifeArea';
import type { RoutineBuild, RoutineBuildBlock } from '../types/routineBuild';

export class RoutineFlowDB extends Dexie {
  routineBlocks!: Table<RoutineBlock>;
  tasks!: Table<Task>;
  habits!: Table<Habit>;
  habitLogs!: Table<HabitLog>;
  focusSessions!: Table<FocusSession>;
  dailyCheckIns!: Table<DailyCheckIn>;
  settings!: Table<AppSettings>;
  weeklyMissions!: Table<Mission>;
  goals!: Table<Goal>;
  automations!: Table<AutomationRule>;
  lifeAreas!: Table<LifeArea>;
  projects!: Table<Project>;
  routineBuilds!: Table<RoutineBuild>;
  routineBuildBlocks!: Table<RoutineBuildBlock>;

  constructor() {
    super('RoutineFlowDB');
    this.version(1).stores({
      routineBlocks: 'id, date, startTime, status, [date+startTime]',
      tasks: 'id, status, dueDate, priority',
      habits: 'id, frequency',
      habitLogs: 'id, habitId, date, [habitId+date]',
      focusSessions: 'id, status, startedAt',
      dailyCheckIns: 'id, date',
      settings: 'id',
    });
    this.version(2).stores({
      routineBlocks: 'id, date, startTime, status, [date+startTime]',
      tasks: 'id, status, dueDate, priority',
      habits: 'id, frequency',
      habitLogs: 'id, habitId, date, [habitId+date]',
      focusSessions: 'id, status, startedAt',
      dailyCheckIns: 'id, date',
      settings: 'id',
      weeklyMissions: 'id, type, completed',
    });
    this.version(3).stores({
      routineBlocks: 'id, date, startTime, status, [date+startTime]',
      tasks: 'id, status, dueDate, priority',
      habits: 'id, frequency',
      habitLogs: 'id, habitId, date, [habitId+date]',
      focusSessions: 'id, status, startedAt',
      dailyCheckIns: 'id, date',
      settings: 'id',
      weeklyMissions: 'id, type, completed',
      goals: 'id, type, period, status',
      automations: 'id, enabled',
    });
    this.version(4).stores({
      routineBlocks: 'id, date, startTime, status, [date+startTime]',
      tasks: 'id, status, dueDate, priority',
      habits: 'id, frequency',
      habitLogs: 'id, habitId, date, [habitId+date]',
      focusSessions: 'id, status, startedAt',
      dailyCheckIns: 'id, date',
      settings: 'id',
      weeklyMissions: 'id, type, completed',
      goals: 'id, type, period, status',
      automations: 'id, enabled',
      lifeAreas: 'id, name',
      projects: 'id, lifeAreaId, active',
      routineBuilds: 'id, active',
      routineBuildBlocks: 'id, buildId',
    });
    this.version(5).stores({
      routineBlocks: 'id, date, startTime, status, [date+startTime]',
      tasks: 'id, status, dueDate, priority',
      habits: 'id, frequency',
      habitLogs: 'id, habitId, date, [habitId+date]',
      focusSessions: 'id, status, startedAt',
      dailyCheckIns: 'id, date',
      settings: 'id',
      weeklyMissions: 'id, type, completed',
      goals: 'id, type, period, status',
      automations: 'id, enabled',
      lifeAreas: 'id, name',
      projects: 'id, lifeAreaId, active',
      routineBuilds: 'id, active',
      routineBuildBlocks: 'id, buildId',
    });
  }
}

export const db = new RoutineFlowDB();

