/**
 * Converte "HH:mm" em minutos desde meia-noite.
 */
export function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Converte minutos desde meia-noite em "HH:mm".
 */
export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Retorna o horário atual como minutos desde meia-noite.
 */
export function getCurrentMinutes(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

/**
 * Formata uma data como "YYYY-MM-DD".
 */
export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Retorna a data de hoje como "YYYY-MM-DD".
 */
export function getToday(): string {
  return formatDate(new Date());
}

/**
 * Formata "HH:mm" de forma amigável (sem mudança, mas tipado).
 */
export function formatTime(time: string): string {
  return time;
}

/**
 * Calcula a diferença em minutos entre dois horários "HH:mm".
 */
export function diffMinutes(start: string, end: string): number {
  return parseTimeToMinutes(end) - parseTimeToMinutes(start);
}

/**
 * Retorna tempo restante formatado.
 */
export function formatRemainingTime(minutes: number): string {
  if (minutes <= 0) return 'Encerrado';
  if (minutes < 60) return `${minutes}min restante${minutes !== 1 ? 's' : ''}`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (m === 0) return `${h}h restante${h !== 1 ? 's' : ''}`;
  return `${h}h${String(m).padStart(2, '0')} restantes`;
}

/**
 * Formata segundos como "MM:SS".
 */
export function formatSeconds(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Formata a data por extenso em pt-BR.
 */
export function formatDateLong(date: Date): string {
  const dias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const meses = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ];
  return `${dias[date.getDay()]}, ${date.getDate()} de ${meses[date.getMonth()]}`;
}

/**
 * Dia da semana como número (0=Domingo, 6=Sábado).
 */
export function getDayOfWeek(date?: Date): number {
  return (date || new Date()).getDay();
}
