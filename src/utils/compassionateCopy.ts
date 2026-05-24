/**
 * Compassionate micro-copy for streak and activity feedback.
 * Returns warm, encouraging messages in Portuguese instead of cold failure stats.
 */

interface StreakContext {
  currentStreak: number;
  longestStreak: number;
  missedDays: number;
  lightWeekActive: boolean;
}

/**
 * Returns a compassionate message based on streak state.
 */
export function getStreakMessage(ctx: StreakContext): string {
  const { currentStreak, longestStreak, missedDays, lightWeekActive } = ctx;

  if (lightWeekActive) {
    return 'Semana leve ativa — foque no essencial e cuide de si. Sem pressão.';
  }

  if (currentStreak === 0 && missedDays >= 3) {
    return 'Sua semana foi mais leve. Vamos retomar devagar — cada passo conta.';
  }

  if (currentStreak === 0 && missedDays > 0) {
    return 'Todo mundo precisa de uma pausa. Quando estiver pronto, estamos aqui.';
  }

  if (currentStreak === 1) {
    return 'Primeiro passo dado! O mais difícil já passou. Continue assim.';
  }

  if (currentStreak > 0 && currentStreak < 5) {
    return `${currentStreak} dias de sequência — você está construindo algo forte!`;
  }

  if (currentStreak >= 5 && currentStreak < 15) {
    return `${currentStreak} dias seguidos! Sua consistência está impressionante.`;
  }

  if (currentStreak >= 15 && currentStreak < 30) {
    return `${currentStreak} dias de ofensiva! Você está em uma fase incrível.`;
  }

  if (currentStreak >= 30) {
    return `${currentStreak} dias! Isso é dedicação de verdade. Orgulhe-se!`;
  }

  if (missedDays > 0 && currentStreak > 0) {
    return `Você manteve ${currentStreak} dias de sequência — isso continua contando. Vamos reconstruir a partir daqui.`;
  }

  return `${currentStreak} dias de sequência. Continue assim!`;
}

/**
 * Analyzes the last 7 days of activity and determines if a "light week" should be suggested.
 * Returns true if 5+ of the last 7 days had no activity while the user previously had a high streak.
 */
export function shouldSuggestLightWeek(
  activityHistory: Record<string, boolean>,
  currentStreak: number,
  longestStreak: number
): boolean {
  const days = Object.values(activityHistory);
  if (days.length < 7) return false;

  const inactiveDays = days.filter((active) => !active).length;

  // Suggest light week if:
  // - 5+ inactive days in the last 7
  // - User previously had a decent streak (at least 5 days)
  // - Current streak is now 0 or very low
  return inactiveDays >= 5 && longestStreak >= 5 && currentStreak <= 1;
}

/**
 * Returns a structured light week suggestion message.
 */
export function getLightWeekMessage(): {
  title: string;
  description: string;
  icon: string;
} {
  return {
    title: 'Semana Leve Sugerida',
    description:
      'Percebemos que os últimos dias foram mais difíceis. Que tal uma semana leve? Vamos reduzir as metas e focar só no essencial, sem pressão.',
    icon: 'Sprout',
  };
}
