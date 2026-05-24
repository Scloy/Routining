import { db } from './db';
import { generateId } from '../utils/id';
import { getToday } from '../utils/time';
import { DEFAULT_SETTINGS } from '../types/settings';
import type { RoutineBlock } from '../types/routine';
import { DEFAULT_LIFE_AREAS } from '../types/lifeArea';
import type { LifeArea } from '../types/lifeArea';

/**
 * Seed inicial: cria dados de exemplo apenas se o banco estiver vazio.
 */
export async function seedDatabase() {
  const settingsCount = await db.settings.count();
  if (settingsCount === 0) {
    await db.settings.add({ ...DEFAULT_SETTINGS, hasCompletedOnboarding: false });
  } else {
    const existing = await db.settings.get('main');
    if (existing && existing.hasCompletedOnboarding === undefined) {
      await db.settings.update('main', { hasCompletedOnboarding: true });
    }
  }

  const blocksCount = await db.routineBlocks.count();
  if (blocksCount === 0) {
    const today = getToday();
    const now = Date.now();
    const sampleBlocks: RoutineBlock[] = [
      {
        id: generateId(),
        title: 'Acordar e alongar',
        startTime: '06:30',
        endTime: '07:00',
        type: 'morning',
        status: 'pending',
        dayOfWeek: [1, 2, 3, 4, 5],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Higiene pessoal',
        startTime: '07:00',
        endTime: '07:30',
        type: 'health',
        status: 'pending',
        dayOfWeek: [0, 1, 2, 3, 4, 5, 6],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Café da manhã',
        startTime: '07:30',
        endTime: '08:00',
        type: 'meal',
        status: 'pending',
        dayOfWeek: [0, 1, 2, 3, 4, 5, 6],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Estudo / Trabalho focado',
        startTime: '08:00',
        endTime: '10:00',
        type: 'study',
        status: 'pending',
        note: 'Bloco de foco profundo — sem distrações',
        dayOfWeek: [1, 2, 3, 4, 5],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Pausa café',
        startTime: '10:00',
        endTime: '10:15',
        type: 'break',
        status: 'pending',
        dayOfWeek: [1, 2, 3, 4, 5],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Trabalho / Tarefas',
        startTime: '10:15',
        endTime: '12:00',
        type: 'work',
        status: 'pending',
        dayOfWeek: [1, 2, 3, 4, 5],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Almoço',
        startTime: '12:00',
        endTime: '13:00',
        type: 'meal',
        status: 'pending',
        dayOfWeek: [0, 1, 2, 3, 4, 5, 6],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Descanso / Leitura',
        startTime: '13:00',
        endTime: '14:00',
        type: 'personal',
        status: 'pending',
        dayOfWeek: [1, 2, 3, 4, 5],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Trabalho — bloco 2',
        startTime: '14:00',
        endTime: '16:00',
        type: 'work',
        status: 'pending',
        dayOfWeek: [1, 2, 3, 4, 5],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Exercício físico',
        startTime: '16:00',
        endTime: '17:00',
        type: 'exercise',
        status: 'pending',
        dayOfWeek: [1, 3, 5],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Banho e descanso',
        startTime: '17:00',
        endTime: '17:30',
        type: 'health',
        status: 'pending',
        dayOfWeek: [0, 1, 2, 3, 4, 5, 6],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Jantar',
        startTime: '18:30',
        endTime: '19:15',
        type: 'meal',
        status: 'pending',
        dayOfWeek: [0, 1, 2, 3, 4, 5, 6],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Tempo livre / Hobbies',
        startTime: '19:15',
        endTime: '21:00',
        type: 'personal',
        status: 'pending',
        dayOfWeek: [0, 1, 2, 3, 4, 5, 6],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Preparar para dormir',
        startTime: '21:00',
        endTime: '21:30',
        type: 'sleep',
        status: 'pending',
        dayOfWeek: [0, 1, 2, 3, 4, 5, 6],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Dormir',
        startTime: '21:30',
        endTime: '22:00',
        type: 'sleep',
        status: 'pending',
        dayOfWeek: [0, 1, 2, 3, 4, 5, 6],
        date: today,
        createdAt: now,
        updatedAt: now,
      },
    ];

    await db.routineBlocks.bulkAdd(sampleBlocks);
  }

  // Seed de hábitos
  const habitsCount = await db.habits.count();
  if (habitsCount === 0) {
    const now = Date.now();
    await db.habits.bulkAdd([
      {
        id: generateId(),
        title: 'Beber 8 copos de água',
        frequency: 'daily',
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        targetCount: 8,
        currentStreak: 0,
        bestStreak: 0,
        color: '#7db88e',
        icon: 'Droplet',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Ler 30 minutos',
        frequency: 'daily',
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        targetCount: 1,
        currentStreak: 0,
        bestStreak: 0,
        color: '#d4a373',
        icon: 'BookOpen',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Meditar',
        frequency: 'daily',
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        targetCount: 1,
        currentStreak: 0,
        bestStreak: 0,
        color: '#a67c52',
        icon: 'Sparkles',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        title: 'Exercitar-se',
        frequency: 'custom',
        daysOfWeek: [1, 3, 5],
        targetCount: 1,
        currentStreak: 0,
        bestStreak: 0,
        color: '#e76f51',
        icon: 'Dumbbell',
        createdAt: now,
        updatedAt: now,
      },
    ]);
  } else {
    // Migration: clean up any existing emojis in user habits database
    const existingHabits = await db.habits.toArray();
    const emojiMap: Record<string, string> = {
      '💧': 'Droplet',
      '📖': 'BookOpen',
      '🧘': 'Sparkles',
      '🏋️': 'Dumbbell',
      '🏋': 'Dumbbell',
    };
    for (const h of existingHabits) {
      if (h.icon && emojiMap[h.icon]) {
        await db.habits.update(h.id, { icon: emojiMap[h.icon] });
      }
    }
  }

  // Seed default life areas
  const areasCount = await db.lifeAreas.count();
  if (areasCount === 0) {
    const now = Date.now();
    for (const area of DEFAULT_LIFE_AREAS) {
      const newArea: LifeArea = {
        ...area,
        id: generateId(),
        createdAt: now,
      };
      await db.lifeAreas.add(newArea);
    }
  } else {
    // Migration: clean up any existing emojis in user lifeAreas database
    const existingAreas = await db.lifeAreas.toArray();
    const emojiAreaMap: Record<string, string> = {
      '💪': 'Heart',
      '❤️': 'Heart',
      '📚': 'BookOpen',
      '💻': 'BookOpen',
      '📖': 'BookOpen',
      '💼': 'Briefcase',
      '🎯': 'Target',
      '🧘': 'Target',
      '👥': 'Users',
      '🤝': 'Users',
      '💰': 'Coins',
      '💵': 'Coins',
      '📌': 'Pin',
    };
    for (const area of existingAreas) {
      if (area.icon && emojiAreaMap[area.icon]) {
        await db.lifeAreas.update(area.id, { icon: emojiAreaMap[area.icon] });
      }
    }
  }
}
