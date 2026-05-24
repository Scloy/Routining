import { parseISO, startOfWeek, format } from 'date-fns';
import type { Habit, HabitLog } from '../types/habit';

export function calculateHabitStreak(habit: Habit, logs: HabitLog[]): { currentStreak: number; bestStreak: number } {
  const completedLogs = logs.filter(l => l.completed);
  if (completedLogs.length === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  // Set of completed date strings
  const completedDates = new Set(completedLogs.map(l => l.date));

  // Sort completed dates ascending
  const sortedCompletedDates = Array.from(completedDates).sort();

  if (habit.frequency === 'weekly' && habit.weeklyTarget) {
    // ----------------------------------------------------
    // Cálculo de Streak para Metas Semanais Flexíveis
    // ----------------------------------------------------
    const target = habit.weeklyTarget;
    
    // Agrupa todas as conclusões por semanas iniciadas na segunda-feira
    const completionsPerWeek: Record<string, number> = {};
    completedLogs.forEach(log => {
      const logDate = parseISO(log.date);
      const mon = startOfWeek(logDate, { weekStartsOn: 1 }); // Começa na segunda
      const weekStr = format(mon, 'yyyy-MM-dd');
      completionsPerWeek[weekStr] = (completionsPerWeek[weekStr] || 0) + 1;
    });

    // Determina a segunda-feira da semana atual
    const today = new Date();
    const currentWeekMon = startOfWeek(today, { weekStartsOn: 1 });
    const currentWeekStr = format(currentWeekMon, 'yyyy-MM-dd');

    let tempStreak = 0;
    let bestStreak = 0;

    // Obtém todas as semanas a partir do primeiro log concluído até a semana atual
    const firstLogDate = parseISO(sortedCompletedDates[0]);
    const firstWeekMon = startOfWeek(firstLogDate, { weekStartsOn: 1 });
    
    const weeksList: string[] = [];
    const iterateWeek = new Date(firstWeekMon);
    while (iterateWeek <= currentWeekMon) {
      weeksList.push(format(iterateWeek, 'yyyy-MM-dd'));
      iterateWeek.setDate(iterateWeek.getDate() + 7);
    }

    // Passa cronologicamente por cada semana para calcular bestStreak e currentStreak
    weeksList.forEach(weekStr => {
      const completions = completionsPerWeek[weekStr] || 0;
      const metGoal = completions >= target;

      if (metGoal) {
        tempStreak++;
        if (tempStreak > bestStreak) {
          bestStreak = tempStreak;
        }
      } else {
        // Se for a semana atual, não quebra a sequência ainda (o usuário ainda pode completar)
        if (weekStr !== currentWeekStr) {
          tempStreak = 0;
        }
      }
    });

    const currentStreak = tempStreak;
    return { currentStreak, bestStreak };

  } else {
    // ----------------------------------------------------
    // Cálculo de Streak para Hábitos Diários / Customizados
    // ----------------------------------------------------
    const daysOfWeek = habit.daysOfWeek;
    if (daysOfWeek.length === 0) {
      return { currentStreak: 0, bestStreak: 0 };
    }

    const today = new Date();
    const todayStr = format(today, 'yyyy-MM-dd');
    
    // Data da primeira conclusão
    const startDate = parseISO(sortedCompletedDates[0]);
    
    let tempStreak = 0;
    let bestStreak = 0;

    // Verifica cada dia desde a primeira conclusão até hoje
    const checkDate = new Date(startDate);
    while (checkDate <= today) {
      const dateStr = format(checkDate, 'yyyy-MM-dd');
      const dow = checkDate.getDay();
      
      // Se o dia da semana é um dia programado para o hábito
      if (daysOfWeek.includes(dow)) {
        const completed = completedDates.has(dateStr);
        if (completed) {
          tempStreak++;
          if (tempStreak > bestStreak) {
            bestStreak = tempStreak;
          }
        } else {
          // Se o dia analisado for hoje e ainda não foi feito, não zera a ofensiva
          if (dateStr !== todayStr) {
            tempStreak = 0;
          }
        }
      }
      
      checkDate.setDate(checkDate.getDate() + 1);
    }

    const currentStreak = tempStreak;
    return { currentStreak, bestStreak };
  }
}
