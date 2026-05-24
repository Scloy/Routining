export interface Mission {
  id: string;
  title: string;
  description: string;
  type: 'routine' | 'habit' | 'focus' | 'task';
  target: number;
  progress: number;
  period: 'weekly';
  rewardXp: number;
  completed: boolean;
  weekIdentifier: string;
}

export interface MissionTemplate {
  title: string;
  description: string;
  type: 'routine' | 'habit' | 'focus' | 'task';
  target: number;
  rewardXp: number;
}

export const MISSION_TEMPLATES: MissionTemplate[] = [
  {
    title: 'Guerreiro da Rotina',
    description: 'Complete 10 blocos de rotina nesta semana',
    type: 'routine',
    target: 10,
    rewardXp: 150,
  },
  {
    title: 'Mestre dos Hábitos',
    description: 'Complete 12 hábitos nesta semana',
    type: 'habit',
    target: 12,
    rewardXp: 200,
  },
  {
    title: 'Foco Absoluto',
    description: 'Acumule 120 minutos em sessões de foco nesta semana',
    type: 'focus',
    target: 120,
    rewardXp: 250,
  },
  {
    title: 'Exterminador de Tarefas',
    description: 'Complete 8 tarefas nesta semana',
    type: 'task',
    target: 8,
    rewardXp: 150,
  },
  {
    title: 'Rotina Impecável',
    description: 'Complete 5 blocos de rotina nesta semana',
    type: 'routine',
    target: 5,
    rewardXp: 75,
  },
  {
    title: 'Foco Profundo',
    description: 'Acumule 60 minutos em sessões de foco nesta semana',
    type: 'focus',
    target: 60,
    rewardXp: 120,
  },
  {
    title: 'Constância Diária',
    description: 'Complete 6 hábitos nesta semana',
    type: 'habit',
    target: 6,
    rewardXp: 100,
  },
  {
    title: 'Produtividade em Ação',
    description: 'Complete 15 tarefas nesta semana',
    type: 'task',
    target: 15,
    rewardXp: 300,
  },
];
