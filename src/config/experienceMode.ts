import type { AppSettings } from '../types/settings';

export type ExperienceMode = 'corridor' | 'dashboard';

export function isCorridorMode(settings: AppSettings): boolean {
  return (settings as any).experienceMode === 'corridor';
}

export function isDashboardMode(settings: AppSettings): boolean {
  return (settings as any).experienceMode !== 'corridor';
}
