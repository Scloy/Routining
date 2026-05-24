export interface LifeArea {
  id: string;
  name: string;
  color?: string;
  icon?: string;
  createdAt: number;
}

export interface Project {
  id: string;
  lifeAreaId: string;
  name: string;
  description?: string;
  active: boolean;
  createdAt: number;
}

export const DEFAULT_LIFE_AREAS: Omit<LifeArea, 'id' | 'createdAt'>[] = [
  { name: 'Saúde', color: '#7db88e', icon: 'Heart' },
  { name: 'Estudo', color: '#d4a373', icon: 'BookOpen' },
  { name: 'Trabalho', color: '#a67c52', icon: 'Briefcase' },
  { name: 'Pessoal', color: '#e76f51', icon: 'Target' },
  { name: 'Social', color: '#8b9a6b', icon: 'Users' },
  { name: 'Finanças', color: '#e9c46a', icon: 'Coins' },
];
