import { db } from '../database/db';
import { generateId } from './id';
import { getToday, parseTimeToMinutes, minutesToTime } from './time';
import type { RoutineTemplate } from '../templates/routineTemplates';
import { useLifeAreaStore } from '../stores/useLifeAreaStore';
import { useRoutineStore } from '../stores/routineStore';
import { useHabitStore } from '../stores/habitStore';
import { useRoutineBuildStore } from '../stores/useRoutineBuildStore';

export interface ApplyTemplateOptions {
  wakeUpTime?: string; // "HH:MM"
  sleepTime?: string;  // "HH:MM"
  mode: "full_replace" | "merge_additive";
  saveAsBuild?: boolean;
  buildName?: string;
  buildDescription?: string;
}

const DAY_MAP: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6
};

function mapDays(days: string[]): number[] {
  return days.map(d => DAY_MAP[d.toLowerCase()]).filter(n => n !== undefined);
}

export async function applyRoutineTemplate(
  template: RoutineTemplate,
  options: ApplyTemplateOptions
): Promise<void> {
  const { mode, saveAsBuild, buildName, buildDescription } = options;
  const nowTime = Date.now();
  const todayDate = getToday();

  // Parse wake/sleep times
  const userWakeMins = parseTimeToMinutes(options.wakeUpTime || "07:00");
  const userSleepMins = parseTimeToMinutes(options.sleepTime || "23:00");

  let userActiveDuration = 0;
  if (userSleepMins > userWakeMins) {
    userActiveDuration = userSleepMins - userWakeMins;
  } else {
    userActiveDuration = (24 * 60 - userWakeMins) + userSleepMins;
  }
  const userSleepDuration = 24 * 60 - userActiveDuration;

  // Find template default wake and sleep times from its sleep blocks
  const sleepBlock = template.blocks.find(b => b.type === 'sleep');
  let templateWakeMins = 420; // 07:00 default
  let templateSleepMins = 1380; // 23:00 default
  if (sleepBlock) {
    templateSleepMins = parseTimeToMinutes(sleepBlock.startTime);
    templateWakeMins = parseTimeToMinutes(sleepBlock.endTime);
  }

  let templateActiveDuration = 0;
  if (templateSleepMins > templateWakeMins) {
    templateActiveDuration = templateSleepMins - templateWakeMins;
  } else {
    templateActiveDuration = (24 * 60 - templateWakeMins) + templateSleepMins;
  }
  const templateSleepDuration = 24 * 60 - templateActiveDuration;

  // Scaling helper
  const scaleTime = (timeStr: string): string => {
    const blockMins = parseTimeToMinutes(timeStr);
    
    // Determine cycle (active day vs sleep night)
    const inActiveCycle = templateSleepMins > templateWakeMins
      ? (blockMins >= templateWakeMins && blockMins < templateSleepMins)
      : (blockMins >= templateWakeMins || blockMins < templateSleepMins);

    let userMins = 0;
    if (inActiveCycle) {
      const t_rel = templateActiveDuration > 0
        ? ((blockMins - templateWakeMins + 1440) % 1440) / templateActiveDuration
        : 0;
      userMins = Math.round((userWakeMins + t_rel * userActiveDuration) / 5) * 5;
    } else {
      const t_rel = templateSleepDuration > 0
        ? ((blockMins - templateSleepMins + 1440) % 1440) / templateSleepDuration
        : 0;
      userMins = Math.round((userSleepMins + t_rel * userSleepDuration) / 5) * 5;
    }

    userMins = (userMins + 1440) % 1440;
    return minutesToTime(userMins);
  };

  // Perform replace wipe if needed
  if (mode === 'full_replace' && !saveAsBuild) {
    await db.routineBlocks.clear();
    await db.habits.clear();
    await db.habitLogs.clear();
    await db.lifeAreas.clear();
    await db.projects.clear();
  }

  // Create Life Areas
  const areaIdMap = new Map<string, string>();
  const existingAreas = await db.lifeAreas.toArray();

  for (const tArea of template.lifeAreas) {
    let areaId = "";
    const matched = existingAreas.find(a => a.name.toLowerCase() === tArea.name.toLowerCase());
    
    if (matched && (mode === 'merge_additive' || saveAsBuild)) {
      areaId = matched.id;
    } else {
      areaId = generateId();
      await db.lifeAreas.add({
        id: areaId,
        name: tArea.name,
        color: tArea.color || "#d4a373",
        icon: tArea.icon || "HelpCircle",
        createdAt: nowTime
      });
    }
    areaIdMap.set(tArea.name, areaId);
  }

  // Create Projects
  const projectIdMap = new Map<string, string>();
  const existingProjects = await db.projects.toArray();

  for (const tProj of template.projects) {
    const parentAreaId = areaIdMap.get(tProj.lifeAreaName);
    if (!parentAreaId) continue;

    let projId = "";
    const matched = existingProjects.find(
      p => p.name.toLowerCase() === tProj.name.toLowerCase() && p.lifeAreaId === parentAreaId
    );

    if (matched && (mode === 'merge_additive' || saveAsBuild)) {
      projId = matched.id;
    } else {
      projId = generateId();
      await db.projects.add({
        id: projId,
        lifeAreaId: parentAreaId,
        name: tProj.name,
        description: tProj.description || "",
        active: true,
        createdAt: nowTime
      });
    }
    projectIdMap.set(tProj.name, projId);
  }

  // Handle Routine Blocks (either Active blocks or Build blocks)
  if (saveAsBuild) {
    const buildId = generateId();
    await db.routineBuilds.add({
      id: buildId,
      name: buildName || `Build - ${template.label}`,
      description: buildDescription || template.description,
      active: false,
      createdAt: todayDate
    });

    for (const tBlock of template.blocks) {
      const parentAreaId = tBlock.lifeAreaName ? areaIdMap.get(tBlock.lifeAreaName) : undefined;
      const projId = tBlock.projectName ? projectIdMap.get(tBlock.projectName) : undefined;
      const areaColor = tBlock.lifeAreaName 
        ? (template.lifeAreas.find(la => la.name === tBlock.lifeAreaName)?.color)
        : undefined;

      const scaledStart = scaleTime(tBlock.startTime);
      const scaledEnd = scaleTime(tBlock.endTime);

      await db.routineBuildBlocks.add({
        id: generateId(),
        buildId,
        blockTemplate: {
          title: tBlock.title,
          startTime: scaledStart,
          endTime: scaledEnd,
          type: tBlock.type,
          dayOfWeek: mapDays(tBlock.daysOfWeek),
          color: tBlock.color || areaColor || "#d4a373",
          lifeAreaId: parentAreaId,
          projectId: projId,
        }
      });
    }
  } else {
    for (const tBlock of template.blocks) {
      const parentAreaId = tBlock.lifeAreaName ? areaIdMap.get(tBlock.lifeAreaName) : undefined;
      const projId = tBlock.projectName ? projectIdMap.get(tBlock.projectName) : undefined;
      const areaColor = tBlock.lifeAreaName 
        ? (template.lifeAreas.find(la => la.name === tBlock.lifeAreaName)?.color)
        : undefined;

      const scaledStart = scaleTime(tBlock.startTime);
      const scaledEnd = scaleTime(tBlock.endTime);

      await db.routineBlocks.add({
        id: generateId(),
        title: tBlock.title,
        startTime: scaledStart,
        endTime: scaledEnd,
        type: tBlock.type,
        status: 'pending',
        dayOfWeek: mapDays(tBlock.daysOfWeek),
        date: todayDate,
        createdAt: nowTime,
        updatedAt: nowTime,
        lifeAreaId: parentAreaId,
        projectId: projId,
        color: tBlock.color || areaColor || "#d4a373"
      });
    }
  }

  // Create Habits (always add to active habits)
  const existingHabits = await db.habits.toArray();
  for (const tHabit of template.habits) {
    const parentAreaId = tHabit.lifeAreaName ? areaIdMap.get(tHabit.lifeAreaName) : undefined;
    const projId = tHabit.projectName ? projectIdMap.get(tHabit.projectName) : undefined;
    
    const matched = existingHabits.find(h => h.title.toLowerCase() === tHabit.title.toLowerCase());
    if (matched && (mode === 'merge_additive' || saveAsBuild)) {
      continue;
    }

    const tArea = parentAreaId ? template.lifeAreas.find(la => la.name === tHabit.lifeAreaName) : undefined;

    await db.habits.add({
      id: generateId(),
      title: tHabit.title,
      frequency: tHabit.daysOfWeek.length === 7 ? 'daily' : 'custom',
      daysOfWeek: mapDays(tHabit.daysOfWeek),
      targetCount: tHabit.targetPerDay || 1,
      currentStreak: 0,
      bestStreak: 0,
      color: tArea?.color || "#d4a373",
      icon: tArea?.icon || "Check",
      createdAt: nowTime,
      updatedAt: nowTime,
      lifeAreaId: parentAreaId,
      projectId: projId
    });
  }

  // Reload all stores to update UI
  await useLifeAreaStore.getState().loadAreas();
  await useLifeAreaStore.getState().loadProjects();
  await useRoutineStore.getState().loadBlocks();
  await useHabitStore.getState().loadHabits();
  await useHabitStore.getState().loadTodayLogs();
  await useRoutineBuildStore.getState().loadBuilds();
}
