export interface RoutineBuild {
  id: string;
  name: string;
  description?: string;
  active: boolean;
  createdAt: string;
}

export interface RoutineBuildBlock {
  id: string;
  buildId: string;
  blockTemplate: {
    title: string;
    startTime: string;
    endTime: string;
    type: string;
    note?: string;
    dayOfWeek: number[];
    color?: string;
    lifeAreaId?: string;
    projectId?: string;
  };
}

export interface BuildComparison {
  buildAId: string;
  buildBId: string;
  metric: 'focusMinutes' | 'completedBlocks' | 'completedHabits';
  buildAValue: number;
  buildBValue: number;
  delta: number;
}
