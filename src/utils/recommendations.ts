import type { RoutineBlock } from '../types/routine';
import type { HabitLog, Habit } from '../types/habit';

export interface Recommendation {
  id: string;
  type: 'routine' | 'habit' | 'productivity' | 'focus';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
}

export function generateRecommendations(
  blocks: RoutineBlock[],
  habits: Habit[],
  habitLogs: HabitLog[],
  focusSessionsCount: number
): Recommendation[] {
  const recommendations: Recommendation[] = [];

  // 1. Analyze Routine Blocks
  const totalBlocks = blocks.length;
  const completedBlocks = blocks.filter(b => b.status === 'completed');
  const missedBlocks = blocks.filter(b => b.status === 'missed');
  const postponedBlocks = blocks.filter(b => b.status === 'postponed');

  const completionRate = totalBlocks > 0 ? (completedBlocks.length / totalBlocks) : 1;

  if (completionRate < 0.6 && totalBlocks > 0) {
    recommendations.push({
      id: 'reduce_blocks',
      type: 'routine',
      title: 'Simplifique seu Dia',
      description: `Você concluiu apenas ${Math.round(completionRate * 100)}% dos seus blocos de tempo. Tente planejar menos atividades e deixar blocos maiores de tempo livre para evitar sobrecarga.`,
      impact: 'high',
    });
  }

  // Look for specific frequently postponed blocks
  const postponeCounts: Record<string, number> = {};
  postponedBlocks.forEach(b => {
    postponeCounts[b.title] = (postponeCounts[b.title] || 0) + 1;
  });

  const topPostponed = Object.entries(postponeCounts).sort((a, b) => b[1] - a[1])[0];
  if (topPostponed && topPostponed[1] >= 2) {
    recommendations.push({
      id: 'adjust_postponed',
      type: 'routine',
      title: `Ajuste o Bloco "${topPostponed[0]}"`,
      description: `Você adiou o bloco "${topPostponed[0]}" ${topPostponed[1]} vezes recentemente. Que tal colocá-lo em um horário onde você tenha mais energia ou diminuir sua duração?`,
      impact: 'medium',
    });
  }

  // 2. Analyze Habits
  if (habits.length > 0) {
    const habitCompletionCounts: Record<string, number> = {};
    habitLogs.filter(l => l.completed).forEach(l => {
      habitCompletionCounts[l.habitId] = (habitCompletionCounts[l.habitId] || 0) + 1;
    });

    const lowPerformingHabits = habits.filter(h => {
      const completedCount = habitCompletionCounts[h.id] || 0;
      // If it's a new habit, give it some slack, otherwise check compliance
      return completedCount === 0;
    });

    if (lowPerformingHabits.length > 0) {
      const firstLow = lowPerformingHabits[0];
      recommendations.push({
        id: 'habit_stacking',
        type: 'habit',
        title: `Empilhe o Hábito: ${firstLow.title}`,
        description: `Parece que você está com dificuldades para iniciar o hábito "${firstLow.title}". Experimente vinculá-lo imediatamente após um bloco de rotina consolidado, como "Escovar os dentes" ou "Café da manhã".`,
        impact: 'high',
      });
    }
  }

  // 3. Analyze Focus
  if (focusSessionsCount === 0) {
    recommendations.push({
      id: 'start_focus',
      type: 'focus',
      title: 'Experimente o Bloco de Foco',
      description: 'Nenhuma sessão de foco registrada recentemente. Experimente usar o Pomodoro de 25 minutos hoje para realizar sua tarefa mais importante sem distrações.',
      impact: 'medium',
    });
  } else if (focusSessionsCount > 5) {
    recommendations.push({
      id: 'focus_pro',
      type: 'focus',
      title: 'Excelente Ritmo de Foco!',
      description: 'Você está mantendo um ótimo foco. Para evitar a fadiga física e mental, certifique-se de realizar alongamentos de 2 minutos durante as pausas curtas do Pomodoro.',
      impact: 'low',
    });
  }

  // Default recommendation if list is too short
  if (recommendations.length < 2) {
    recommendations.push({
      id: 'weekly_review',
      type: 'productivity',
      title: 'Planejamento de Domingo',
      description: 'Reserve 15 minutos no final do domingo para revisar sua semana e ajustar seus blocos de tempo para a próxima semana.',
      impact: 'medium',
    });
  }

  return recommendations;
}
