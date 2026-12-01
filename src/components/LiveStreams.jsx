import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Tv, ExternalLink, RefreshCw } from 'lucide-react';
import { findLiveGameFor } from '../context/AppContext';
import { matchForTitle } from '../../api/_lib/matchStreams.js';

// Player embutido e página de cada plataforma (embed = canal ou, no YouTube, o vídeo ao vivo)
export const PLATFORMS = {
  twitch: {
    label: 'Twitch',
    player: (s) => `https://player.twitch.tv/?channel=${s.embed}&parent=${window.location.hostname}&autoplay=false`,
    page: (s) => `https://www.twitch.tv/${s.embed}`
  },
  youtube: {
    label: 'YouTube',
    player: (s) => `https://www.youtube.com/embed/${s.embed}`,
    page: (s) => `https://www.youtube.com/watch?v=${s.embed}`
  },
  kick: {
    label: 'Kick',
    player: (s) => `https://player.kick.com/${s.embed}?autoplay=false`,
    page: (s) => `https://kick.com/${s.embed}`
  }
};

// Foco visível de teclado nos controles de transmissão
export const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400';

/** Nome do canal como aparece no botão: "epc_en", "blastdota" (sem o "@" do YouTube). */
export const channelLabel = (s) => String(s?.name || s?.embed || '').replace(/^@/, '');

/** "Twitch RU", "YouTube": plataforma e idioma do canal. */
export const platformLabel = (s) => `${PLATFORMS[s.platform].label}${s.lang ? ` ${s.lang.toUpperCase()}` : ''}`;

/**
 * Canais (Twitch, YouTube, Kick) que estão transmitindo uma partida agora (/api/live?streams=1).
 * status: 'loading' até a 1ª resposta, 'error' se ela falhou sem nada guardado, 'ready' com a lista.
 * streams já vem com cada canal ligado ao jogo ao vivo que o título dele cita.
 */
export function useLiveStreams(liveGames) {
  const [matchStreams, setMatchStreams] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => fetch('/api/live?streams=1')
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then((data) => {
      setFailed(false);
      setMatchStreams((data?.streams || []).map((s) => ({
        // O mesmo vídeo do YouTube pode servir a duas partidas do mesmo stream
        id: `${s.platform || 'twitch'}:${s.embed || s.channel}:${s.timeA || ''}`,
        key: `live-${s.platform || 'twitch'}-${s.embed || s.channel}-${s.timeA || ''}`,
        platform: s.platform || 'twitch',
        embed: s.embed || s.channel,
        name: s.channel,
        lang: s.lang,
        title: s.title,
        timeA: s.timeA,
        timeB: s.timeB
      })));
    })
    // Falhou: fica com a última lista boa; sem nenhuma, o estado vira erro (nunca "nenhum canal")
    .catch(() => setFailed(true)), []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 120000);
    return () => clearInterval(timer);
  }, [load]);

  // A Liquipedia põe o link só na 1ª partida de cada stream, e o título cita várias
  // ("Aurora vs Astra, Yandex vs NAVI"): se a partida ligada ao canal não está ao vivo,
  // fica a do título que a Valve mostra ao vivo agora.
  const streams = useMemo(() => {
    if (!matchStreams) return null;
    const live = (liveGames || []).map((g) => ({ timeA: g.radiant_name || g.team1, timeB: g.dire_name || g.team2 }));
    return matchStreams.map((s) => {
      if (s.timeA && findLiveGameFor({ timeA: s.timeA, timeB: s.timeB }, liveGames)) return s;
      const now = matchForTitle(s.title, live);
      return now ? { ...s, timeA: now.timeA, timeB: now.timeB } : s;
    }).filter((s, i, all) => s.timeA && s.timeB
      // Duas partidas do mesmo stream trocadas para o jogo ao vivo viram um botão só
      && all.findIndex((o) => o.platform === s.platform && o.embed === s.embed && findLiveGameFor({ timeA: o.timeA, timeB: o.timeB }, [{ radiant_name: s.timeA, dire_name: s.timeB }])) === i);
  }, [matchStreams, liveGames]);

  const status = streams ? 'ready' : failed ? 'error' : 'loading';
  const reload = () => { setFailed(false); load(); };
  return { streams, status, reload };
}

/** Player embutido do canal. */
export function StreamFrame({ s }) {
  return (
    <iframe
      key={s.id}
      src={PLATFORMS[s.platform].player(s)}
      height="100%"
      width="100%"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      title={`${s.timeA} x ${s.timeB} · ${channelLabel(s)}`}
      className="w-full h-full border-0"
    />
  );
}

/** Aviso de canais que não deu para buscar, com o botão de tentar de novo. */
export function StreamsError({ onRetry, compact = false }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 text-center px-6 ${compact ? 'py-6' : 'w-full h-full'}`} role="alert">
      <Tv className="w-8 h-8 text-gray-500" aria-hidden="true" />
      <p className="text-sm font-medium text-gray-200">Não deu para buscar os canais agora</p>
      <button
        type="button"
        onClick={onRetry}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-2 border border-line hover:border-line-strong text-xs font-medium text-gray-200 transition-colors ${FOCUS}`}
      >
        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
        Tentar de novo
      </button>
    </div>
  );
}

/**
 * Transmissão da partida na página dela: os canais que passam este jogo e o player,
 * para assistir sem voltar para a Central. Sem canal identificado, cai para o link da agenda.
 */
export function MatchStreamPlayer({ liveGames, teamA, teamB, fallbackUrl }) {
  const { streams, status, reload } = useLiveStreams(liveGames);
  const mine = useMemo(() => (streams || []).filter((s) =>
    findLiveGameFor({ timeA: s.timeA, timeB: s.timeB }, [{ radiant_name: teamA, dire_name: teamB }])), [streams, teamA, teamB]);
  const [pickedId, setPickedId] = useState(null);
  const active = mine.find((s) => s.id === pickedId) || mine[0] || null;

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center gap-2 py-6 text-xs text-gray-400" role="status">
        <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" /> Procurando a transmissão…
      </div>
    );
  }
  if (status === 'error' && !mine.length) return <StreamsError onRetry={reload} compact />;
  if (!active) {
    return fallbackUrl ? (
      <div className="flex justify-center">
        <a
          href={fallbackUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-200 font-semibold text-xs transition-colors ${FOCUS}`}
        >
          <Tv className="w-4 h-4" aria-hidden="true" /> Assistir transmissão ao vivo
        </a>
      </div>
    ) : null;
  }

  return (
    <div className="rounded-2xl overflow-hidden border border-line bg-black">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-surface-2/80 border-b border-line text-xs">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Canais desta partida">
          {mine.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setPickedId(s.id)}
              aria-pressed={s.id === active.id}
              aria-label={`${channelLabel(s)}, ${platformLabel(s)}`}
              className={`inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-0 px-3 py-1 rounded-xl border font-medium transition-colors ${FOCUS} ${
                s.id === active.id ? 'bg-purple-600 border-purple-600 text-on-accent' : 'bg-surface-2 border-line text-gray-300 hover:text-white hover:border-line-strong'
              }`}
            >
              {channelLabel(s)}
              <span className="text-[11px] opacity-80">{platformLabel(s)}</span>
            </button>
          ))}
        </div>
        <a
          href={PLATFORMS[active.platform].page(active)}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1 font-medium text-gray-400 hover:text-white transition-colors ${FOCUS}`}
        >
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          Abrir no {PLATFORMS[active.platform].label}
        </a>
      </div>
      <div className="aspect-video max-h-[540px] w-full">
        <StreamFrame s={active} />
      </div>
    </div>
  );
}
