import type { RoutineTemplate, RoutineTemplateId } from '../templates/routineTemplates';

export interface OnboardingAnswers {
  mainFocus: "study" | "work" | "health" | "balanced" | "custom";
  wakeUpTime?: string;
  sleepTime?: string;
  intensity: "light" | "normal" | "intense";
}

export function recommendTemplates(
  answers: OnboardingAnswers,
  templates: RoutineTemplate[]
): RoutineTemplate[] {
  const focusToTemplateId: Record<string, RoutineTemplateId> = {
    study: "student",
    work: "developer",
    health: "fitness",
    balanced: "balanced"
  };

  const primaryId = focusToTemplateId[answers.mainFocus];

  if (!primaryId) {
    // If custom or undefined, just sort by balanced first
    return [...templates].sort((a, b) => {
      if (a.id === "balanced") return -1;
      if (b.id === "balanced") return 1;
      return 0;
    });
  }

  // Put primary template first, then the remaining templates
  const primaryTemplate = templates.find(t => t.id === primaryId);
  const otherTemplates = templates.filter(t => t.id !== primaryId);

  if (primaryTemplate) {
    return [primaryTemplate, ...otherTemplates];
  }

  return templates;
}
