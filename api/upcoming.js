import { parseLiquipediaMatches } from './_lib/parseLiquipediaMatches.js';
import { fetchLiquipediaApi } from './_lib/liquipediaClient.js';

export default async function handler(req, res) {
  try {
    const result = await fetchLiquipediaApi('Liquipedia:Matches', {
      ttlMs: 3 * 60 * 1000 // 3 minutos de cache em memória
    });

    if (result?.html) {
      // 1. Extrai exclusivamente da seção de jogos futuros/agendados da Liquipedia
      const parsedMatches = parseLiquipediaMatches(result.html, { onlyUpcoming: true });

      const now = Date.now();
      // 2. Filtra estritamente apenas jogos que NÃO foram finalizados
      const strictlyUpcoming = parsedMatches.filter((m) => {
        // Ignora jogos com vencedor declarado ou bandeira de concluído
        if (m.isCompleted || m.winner) return false;

        // Ignora jogos cujo placar já atinge o critério de vitória do formato
        const sA = Number(m.scoreA) || 0;
        const sB = Number(m.scoreB) || 0;
        const fmt = (m.formato || "BO3").toUpperCase();
        if (fmt === "BO1" && (sA >= 1 || sB >= 1)) return false;
        if (fmt === "BO3" && (sA >= 2 || sB >= 2)) return false;
        if (fmt === "BO5" && (sA >= 3 || sB >= 3)) return false;
        if (fmt === "BO2" && (sA + sB >= 2)) return false;

        // Horário já passou há muito: série encerrada (ou abandonada). Séries com
        // placar parcial ganham mais tempo — uma MD3/MD5 passa fácil de 3 horas.
        const started = sA + sB > 0;
        const maxAge = (started ? 8 : 3) * 3600 * 1000;
        if (m.timestamp && (now - m.timestamp > maxAge)) {
          return false;
        }

        return true;
      });

      // 3. Séries encerradas nas últimas 12h (com placar final), marcadas como
      //    concluídas. O site as mostra até a OpenDota registrar a série — ela
      //    costuma demorar a processar as partidas.
      const allMatches = parseLiquipediaMatches(result.html);
      // Página cheia sem nenhuma partida lida: a Liquipedia mudou o HTML do cartão (já aconteceu em nov e dez/2026)
      if (!allMatches.length && result.html.includes('match-ticker-card')) {
        console.error('[Upcoming API] Liquipedia:Matches tem cartões, mas o parser não leu nenhum: o HTML mudou');
      } else if (!parsedMatches.length && allMatches.some((m) => !m.isCompleted)) {
        // Partidas sem resultado na página, mas nenhuma na seção de próximos jogos (aconteceu em dez/2026)
        console.error('[Upcoming API] Seção de próximos jogos vazia com partidas em aberto na página: o HTML mudou');
      }
      const recentCompleted = allMatches.filter((m) =>
        m.isCompleted && m.timestamp && now - m.timestamp < 12 * 3600 * 1000 &&
        !strictlyUpcoming.some((u) => u.timeA === m.timeA && u.timeB === m.timeB && u.timestamp === m.timestamp)
      );

      res.setHeader('Cache-Control', 's-maxage=180, stale-while-revalidate=1800');
      return res.status(200).json([...strictlyUpcoming, ...recentCompleted]);
    }

    return res.status(200).json([]);
  } catch (error) {
    console.error('[Upcoming API] Erro ao processar:', error.message);
    return res.status(200).json([]);
  }
}