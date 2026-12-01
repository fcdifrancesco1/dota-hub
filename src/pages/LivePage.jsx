import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Radio,
  RefreshCw,
  Tv,
  Maximize2,
  Minimize2,
  ExternalLink,
  ChevronRight,
  LayoutGrid,
  X
} from 'lucide-react';
import { useApp, findLiveGameFor } from '../context/AppContext';
import { useOpenLiveMatch, liveMatchPath } from '../utils/liveMatchRoute';
import TeamLogo from '../utils/teamLogos';
import BetweenMapsCard from '../components/BetweenMapsCard';
import { seriesTypeLabel } from '../utils/seriesStatus';
import HudScore from '../components/HudScore';
import { getHeroImg, getHeroName } from '../services/api';
import { PLATFORMS, FOCUS, useLiveStreams, StreamFrame, StreamsError, channelLabel, platformLabel } from '../components/LiveStreams';

// Quantos canais cabem lado a lado sem cada player ficar pequeno demais
const MAX_SIDE_BY_SIDE = 4;

// Canais agrupados por confronto (a ordem dos times não importa): um grupo por partida
function groupByMatch(list) {
  const byMatch = new Map();
  for (const s of list || []) {
    const key = [s.timeA, s.timeB].map((t) => t.toLowerCase()).sort().join('|');
    if (!byMatch.has(key)) byMatch.set(key, { key, timeA: s.timeA, timeB: s.timeB, streams: [] });
    byMatch.get(key).streams.push(s);
  }
  return [...byMatch.values()];
}

export default function LivePage() {
  const {
    liveGames,
    betweenMaps,
    loadingRefresh,
    refreshData,
    upcomingMatches,
    constants,
    loading
  } = useApp();

  const openLiveMatch = useOpenLiveMatch();
  const [activeStream, setActiveStream] = useState(null);
  const [showStream, setShowStream] = useState(true);
  const [theaterMode, setTheaterMode] = useState(false);
  // Lado a lado: vários canais ao mesmo tempo (clicar num canal põe ou tira da tela)
  const [multi, setMulti] = useState(false);
  const [grid, setGrid] = useState([]);
  const [gridFull, setGridFull] = useState(false);

  // Canais no ar: carregando até a 1ª resposta; erro só quando nunca veio uma lista
  const { streams, status: streamStatus, reload: reloadStreams } = useLiveStreams(liveGames);

  const pickStream = (s) => {
    if (multi) {
      if (grid.some((g) => g.id === s.id)) { setGrid(grid.filter((g) => g.id !== s.id)); setGridFull(false); return; }
      // Cheio: avisa em vez de tirar um canal da tela sem a pessoa pedir
      if (grid.length >= MAX_SIDE_BY_SIDE) { setGridFull(true); return; }
      setGrid([...grid, s]);
      return;
    }
    setActiveStream(s);
  };
  const toggleMulti = () => {
    if (multi) {
      if (grid[0]) setActiveStream(grid[0]);
    } else {
      setGrid(activeStream ? [activeStream] : []);
    }
    setGridFull(false);
    setMulti(!multi);
  };
  const isOnScreen = (s) => (multi ? grid.some((g) => g.id === s.id) : activeStream?.id === s.id);
  const current = (s) => (s && streams?.find((x) => x.id === s.id)) || s;
  // O canal na tela tem que estar na lista: sem escolha (ou se o escolhido saiu dela), abre o primeiro ou nenhum
  useEffect(() => {
    if (!streams) return;
    if (!activeStream || !streams.some((x) => x.id === activeStream.id)) setActiveStream(streams[0] || null);
    setGrid((cur) => (cur.every((g) => streams.some((x) => x.id === g.id)) ? cur : cur.filter((g) => streams.some((x) => x.id === g.id))));
  }, [activeStream, streams]);
  // Partidas no ar pelos canais que a Valve não está listando: uma por confronto
  const streamOnlyMatches = groupByMatch((streams || []).filter((s) =>
    !(liveGames || []).some((g) => findLiveGameFor({ timeA: s.timeA, timeB: s.timeB }, [g]))));
  const streamGroups = groupByMatch(streams);
  // Série "entre mapas" que está no ar num canal: vale o card do canal (sem a Valve toda série cai aqui)
  const quietBetween = (betweenMaps || []).filter((b) => !streamOnlyMatches.some((m) =>
    findLiveGameFor({ timeA: m.timeA, timeB: m.timeB }, [{ radiant_name: b.timeA, dire_name: b.timeB }])));
  const onAir = (liveGames?.length || 0) + quietBetween.length + streamOnlyMatches.length;
  const streamsForGame = (game) => (streams || []).filter((s) => findLiveGameFor({ timeA: s.timeA, timeB: s.timeB }, [game]));

  // Auto-refresh a cada 30 segundos
  useEffect(() => {
    const timer = setInterval(() => {
      refreshData();
    }, 30000);
    return () => clearInterval(timer);
  }, [refreshData]);

  return (
    <div className={`mx-auto px-4 sm:px-6 lg:px-8 py-6 min-h-screen ${theaterMode ? 'max-w-full' : 'max-w-[1680px]'}`}>
      
      {/* HEADER DA PÁGINA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-line">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="relative flex h-3.5 w-3.5" aria-hidden="true">
              {onAir > 0 && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-3.5 w-3.5 ${onAir > 0 ? 'bg-red-500' : 'bg-gray-600'}`}></span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-semibold text-white font-serif tracking-tight">
              Central ao vivo
            </h1>
          </div>
          <p className="text-gray-400 text-xs sm:text-sm">
            Partidas profissionais em andamento e os canais da Twitch, do YouTube e da Kick que transmitem cada uma.
          </p>
        </div>

        {/* CONTROLES DO TOPO */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowStream(!showStream)}
            aria-pressed={showStream}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors ${FOCUS} ${
              showStream
                ? 'bg-purple-950/60 border-purple-800/60 text-purple-300'
                : 'bg-surface-2 border-line text-gray-400 hover:text-white'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>{showStream ? 'Ocultar transmissão' : 'Abrir transmissão'}</span>
          </button>

          <button
            type="button"
            onClick={refreshData}
            disabled={loadingRefresh}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-2 border border-line hover:border-line-strong text-xs font-medium text-gray-300 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-wait ${FOCUS}`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingRefresh ? 'animate-spin text-amber-400' : ''}`} />
            <span>Atualizar</span>
          </button>
        </div>
      </div>

      {/* REPRODUTOR DE STREAM INTEGRADO (TWITCH / EMBED) */}
      {showStream && (
        <div className="mb-8 rounded-3xl overflow-hidden glass-panel">
          {/* BARRA DE CANAIS: o que está na tela e os modos à direita; os canais agrupados por partida embaixo */}
          <div className="p-3.5 bg-surface-2/80 border-b border-line flex flex-col gap-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0" aria-live="polite">
                <span className={`w-2.5 h-2.5 rounded-full ${activeStream || grid.length ? 'bg-purple-500' : 'bg-gray-600'}`} aria-hidden="true"></span>
                <span className="font-medium text-white">{multi ? 'Lado a lado:' : 'Canal ativo:'}</span>
                {streamStatus === 'loading' ? (
                  <span className="text-gray-400">carregando canais…</span>
                ) : streamStatus === 'error' ? (
                  <span className="text-gray-400">não deu para buscar os canais</span>
                ) : multi ? (
                  <span className={gridFull ? 'text-amber-300' : 'text-gray-300'}>
                    {gridFull
                      ? `Já são ${MAX_SIDE_BY_SIDE} canais na tela: tire um para pôr outro`
                      : `${grid.length} de ${MAX_SIDE_BY_SIDE} canais · clique num canal para pôr ou tirar da tela`}
                  </span>
                ) : activeStream ? (
                  <>
                    <span className="text-purple-300 font-medium">{channelLabel(activeStream)}</span>
                    <span className="text-gray-400">{platformLabel(activeStream)}</span>
                    <span className="text-gray-300">· {current(activeStream).timeA} x {current(activeStream).timeB}</span>
                    <a
                      href={PLATFORMS[activeStream.platform].page(activeStream)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 text-xs font-medium text-gray-400 hover:text-white transition-colors ${FOCUS}`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Abrir no {PLATFORMS[activeStream.platform].label}</span>
                    </a>
                  </>
                ) : (
                  <span className="text-gray-400">nenhum canal no ar</span>
                )}
              </div>

              {/* Modos de exibição, separados dos canais */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMulti}
                  aria-pressed={multi}
                  title={multi ? 'Voltar para um canal' : 'Ver vários canais lado a lado'}
                  className={`inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-0 px-3 py-1 rounded-xl border text-xs font-medium transition-colors ${FOCUS} ${
                    multi ? 'bg-purple-950/60 border-purple-700/60 text-purple-300' : 'bg-surface-2 border-line text-gray-400 hover:text-white hover:border-line-strong'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                  <span>Lado a lado</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheaterMode(!theaterMode)}
                  aria-pressed={theaterMode}
                  aria-label={theaterMode ? 'Sair do modo teatro' : 'Modo teatro'}
                  title={theaterMode ? 'Sair do modo teatro' : 'Modo teatro'}
                  className={`inline-flex items-center justify-center min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-xl bg-surface-2 border border-line text-gray-400 hover:text-white hover:border-line-strong transition-colors ${FOCUS}`}
                >
                  {theaterMode ? <Minimize2 className="w-4 h-4" aria-hidden="true" /> : <Maximize2 className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
            </div>

            {streamGroups.length > 0 && (
              <div className="flex flex-col gap-2">
                {streamGroups.map((g) => (
                  <div key={g.key} role="group" aria-label={`Canais de ${g.timeA} x ${g.timeB}`} className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-gray-400">{g.timeA} x {g.timeB}</span>
                    {g.streams.map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => pickStream(s)}
                        aria-pressed={isOnScreen(s)}
                        aria-label={`${channelLabel(s)}, ${platformLabel(s)}`}
                        title={s.title || channelLabel(s)}
                        className={`inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-0 px-3 py-1 rounded-xl border text-xs font-medium transition-colors ${FOCUS} ${
                          isOnScreen(s)
                            ? 'bg-purple-600 border-purple-600 text-on-accent'
                            : 'bg-surface-2 border-line text-gray-300 hover:text-white hover:border-line-strong'
                        }`}
                      >
                        {channelLabel(s)}
                        <span className="text-[11px] opacity-80">{platformLabel(s)}</span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* PLAYER RESPONSIVO */}
          {multi && grid.length > 0 ? (
            <div className="bg-black">
            <div
              className={`grid gap-1 mx-auto ${grid.length > 1 ? 'md:grid-cols-2' : ''}`}
              // Cabe na tela: a grade inteira (1 linha até 2 canais, 2 linhas com 3 ou 4) fica em até 75% da altura
              style={{ maxWidth: `calc(${grid.length > 1 ? 2 : 1} * (75vh / ${grid.length > 2 ? 2 : 1}) * 16 / 9)` }}
            >
              {grid.map((s) => (
                <div key={s.id} className="relative aspect-video bg-black">
                  <StreamFrame s={s} />
                  <button
                    type="button"
                    onClick={() => pickStream(s)}
                    aria-label={`Tirar da tela: ${channelLabel(s)}, ${current(s).timeA} x ${current(s).timeB}`}
                    className={`absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black/70 text-[11px] text-gray-200 hover:text-white ${FOCUS}`}
                  >
                    {channelLabel(s)} · {current(s).timeA} x {current(s).timeB}
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
            </div>
          ) : (
          <div className={`w-full bg-black ${!multi && !activeStream && streamStatus !== 'loading' ? 'py-10' : theaterMode ? 'aspect-[21/9] max-h-[70vh]' : 'aspect-video max-h-[580px]'}`}>
            {!multi && activeStream ? <StreamFrame s={activeStream} /> : streamStatus === 'error' ? (
              <StreamsError onRetry={reloadStreams} />
            ) : multi ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-center px-6">
                <LayoutGrid className="w-10 h-10 text-gray-600" aria-hidden="true" />
                <p className="text-sm font-medium text-gray-200">Escolha os canais acima</p>
                <p className="text-xs text-gray-400">Cada canal que você clicar abre ao lado dos outros, até {MAX_SIDE_BY_SIDE}.</p>
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center px-6">
                {streamStatus === 'loading' ? (
                  <p className="flex items-center gap-2 text-xs text-gray-400" role="status">
                    <RefreshCw className="w-5 h-5 animate-spin" aria-hidden="true" /> Carregando canais…
                  </p>
                ) : (
                  <>
                    <Tv className="w-8 h-8 text-gray-600" aria-hidden="true" />
                    <p className="text-sm font-medium text-gray-200">Nenhum canal transmitindo agora</p>
                    <p className="text-xs text-gray-400">Assim que um jogo começar, o canal dele aparece aqui.</p>
                  </>
                )}
              </div>
            )}
          </div>
          )}
        </div>
      )}

      {/* SEÇÃO DE PARTIDAS AO VIVO */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <h2 className="dota-heading text-xs">Partidas ao vivo</h2>
            <span className={`font-mono tabular-nums text-[11px] px-2 py-0.5 rounded-full border ${onAir > 0 ? 'text-white bg-red-500/15 border-red-500/30' : 'text-gray-400 bg-surface-2 border-line'}`}>
              {onAir}<span className="sr-only"> {onAir === 1 ? 'partida' : 'partidas'} no ar</span>
            </span>
          </div>
          <span className="text-[11px] text-gray-400">
            Atualiza a cada 30 segundos
          </span>
        </div>

        {onAir === 0 && loading ? (
          <div className="rounded-2xl glass-panel p-8 flex items-center justify-center gap-3 text-xs text-gray-400" role="status">
            <RefreshCw className="w-4 h-4 animate-spin text-amber-400" aria-hidden="true" />
            Buscando os jogos ao vivo...
          </div>
        ) : onAir > 0 ? (
          <div className="flex flex-col gap-4">
            {streamOnlyMatches.map((m) => (
              <StreamOnlyCard
                key={m.key}
                match={m}
                onWatch={(st) => {
                  pickStream(st);
                  setShowStream(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ))}
            {/* Um jogo por linha: a barra do jogo na largura toda, como a transmissão acima */}
            {liveGames.map((game, idx) => (
              <LiveHudCard
                key={game.match_id || idx}
                game={game}
                constants={constants}
                streams={streamsForGame(game)}
                streamsFailed={streamStatus === 'error'}
                onOpen={() => openLiveMatch(game)}
                onWatch={(st) => {
                  pickStream(st);
                  setShowStream(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ))}
            {quietBetween.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {quietBetween.map((item) => (
                  <BetweenMapsCard key={item.key} item={item} large />
                ))}
              </div>
            )}
          </div>
        ) : (
          /* ESTADO VAZIO AMIGÁVEL */
          <div className="rounded-2xl glass-panel p-8 sm:p-12 text-center max-w-2xl mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-surface-2 border border-line flex items-center justify-center mx-auto mb-4">
              <Radio className="w-8 h-8 text-amber-400" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-semibold text-white tracking-tight mb-2">
              Nenhuma partida ao vivo no momento
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed max-w-md mx-auto mb-6">
              Assim que a próxima partida profissional começar, o placar, o draft e as estatísticas aparecerão aqui automaticamente.
            </p>

            {/* PRÓXIMAS PARTIDAS IMEDIATAS */}
            {upcomingMatches && upcomingMatches.length > 0 && (
              <div className="bg-surface-2 border border-line rounded-2xl p-4 text-left">
                <span className="text-[11px] font-semibold text-amber-400 block mb-2">
                  Próxima partida
                </span>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-white">{upcomingMatches[0].timeA}</span>
                    <span className="text-gray-400">x</span>
                    <span className="font-medium text-white">{upcomingMatches[0].timeB}</span>
                  </div>
                  <span className="font-mono text-amber-400 font-medium">
                    {upcomingMatches[0].startTime || 'Em breve'}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}


// Os 5 heróis de um lado, na ordem do placar da Valve; sem jogadores, cai para os picks
function sideHeroes(players, picks) {
  const list = (players || []).filter((p) => p?.hero_id).slice(0, 5);
  const heroes = list.length ? list : (picks || []).slice(0, 5).map((hero_id) => ({ hero_id }));
  return [...heroes, ...Array(Math.max(0, 5 - heroes.length)).fill(null)];
}

/** Retrato do herói como na barra do topo do jogo: cinza com a contagem quando morto, nível e ultimate pronta. */
function HeroSlot({ p, constants }) {
  const img = p?.hero_id ? getHeroImg(p.hero_id, constants) : '';
  const name = p?.hero_id ? getHeroName(p.hero_id, constants) : 'Aguardando escolha';
  const dead = (p?.respawn_timer || 0) > 0;
  const label = dead ? `${name} · renasce em ${Math.ceil(p.respawn_timer)}s` : p?.level ? `${name} · nível ${p.level}` : name;
  return (
    <div className="relative aspect-[16/9] max-w-full overflow-hidden rounded-[3px] bg-black border border-black ring-1 ring-white/10" title={label}>
      {img ? (
        <img src={img} alt={label} loading="lazy"
          className={`w-full h-full object-cover transition-[filter] duration-300 ${dead ? 'grayscale brightness-[0.4]' : ''}`} />
      ) : null}
      {dead && (
        <span className="absolute inset-0 grid place-items-center font-mono text-sm lg:text-lg font-semibold text-white [text-shadow:0_1px_3px_#000]">
          {Math.ceil(p.respawn_timer)}
        </span>
      )}
      {!dead && p?.level ? (
        <span className="absolute left-0 bottom-0 px-1 font-mono text-[11px] font-semibold leading-[14px] text-white bg-black/75 rounded-tr-[3px]">
          {p.level}
        </span>
      ) : null}
      {!dead && p?.ultimate_state === 3 && (
        <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-400 ring-1 ring-black" title="Ultimate pronta" />
      )}
    </div>
  );
}

/**
 * Jogo ao vivo no formato da barra do topo do cliente: heróis do Radiant à esquerda,
 * abates e relógio no centro, heróis do Dire à direita.
 */
// Partida no ar pelos canais, sem os dados da Valve: times e onde assistir
function StreamOnlyCard({ match, onWatch }) {
  return (
    <article className="glass-panel rounded-2xl p-4 lg:p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <TeamLogo teamName={match.timeA} className="w-8 h-8 shrink-0" />
          <span className="text-sm lg:text-base font-semibold text-white truncate">{match.timeA}</span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-400 shrink-0">
          <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
          No ar
        </span>
        <div className="flex items-center gap-2.5 min-w-0 flex-row-reverse text-right">
          <TeamLogo teamName={match.timeB} className="w-8 h-8 shrink-0" />
          <span className="text-sm lg:text-base font-semibold text-white truncate">{match.timeB}</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line">
        <div className="flex flex-wrap items-center gap-1.5">
          {match.streams.map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => onWatch(st)}
              aria-label={`Assistir em ${channelLabel(st)}, ${platformLabel(st)}`}
              className={`${WATCH_CHIP} ${FOCUS}`}
            >
              <Tv className="w-3 h-3" aria-hidden="true" />
              {platformLabel(st)}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-gray-400">Placar volta quando a Valve enviar os dados do jogo</span>
      </div>
    </article>
  );
}

// Botão de canal dentro dos cards (36px de altura no toque)
const WATCH_CHIP = 'inline-flex items-center gap-1 min-h-[36px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-lg text-xs sm:text-[11px] font-medium bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600 hover:text-on-accent transition-colors';

// No celular: time e lado em cima da fileira de heróis dele
function SideLabel({ name, side, game }) {
  const radiant = side === 'Radiant';
  return (
    <div className="sm:hidden flex items-center gap-2 mb-1.5 min-w-0">
      <TeamLogo
        teamName={name}
        teamId={radiant ? (game.team_id_radiant || game.radiant_team_id || game.radiant_team?.team_id) : (game.team_id_dire || game.dire_team_id || game.dire_team?.team_id)}
        logoUrl={radiant ? (game.radiant_logo || game.logoA) : (game.dire_logo || game.logoB)}
        className="w-5 h-5 shrink-0"
      />
      <span className="text-xs font-semibold text-white truncate">{name}</span>
      <span className={`text-[11px] font-medium ${radiant ? 'text-emerald-400' : 'text-rose-400'}`}>{side}</span>
    </div>
  );
}

function LiveHudCard({ game, constants, streams, streamsFailed, onOpen, onWatch }) {
  const radName = game.radiant_name || game.team1 || 'Radiant';
  const direName = game.dire_name || game.team2 || 'Dire';
  const radKills = game.radiant_score ?? game.score1 ?? 0;
  const direKills = game.dire_score ?? game.score2 ?? 0;
  const goldLead = game.radiant_lead || game.gold_lead || 0;
  // MD3 → 2 vitórias, MD5 → 3; MD1 não tem pontos
  const winsNeeded = [1, 2, 3][game.series_type] ?? 2;
  const radiant = sideHeroes(game.radiant_players, game.radiant_picks || game.picks?.radiant);
  const dire = sideHeroes(game.dire_players, game.dire_picks || game.picks?.dire);

  return (
    <article
      onClick={onOpen}
      aria-label={`${radName} ${radKills} x ${direKills} ${direName}`}
      className="tilt-card glass-panel rounded-2xl p-4 sm:p-5 cursor-pointer group flex flex-col gap-4"
    >
      {/* Campeonato, formato e série */}
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 shrink-0 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
          <span className="font-semibold text-amber-400 truncate">{game.league_name || 'Torneio oficial'}</span>
        </span>
        <span className="shrink-0 font-mono text-[11px] text-gray-400 bg-surface-2 border border-line px-2 py-0.5 rounded-full">
          {seriesTypeLabel(game.series_type)}
        </span>
      </div>

      {/* Barra do jogo */}
      <div className="grid grid-cols-2 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="col-span-2 sm:col-span-1 sm:order-1">
          <SideLabel name={radName} side="Radiant" game={game} />
          <div className="grid grid-cols-5 gap-1 p-1 rounded-md bg-gradient-to-r from-transparent to-emerald-500/10">
            {radiant.map((p, i) => <HeroSlot key={`r${i}`} p={p} constants={constants} />)}
          </div>
        </div>
        <div className="col-span-2 sm:col-span-1 order-first sm:order-2">
          <HudScore radKills={radKills} direKills={direKills} duration={game.duration} goldLead={goldLead}
            radWins={game.radiant_series_wins} direWins={game.dire_series_wins} winsNeeded={winsNeeded} />
        </div>
        <div className="col-span-2 sm:col-span-1 sm:order-3">
          <SideLabel name={direName} side="Dire" game={game} />
          <div className="grid grid-cols-5 gap-1 p-1 rounded-md bg-gradient-to-l from-transparent to-rose-500/10">
            {dire.map((p, i) => <HeroSlot key={`d${i}`} p={p} constants={constants} />)}
          </div>
        </div>
      </div>

      {/* Times (no celular o nome já vem em cima de cada fileira de heróis) */}
      <div className="hidden sm:grid grid-cols-2 items-center gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <TeamLogo teamName={radName} teamId={game.team_id_radiant || game.radiant_team_id || game.radiant_team?.team_id}
            logoUrl={game.radiant_logo || game.logoA} className="w-8 h-8 lg:w-10 lg:h-10 shrink-0" />
          <div className="min-w-0">
            <div className="text-sm lg:text-base font-semibold text-white leading-tight line-clamp-2 break-words">{radName}</div>
            <div className="text-[11px] font-medium text-emerald-400">Radiant</div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 min-w-0 flex-row-reverse text-right">
          <TeamLogo teamName={direName} teamId={game.team_id_dire || game.dire_team_id || game.dire_team?.team_id}
            logoUrl={game.dire_logo || game.logoB} className="w-8 h-8 lg:w-10 lg:h-10 shrink-0" />
          <div className="min-w-0">
            <div className="text-sm lg:text-base font-semibold text-white leading-tight line-clamp-2 break-words">{direName}</div>
            <div className="text-[11px] font-medium text-rose-400">Dire</div>
          </div>
        </div>
      </div>

      {/* Onde assistir e abrir a partida */}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-line">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {streams.length > 0 ? streams.map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={(e) => { e.stopPropagation(); onWatch(st); }}
              aria-label={`Assistir em ${channelLabel(st)}, ${platformLabel(st)}`}
              className={`${WATCH_CHIP} ${FOCUS}`}
            >
              <Tv className="w-3 h-3" aria-hidden="true" />
              {platformLabel(st)}
            </button>
          )) : (
            <span className="text-[11px] text-gray-400">{streamsFailed ? 'Canais indisponíveis no momento' : 'Sem transmissão encontrada'}</span>
          )}
        </div>
        {/* Link de verdade: abre em nova aba com o botão do meio ou Ctrl+clique */}
        <Link
          to={liveMatchPath(game)}
          state={{ game }}
          onClick={(e) => e.stopPropagation()}
          className={`shrink-0 flex items-center gap-1 min-h-[36px] sm:min-h-0 rounded-lg text-xs font-semibold text-amber-400 hover:text-amber-300 ${FOCUS}`}
        >
          Ver partida
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
