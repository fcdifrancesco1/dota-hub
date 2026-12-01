// Dias das partidas no horário de Brasília, para o seletor de data da página de Partidas.

const TZ = 'America/Sao_Paulo';

/** "2026-12-02": dia de um timestamp em ms no horário de Brasília. */
export const dayKey = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: TZ });

/** Dia da partida: agenda e Liquipedia em timestamp, OpenDota em startTime (segundos). */
export const dayOf = (s) => {
  const secs = Number(s?.timestamp) || (typeof s?.startTime === 'number' ? s.startTime : 0);
  return secs ? dayKey(secs * 1000) : null;
};

/** "dom., 29/11" */
export const dayLabel = (day) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
};

/** Dia vizinho de "2026-12-01" (delta -1 = ontem, +1 = amanhã). */
export const shiftDay = (day, delta) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta, 12)).toISOString().slice(0, 10);
};

/**
 * Dia aberto de cara em cada coluna (days: dias com partida, em qualquer ordem).
 * Encerradas: ontem; sem jogo ontem, o dia mais recente antes de hoje (ou o mais recente que houver).
 * Próximas: amanhã; sem jogo amanhã, o primeiro dia depois dele com partida (ou o primeiro que houver).
 * Sem nenhum dia, 'all'.
 */
export function defaultDay(days, kind, today = dayKey(Date.now())) {
  const sorted = [...new Set(days)].sort();
  if (!sorted.length) return 'all';
  if (kind === 'finished') {
    const yesterday = shiftDay(today, -1);
    if (sorted.includes(yesterday)) return yesterday;
    return sorted.filter((d) => d < today).at(-1) || sorted.at(-1);
  }
  const tomorrow = shiftDay(today, 1);
  return sorted.find((d) => d >= tomorrow) || sorted[0];
}
