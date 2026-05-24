import type { RoutineBlockType } from '../types/routine';

export interface ParsedRoutineBlock {
  title: string;
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  dayOfWeek: number[]; // 0-6 (0 = Sunday, 1 = Monday, etc.)
  type: RoutineBlockType;
  note?: string;
  issues?: ("missing_start_time" | "missing_end_time" | "missing_days" | "low_confidence")[];
}

// Maps Portuguese word representation of hours to numbers
const PORTUGUESE_HOURS: Record<string, number> = {
  'meia-noite': 0,
  'zero': 0,
  'uma': 1,
  'um': 1,
  'duas': 2,
  'dois': 2,
  'três': 3,
  'tres': 3,
  'quatro': 4,
  'cinco': 5,
  'seis': 6,
  'sete': 7,
  'oito': 8,
  'nove': 9,
  'dez': 10,
  'onze': 11,
  'doze': 12,
  'meio-dia': 12,
  'meio dia': 12,
  'treze': 13,
  'quatorze': 14,
  'quinze': 15,
  'dezesseis': 16,
  'dezessete': 17,
  'dezoito': 18,
  'dezenove': 19,
  'vinte': 20,
  'vinte e uma': 21,
  'vinte e duas': 22,
  'vinte e três': 23,
};

// Maps Portuguese words for minutes
const PORTUGUESE_MINUTES: Record<string, number> = {
  'meia': 30,
  'quinze': 15,
  'quarenta e cinco': 45,
};

/**
 * Normalizes text for consistent regex matching (converts to lowercase, trims, removes excess spaces)
 */
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Parses a time string (e.g. "8", "8h", "20:30", "oito da noite", "duas e meia") and returns "HH:MM"
 */
function parseTimeToken(token: string, ampmContext?: 'am' | 'pm'): { hour: number; minute: number } | null {
  const cleanToken = token.trim();

  // 1. Digital time formats like "20:30", "08:15", "9:00"
  const digitalMatch = cleanToken.match(/^(\d{1,2})[:h](\d{2})?$/);
  if (digitalMatch) {
    let hour = parseInt(digitalMatch[1], 10);
    let minute = digitalMatch[2] ? parseInt(digitalMatch[2], 10) : 0;

    // Apply AM/PM context if applicable
    if (ampmContext === 'pm' && hour < 12) hour += 12;
    if (ampmContext === 'am' && hour === 12) hour = 0;

    return { hour, minute };
  }

  // 2. Just digits like "8" or "19"
  const digitOnlyMatch = cleanToken.match(/^(\d{1,2})$/);
  if (digitOnlyMatch) {
    let hour = parseInt(digitOnlyMatch[1], 10);
    if (ampmContext === 'pm' && hour < 12) hour += 12;
    if (ampmContext === 'am' && hour === 12) hour = 0;
    return { hour, minute: 0 };
  }

  // 3. Word matching (e.g., "oito", "duas e meia")
  // Let's check if the word starts with a known hour word
  let hour = -1;
  let minute = 0;

  // Check if it's "duas e meia", "oito e meia"
  const wordTimeMatch = cleanToken.match(/^([a-z\- ]+?)(?: e (meia|quinze|quarenta e cinco))?$/);
  if (wordTimeMatch) {
    const hourWord = wordTimeMatch[1].trim();
    const minWord = wordTimeMatch[2]?.trim();

    if (PORTUGUESE_HOURS[hourWord] !== undefined) {
      hour = PORTUGUESE_HOURS[hourWord];
    }
    if (minWord && PORTUGUESE_MINUTES[minWord] !== undefined) {
      minute = PORTUGUESE_MINUTES[minWord];
    }
  }

  if (hour !== -1) {
    if (ampmContext === 'pm' && hour < 12) hour += 12;
    if (ampmContext === 'am' && hour === 12) hour = 0;
    return { hour, minute };
  }

  return null;
}

/**
 * Formats hour and minute integers to a standard "HH:MM" format
 */
function formatTime(hour: number, minute: number): string {
  const h = Math.min(23, Math.max(0, hour)).toString().padStart(2, '0');
  const m = Math.min(59, Math.max(0, minute)).toString().padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Classifies the block type based on title keywords
 */
function classifyBlockType(text: string): RoutineBlockType {
  if (/\b(estudo|estudar|aula|curso|programar|programacao|faculdade|ler|leitura|livro|escrever)\b/.test(text)) {
    return 'study';
  }
  if (/\b(trabalho|trabalhar|reuniao|trampo|job|expediente|escritorio|job|trabalhando)\b/.test(text)) {
    return 'work';
  }
  if (/\b(exercicio|academia|caminhar|caminhada|correr|corrida|treino|treinar|esportes|futebol|musculacao|yoga|alongar)\b/.test(text)) {
    return 'exercise';
  }
  if (/\b(almoco|almocar|jantar|janta|refeicao|comer|cafe|lanche|comida|pequeno-almoço)\b/.test(text)) {
    return 'meal';
  }
  if (/\b(pausa|descansar|descanso|intervalo|relaxar|cochilar)\b/.test(text)) {
    return 'break';
  }
  if (/\b(sono|dormir|deitar|cama|dormindo)\b/.test(text)) {
    return 'sleep';
  }
  if (/\b(meditacao|meditar|terapia|psicologo|medico|saude|remedio|consultorio|dente|dentista)\b/.test(text)) {
    return 'health';
  }
  if (/\b(amigos|familia|social|festa|conversar|sair|churrasco|aniversario|namorada|namorado|cinema)\b/.test(text)) {
    return 'social';
  }
  if (/\b(manha|acordar|cafe da manha|rotina matinal|despertar)\b/.test(text)) {
    return 'morning';
  }
  return 'other';
}

/**
 * Main parser function to convert Portuguese transcript to block objects
 */
export function parseRoutineFromText(transcript: string): ParsedRoutineBlock[] {
  const normalized = normalizeText(transcript);
  
  if (!normalized) {
    return [];
  }

  const issues: ("missing_start_time" | "missing_end_time" | "missing_days" | "low_confidence")[] = [];

  // 1. Extract Days of Week
  let dayOfWeek: number[] = [];
  
  const matchesDaily = /\b(todo dia|todos os dias|diaria|diario|diariamente|sempre)\b/.test(normalized);
  const matchesWeekdays = /\b(segunda a sexta|segunda a sexta-feira|dias de semana|dias uteis|dias úteis)\b/.test(normalized);
  const matchesWeekend = /\b(fim de semana|finais de semana|fds|sabado e domingo|sábado e domingo)\b/.test(normalized);

  if (matchesDaily) {
    dayOfWeek = [0, 1, 2, 3, 4, 5, 6];
  } else if (matchesWeekdays) {
    dayOfWeek = [1, 2, 3, 4, 5];
  } else if (matchesWeekend) {
    dayOfWeek = [0, 6];
  } else {
    // Look for individual days
    const individualDays: number[] = [];
    if (/\b(segunda|seg)\b/.test(normalized)) individualDays.push(1);
    if (/\b(terca|terça|ter)\b/.test(normalized)) individualDays.push(2);
    if (/\b(quarta|qua)\b/.test(normalized)) individualDays.push(3);
    if (/\b(quinta|qui)\b/.test(normalized)) individualDays.push(4);
    if (/\b(sexta|sex)\b/.test(normalized)) individualDays.push(5);
    if (/\b(sabado|sábado|sab)\b/.test(normalized)) individualDays.push(6);
    if (/\b(domingo|dom)\b/.test(normalized)) individualDays.push(0);

    if (individualDays.length > 0) {
      dayOfWeek = Array.from(new Set(individualDays)).sort();
    } else {
      // Default to all days if none mentioned, but add issue
      dayOfWeek = [0, 1, 2, 3, 4, 5, 6];
      issues.push("missing_days");
    }
  }

  // 2. Extract Times & Durations
  let startTime = "";
  let endTime = "";
  let durationMinutes = 0;

  // Look for duration phrases: e.g. "por 30 minutos", "durante 1 hora", "de 45 min", "por uma hora e meia"
  const durationMatch = normalized.match(/(?:por|durante|de)\s+(\d+|uma|um|duas|dois)\s*(minutos|min|horas|hora|h)(?:\s+e\s+(meia|\d+))?/);
  if (durationMatch) {
    const amountStr = durationMatch[1];
    const unit = durationMatch[2];
    const fractionalPart = durationMatch[3];

    let amount = 0;
    if (amountStr === 'uma' || amountStr === 'um') amount = 1;
    else if (amountStr === 'duas' || amountStr === 'dois') amount = 2;
    else amount = parseInt(amountStr, 10);

    if (unit.startsWith('min')) {
      durationMinutes = amount;
    } else if (unit.startsWith('hora') || unit === 'h') {
      durationMinutes = amount * 60;
      if (fractionalPart === 'meia' || fractionalPart === '30') {
        durationMinutes += 30;
      } else if (fractionalPart) {
        durationMinutes += parseInt(fractionalPart, 10);
      }
    }
  }

  // Look for AM/PM signals in text
  let ampmContext: 'am' | 'pm' | undefined = undefined;
  if (/\b(da noite|da tarde|p\.m\.|pm)\b/.test(normalized)) {
    ampmContext = 'pm';
  } else if (/\b(da manha|da manhã|a\.m\.|am)\b/.test(normalized)) {
    ampmContext = 'am';
  }

  // Regex time regex matchers
  // Case A: "das X as Y", "de X a Y", "de X ate Y"
  const rangeRegex = /(?:das|de|entre)\s+(\d{1,2}(?:[:h]\d{2})?|[a-z\- ]+?)\s*(?:da manha|da tarde|da noite)?\s+(?:as|às|a|ate|até)\s+(\d{1,2}(?:[:h]\d{2})?|[a-z\- ]+?)(?:\s*(da manha|da tarde|da noite|pm|am))?/g;
  const rangeMatch = rangeRegex.exec(normalized);

  if (rangeMatch) {
    const startStr = rangeMatch[1].trim();
    const endStr = rangeMatch[2].trim();
    const endAmpmSuffix = rangeMatch[3];

    let endAmpm = ampmContext;
    if (endAmpmSuffix) {
      endAmpm = endAmpmSuffix.includes('noite') || endAmpmSuffix.includes('tarde') || endAmpmSuffix.includes('pm') ? 'pm' : 'am';
    }

    const startParsed = parseTimeToken(startStr, ampmContext);
    const endParsed = parseTimeToken(endStr, endAmpm);

    if (startParsed && endParsed) {
      // If start time hour is higher than end time hour and we didn't specify ampm, start might be am, end pm.
      // e.g. "das 8 as 10 da noite" -> start: 8:00 (am), end: 22:00 (pm)
      // or "das 9 as 18" -> start: 9:00 (am), end: 18:00 (pm)
      let startHour = startParsed.hour;
      let endHour = endParsed.hour;

      if (!ampmContext && !endAmpmSuffix) {
        if (startHour < 12 && endHour < 12 && startHour > endHour) {
          // e.g. 9 to 5 -> 9 to 17
          endHour += 12;
        }
        // If start hour is 8-11 and end is 1-6, it's typically morning to afternoon
        if (startHour >= 7 && startHour < 12 && endHour >= 1 && endHour <= 11) {
          endHour += 12;
        }
      }

      startTime = formatTime(startHour, startParsed.minute);
      endTime = formatTime(endHour, endParsed.minute);
    }
  }

  // Case B: Single time indicator "as X", "a partir de X", "inicio as X", "começando as X"
  if (!startTime) {
    const singleTimeRegex = /(?:as|às|a partir das|começando as|inicio as|início às)\s+(\d{1,2}(?:[:h]\d{2})?|[a-z\- ]+?)(?:\s*(da manha|da tarde|da noite|pm|am))?/g;
    const singleMatch = singleTimeRegex.exec(normalized);

    if (singleMatch) {
      const timeStr = singleMatch[1].trim();
      const ampmSuffix = singleMatch[2];
      
      let localAmpm = ampmContext;
      if (ampmSuffix) {
        localAmpm = ampmSuffix.includes('noite') || ampmSuffix.includes('tarde') || ampmSuffix.includes('pm') ? 'pm' : 'am';
      }

      const startParsed = parseTimeToken(timeStr, localAmpm);
      if (startParsed) {
        let hour = startParsed.hour;
        // Default PM rule for common times: e.g. "estudo às 8" -> if it matches "noite" or if it is "estudo às 8 da noite", it's 20:00.
        // If unspecified, let's look at the hour. "estudo as 8" is likely 20:00 if it's study/personal, or 08:00 if unspecified.
        // Let's assume standard values or keep parsed hour.
        
        startTime = formatTime(hour, startParsed.minute);

        // If duration is defined, calculate end time
        if (durationMinutes > 0) {
          const totalEndMinutes = hour * 60 + startParsed.minute + durationMinutes;
          const endHour = Math.floor(totalEndMinutes / 60) % 24;
          const endMin = totalEndMinutes % 60;
          endTime = formatTime(endHour, endMin);
        } else {
          // Default to +1 hour
          endTime = formatTime((hour + 1) % 24, startParsed.minute);
        }
      }
    }
  }

  // Handle errors / issues if times are missing
  if (!startTime) {
    startTime = "08:00"; // default fallback
    issues.push("missing_start_time");
  }
  if (!endTime) {
    endTime = "09:00"; // default fallback
    issues.push("missing_end_time");
  }

  // 3. Title Extraction
  // We remove matched days, times, durations, and action words to find the title
  let cleanedTitle = normalized;

  // Remove days phrases
  cleanedTitle = cleanedTitle
    .replace(/\b(todo dia|todos os dias|diaria|diario|diariamente|sempre)\b/g, '')
    .replace(/\b(segunda a sexta|segunda a sexta-feira|dias de semana|dias uteis|dias úteis)\b/g, '')
    .replace(/\b(fim de semana|finais de semana|fds|sabado e domingo|sábado e domingo)\b/g, '')
    .replace(/\b(segunda|seg|terca|terça|ter|quarta|qua|quinta|qui|sexta|sex|sabado|sábado|sab|domingo|dom)\b/g, '')
    .replace(/\b(de|a|e|da|-feira|feira)\b/g, ' '); // Clean helper connectors

  // Remove time ranges and single times
  cleanedTitle = cleanedTitle
    .replace(/(?:das|de|entre)\s+(\d{1,2}(?:[:h]\d{2})?|[a-z\- ]+?)\s*(?:da manha|da tarde|da noite)?\s+(?:as|às|a|ate|até)\s+(\d{1,2}(?:[:h]\d{2})?|[a-z\- ]+?)(?:\s*(da manha|da tarde|da noite|pm|am))?/g, '')
    .replace(/(?:as|às|a partir das|começando as|inicio as|início às)\s+(\d{1,2}(?:[:h]\d{2})?|[a-z\- ]+?)(?:\s*(da manha|da tarde|da noite|pm|am))?/g, '');

  // Remove duration phrases
  cleanedTitle = cleanedTitle
    .replace(/(?:por|durante|de)\s+(\d+|uma|um|duas|dois)\s*(minutos|min|horas|hora|h)(?:\s+e\s+(meia|\d+))?/g, '');

  // Remove action prefix verbs
  cleanedTitle = cleanedTitle
    .replace(/\b(criar um bloco de|criar rotina de|rotina de|bloco de|criar bloco de|criar|agendar|adicionar|novo bloco|nova rotina|uma rotina|um bloco)\b/g, '');

  // General clean-up of extra words at the beginning and end
  cleanedTitle = cleanedTitle
    .replace(/^[,\s.!\?#de\-|a|o|os|as|um|uma|do|da|para]+/g, '')
    .replace(/[,\s.!\?#de\-|a|o|os|as|um|uma|do|da|para]+$/g, '')
    .trim();

  // Capitalize first letter
  let finalTitle = cleanedTitle ? cleanedTitle.charAt(0).toUpperCase() + cleanedTitle.slice(1) : "";

  // Infer classification type
  const type = classifyBlockType(normalized);

  if (!finalTitle) {
    // If no title could be parsed, default based on type
    const typeLabels: Record<RoutineBlockType, string> = {
      morning: "Rotina Matinal",
      work: "Trabalho",
      study: "Estudo",
      exercise: "Exercício",
      meal: "Refeição",
      break: "Pausa",
      personal: "Pessoal",
      sleep: "Sono",
      health: "Saúde",
      social: "Social",
      other: "Nova Rotina"
    };
    finalTitle = typeLabels[type] || "Novo Bloco";
  }

  // Return the parsed block proposal (as a single item array for single command, but matches return type)
  const block: ParsedRoutineBlock = {
    title: finalTitle,
    startTime,
    endTime,
    dayOfWeek,
    type,
  };

  if (issues.length > 0) {
    block.issues = issues;
  }

  return [block];
}
