import { formatDate } from './time';
import type { TaskPriority } from '../types/task';

export interface ParsedNLPTask {
  title: string;
  priority: TaskPriority;
  dueDate?: string;
  tags: string[];
}

export function parseNLPTask(input: string, defaultDueDate?: string): ParsedNLPTask {
  let text = input.trim();
  let priority: TaskPriority = 'medium';
  let dueDate: string | undefined = defaultDueDate;
  const tags: string[] = [];

  // 1. Parse Priority (e.g. #alta, #urgente, #baixa, #media, !alta, !urgente, etc.)
  const priorityRegex = /(?:[#!])(alta|urgente|baixa|m[eé]dia|medium|low|high|urgent)\b/i;
  const priorityMatch = text.match(priorityRegex);
  if (priorityMatch) {
    const rawPriority = priorityMatch[1].toLowerCase();
    if (rawPriority === 'alta' || rawPriority === 'high') priority = 'high';
    else if (rawPriority === 'urgente' || rawPriority === 'urgent') priority = 'urgent';
    else if (rawPriority === 'baixa' || rawPriority === 'low') priority = 'low';
    else if (rawPriority === 'media' || rawPriority === 'média' || rawPriority === 'medium') priority = 'medium';
    
    // Remove the priority token from text
    text = text.replace(priorityMatch[0], '');
  }

  // 2. Parse Dates (hoje, amanhã, dia da semana, dd/mm)
  const today = new Date();
  
  // Checks for "hoje"
  const hojeRegex = /\bhoje\b/i;
  if (hojeRegex.test(text)) {
    dueDate = formatDate(today);
    text = text.replace(hojeRegex, '');
  } 
  // Checks for "amanhã" or "amanha"
  else {
    const amanhaRegex = /\bamanh[aã]\b/i;
    if (amanhaRegex.test(text)) {
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      dueDate = formatDate(tomorrow);
      text = text.replace(amanhaRegex, '');
    }
    // Checks for weekday name: segunda, terca/terça, quarta, quinta, sexta, sabado/sábado, domingo
    else {
      const weekDayRegex = /\b(segunda|ter[cç]a|quarta|quinta|sexta|s[aá]bado|domingo)(?:-feira)?\b/i;
      const weekDayMatch = text.match(weekDayRegex);
      if (weekDayMatch) {
        const targetDayName = weekDayMatch[1].toLowerCase();
        const daysMap: Record<string, number> = {
          segunda: 1,
          terca: 2,
          terça: 2,
          quarta: 3,
          quinta: 4,
          sexta: 5,
          sabado: 6,
          sábado: 6,
          domingo: 0
        };
        const targetDay = daysMap[targetDayName];
        const currentDay = today.getDay();
        
        let daysToAdd = targetDay - currentDay;
        if (daysToAdd <= 0) daysToAdd += 7; // If today is Monday and we say "segunda", we mean next Monday
        
        const targetDate = new Date(today);
        targetDate.setDate(today.getDate() + daysToAdd);
        dueDate = formatDate(targetDate);
        text = text.replace(weekDayMatch[0], '');
      }
      // Checks for DD/MM or DD/MM/YYYY
      else {
        const dateSlashRegex = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\b/;
        const dateSlashMatch = text.match(dateSlashRegex);
        if (dateSlashMatch) {
          const day = parseInt(dateSlashMatch[1], 10);
          const month = parseInt(dateSlashMatch[2], 10) - 1; // 0-indexed month
          let year = today.getFullYear();
          if (dateSlashMatch[3]) {
            let parsedYear = parseInt(dateSlashMatch[3], 10);
            if (parsedYear < 100) parsedYear += 2000;
            year = parsedYear;
          }
          const targetDate = new Date(year, month, day);
          // If the date is in the past and no year was specified, assume next year
          if (!dateSlashMatch[3] && targetDate.getTime() < today.setHours(0,0,0,0)) {
            targetDate.setFullYear(year + 1);
          }
          dueDate = formatDate(targetDate);
          text = text.replace(dateSlashMatch[0], '');
        }
      }
    }
  }

  // 3. Parse general hashtags as tags (excluding what was already matched as priority)
  const tagRegex = /#([a-zA-Z0-9À-ÿ_-]+)/gi;
  let tagMatch;
  while ((tagMatch = tagRegex.exec(text)) !== null) {
    const matchedTag = tagMatch[1].toLowerCase();
    // Verify it's not a priority word that was somehow skipped
    const isPriorityWord = ['alta', 'urgente', 'baixa', 'media', 'média', 'medium', 'low', 'high', 'urgent'].includes(matchedTag);
    if (!isPriorityWord) {
      tags.push(matchedTag);
    }
  }
  // Clear tags from title
  text = text.replace(tagRegex, '');

  // 4. Clean up any remaining multiple spaces
  const cleanTitle = text.replace(/\s+/g, ' ').trim();

  return {
    title: cleanTitle || input.trim(), // fallback to input if everything gets cleaned out
    priority,
    dueDate,
    tags
  };
}
