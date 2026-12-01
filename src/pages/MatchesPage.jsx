import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Swords, Search, ChevronRight, Clock } from 'lucide-react';
import { useApp, findLiveGameFor, isStaleBetweenMaps } from '../context/AppContext';
import { useOpenSeries } from '../utils/matchRoute';
import { useOpenLiveMatch } from '../utils/liveMatchRoute';
import TeamLogo from '../utils/teamLogos';
import { isSeriesOngoing, wikiScore, seriesTypeLabel } from '../utils/seriesStatus';
import { isSeriesMatch } from '../services/api';
import MatchPreviewModal from '../components/MatchPreviewModal';
import { useOpenWikiSeries } from '../utils/wikiSeries';

// Nome do campeonato no topo do card: neutro, para não competir com o âmbar do time vencedor
const CARD_TITLE = 'font-semibold truncate max-w-[200px] text-gray-300';
const CARD_LINK = 'text-gray-300 group-hover:text-white font-medium flex items-center gap-1 transition-colors';

const teamsOf = (s) => [s.team1_name || s.timeA, s.team2_name || s.timeB];

// Dia da partida no horário de Brasília ("2026-12-02"): agenda e Liquipedia em timestamp, OpenDota em startTime (segundos)
const dayOf = (s) => {
  const secs = Number(s.timestamp) || (typeof s.startTime === 'number' ? s.startTime : 0);
  return secs ? new Date(secs * 1000).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) : null;
};
const dayLabel = (day) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
};

export default function MatchesPage() {
  const { finishedSeries, upcomingMatches, ongoingSeries, liveGames } = useApp();
  const openSeries = useOpenSeries();
  const openLiveMatch = useOpenLiveMatch();
  // Partida da agenda (sem mapa ao vivo): janela com os jogadores no torneio
  const [preview, setPreview] = useState(null);
  const openWikiSeries = useOpenWikiSeries();
  const [searchParams] = useSearchParams();
  const [selectedTournament, setSelectedTournament] = useState('all');
  const [selectedTeam, setSelectedTeam] = useState('all');
  const [search, setSearch] = useState('');
  // Dia escolhido em cada coluna ('all' = todos)
  const [dayFilter, setDayFilter] = useState({ encerradas: 'all', proximas: 'all' });

  // Link antigo da agenda (/partidas?aba=agenda): no celular as colunas empilham, então rola até as próximas
  useEffect(() => {
    if (searchParams.get('aba') === 'agenda') document.getElementById('proximas')?.scrollIntoView({ block: 'start' });
  }, [searchParams]);

  // Séries da Liquipedia: as começadas ficam em andamento, as recém-encerradas vão para as encerradas
  const wikiDone = (ongoingSeries || []).filter((m) => m.isCompleted || m.winner);
  const wikiLive = (ongoingSeries || []).filter((m) => !(m.isCompleted || m.winner));
  // Séries da OpenDota ainda incompletas (ex.: 1x0 numa MD3) também estão em andamento, se a Liquipedia não trouxe a mesma
  const odLive = (finishedSeries || []).filter((s) => isSeriesOngoing(s) &&
    !wikiLive.some((m) => isSeriesMatch(m.timeA, m.timeB, ...teamsOf(s))));
  const odDone = (finishedSeries || []).filter((s) => !isSeriesOngoing(s));
  // Agenda com o horário já passado (0 a 0, sem mapa ao vivo identificado): começou ou está atrasada, não é "próxima"
  const started = (m) => Boolean(m.timestamp) && m.timestamp * 1000 <= Date.now();
  const upStarted = (upcomingMatches || []).filter(started);
  const upNext = (upcomingMatches || []).filter((m) => !started(m));

  // Listas dos filtros com as três colunas juntas
  const everything = [...wikiDone, ...wikiLive, ...odLive, ...odDone, ...(upcomingMatches || [])];
  const tournamentsList = Array.from(new Set(everything.map((s) => s.league_name || s.tourneyName).filter(Boolean)));
  const teamsList = Array.from(new Set(everything.flatMap(teamsOf).filter(Boolean)));

  const matchesFilters = (item) => {
    const [a, b] = teamsOf(item);
    const tA = (a || '').toLowerCase();
    const tB = (b || '').toLowerCase();
    const tourney = (item.league_name || item.tourneyName || '').toLowerCase();
    if (search) {
      const term = search.toLowerCase();
      if (!tA.includes(term) && !tB.includes(term) && !tourney.includes(term)) return false;
    }
    if (selectedTournament !== 'all' && tourney !== selectedTournament.toLowerCase()) return false;
    if (selectedTeam !== 'all') {
      const sel = selectedTeam.toLowerCase();
      if (!tA.includes(sel) && !tB.includes(sel)) return false;
    }
    return true;
  };

  const ongoingCard = (m) => (
    <OngoingCard
      key={`${m.timeA}-${m.timeB}-${m.timestamp}`}
      match={m}
      liveGame={findLiveGameFor(m, liveGames)}
      onOpenLive={openLiveMatch}
      onOpenPreview={(x) => openWikiSeries(x, setPreview)}
    />
  );
  const seriesCard = (s, idx, isUpcoming) => (
    <SeriesCard
      key={isUpcoming ? `${s.timeA}-${s.timeB}-${s.timestamp || idx}` : (s.series_id || s.id || idx)}
      s={s}
      isUpcoming={isUpcoming}
      liveGames={liveGames}
      onOpen={() => (isUpcoming ? setPreview(s) : openSeries(s))}
    />
  );

  const columns = [
    {
      id: 'encerradas',
      title: 'Encerradas',
      // No celular as colunas empilham: em andamento primeiro, depois próximas, encerradas por último
      order: 'order-3 lg:order-1',
      items: [...wikiDone, ...odDone].filter(matchesFilters),
      render: (s, i) => (wikiDone.includes(s) ? ongoingCard(s) : seriesCard(s, i, false)),
      newestFirst: true,
      empty: 'Nenhuma série encerrada para os filtros escolhidos.'
    },
    {
      id: 'em-andamento',
      title: 'Em andamento',
      live: true,
      order: 'order-1 lg:order-2',
      cards: [
        ...wikiLive.filter(matchesFilters).map(ongoingCard),
        ...odLive.filter(matchesFilters).map((s, i) => seriesCard(s, i, false)),
        ...upStarted.filter(matchesFilters).map((s, i) => seriesCard(s, i, true))
      ],
      empty: 'Nenhuma série em andamento agora.'
    },
    {
      id: 'proximas',
      title: 'Próximas',
      order: 'order-2 lg:order-3',
      items: upNext.filter(matchesFilters),
      render: (s, i) => seriesCard(s, i, true),
      empty: 'Nenhuma partida agendada para os filtros escolhidos.'
    }
  ];

  // Encerradas e Próximas: dias disponíveis no seletor e cards só do dia escolhido
  for (const col of columns) {
    if (!col.items) continue;
    col.days = [...new Set(col.items.map(dayOf).filter(Boolean))].sort();
    if (col.newestFirst) col.days.reverse();
    // Dia que sumiu da lista (outro filtro, nova atualização) volta para todas as datas
    const day = col.days.includes(dayFilter[col.id]) ? dayFilter[col.id] : 'all';
    col.cards = col.items.filter((s) => day === 'all' || dayOf(s) === day).map(col.render);
  }

  return (
    <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-screen">
      {/* HEADER DA PÁGINA */}
      <div className="mb-8 pb-6 border-b border-line">
        <h1 className="text-2xl sm:text-3xl font-semibold text-white font-serif tracking-tight flex items-center gap-2.5">
          <Swords className="w-7 h-7 text-amber-500" aria-hidden="true" />
          <span>Partidas & séries profissionais</span>
        </h1>
        <p className="text-gray-400 text-xs sm:text-sm mt-1">
          Séries encerradas com replay e draft, as que estão em andamento e a agenda dos próximos jogos.
        </p>
      </div>

      {/* BARRA DE FILTROS (vale para as três colunas) */}
      <div className="mb-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="filtro-campeonato" className="block text-[11px] font-medium text-gray-400 mb-1">Filtrar por campeonato</label>
          <select
            id="filtro-campeonato"
            value={selectedTournament}
            onChange={(e) => setSelectedTournament(e.target.value)}
            className="w-full bg-surface-2 border border-line rounded-2xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500 dark:focus:border-amber-500/50 shadow-sm"
          >
            <option value="all">Todos os campeonatos</option>
            {tournamentsList.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filtro-time" className="block text-[11px] font-medium text-gray-400 mb-1">Filtrar por time</label>
          <select
            id="filtro-time"
            value={selectedTeam}
            onChange={(e) => setSelectedTeam(e.target.value)}
            className="w-full bg-surface-2 border border-line rounded-2xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500 dark:focus:border-amber-500/50 shadow-sm"
          >
            <option value="all">Todos os times</option>
            {teamsList.map((tm) => (
              <option key={tm} value={tm}>{tm}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="busca-partidas" className="block text-[11px] font-medium text-gray-400 mb-1">Busca rápida</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="busca-partidas"
              type="text"
              placeholder="Digite time ou torneio..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-surface-2 border border-line rounded-2xl pl-8 pr-3.5 py-2 text-xs text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 dark:focus:border-amber-500/50 shadow-sm"
            />
          </div>
        </div>
      </div>

      {/* TRÊS COLUNAS: ENCERRADAS · EM ANDAMENTO · PRÓXIMAS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {columns.map((col) => (
          <section key={col.id} id={col.id} aria-labelledby={`${col.id}-titulo`} className={`${col.order} scroll-mt-24 flex flex-col gap-3 min-w-0`}>
            <div className="flex items-center gap-2.5 pb-2 border-b border-line">
              {col.live && (
                <span className={`w-2 h-2 rounded-full ${col.cards.length ? 'bg-red-500 animate-pulse' : 'bg-gray-600'}`} aria-hidden="true" />
              )}
              <h2 id={`${col.id}-titulo`} className="dota-heading text-xs">{col.title}</h2>
              <span className="font-mono tabular-nums text-[11px] text-gray-400 bg-surface-2 border border-line px-2 py-0.5 rounded-full">
                {col.cards.length}
              </span>
              {col.days && (
                <>
                  <label htmlFor={`${col.id}-dia`} className="sr-only">Dia das partidas {col.title.toLowerCase()}</label>
                  <select
                    id={`${col.id}-dia`}
                    value={col.days.includes(dayFilter[col.id]) ? dayFilter[col.id] : 'all'}
                    onChange={(e) => setDayFilter((cur) => ({ ...cur, [col.id]: e.target.value }))}
                    className="ml-auto max-w-[55%] bg-surface-2 border border-line hover:border-line-strong rounded-xl px-2.5 py-1 text-xs text-white tabular-nums focus:outline-none focus:border-blue-500 dark:focus:border-amber-500/50"
                  >
                    <option value="all">Todas as datas</option>
                    {col.days.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
                  </select>
                </>
              )}
            </div>
            {col.cards.length ? col.cards : (
              <div className="rounded-2xl border border-dashed border-line p-6 text-center text-xs text-gray-400">
                {col.empty}
              </div>
            )}
          </section>
        ))}
      </div>

      {preview && <MatchPreviewModal match={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}

/** Série da OpenDota (encerrada ou incompleta) ou partida da agenda. */
function SeriesCard({ s, isUpcoming, liveGames, onOpen }) {
  const tA = s.team1_name || s.timeA || 'Team 1';
  const tB = s.team2_name || s.timeB || 'Team 2';
  const scoreA = s.score_team1 ?? s.scoreA ?? 0;
  const scoreB = s.score_team2 ?? s.scoreB ?? 0;
  const tourney = s.league_name || s.tourneyName || s.stage || 'Torneio oficial';
  // Série da OpenDota ainda incompleta (ex.: 1x0 numa MD3): sem vencedor
  const inProgress = !isUpcoming && isSeriesOngoing(s);
  // Parada há mais de 30 min sem mapa ao vivo: a OpenDota atrasou o resultado
  const waiting = inProgress && isStaleBetweenMaps(s) && !findLiveGameFor(s, liveGames);
  const isWinnerA = !isUpcoming && !inProgress && scoreA > scoreB;
  const isWinnerB = !isUpcoming && !inProgress && scoreB > scoreA;
  const formatLabel = String(s.formato || s.stage || seriesTypeLabel(s.series_type)).replace(/^BO(\d)$/i, 'MD$1');
  const hasStarted = isUpcoming && Boolean(s.timestamp) && s.timestamp * 1000 <= Date.now();

  return (
    <button
      type="button"
      onClick={onOpen}
      className="tilt-card glass-panel hover:bg-surface-2 border border-line hover:border-blue-500/50 dark:hover:border-white/20 rounded-3xl p-5 transition-colors shadow-xl group flex flex-col justify-between text-left cursor-pointer"
    >
      <div className="w-full">
        <div className="flex items-center justify-between text-xs text-gray-400 mb-3 border-b border-line pb-2">
          <span className={CARD_TITLE}>{tourney}</span>
          <span className="font-mono text-gray-400 font-medium bg-surface-2 border border-line px-2 py-0.5 rounded-lg">
            {formatLabel}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 py-2">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <TeamLogo teamName={tA} teamId={s.team1_id || s.preferredIdA} logoUrl={s.team1_logo || s.logoA} className="w-7 h-7" />
            <span className={`text-xs font-medium leading-tight break-words line-clamp-2 ${isWinnerA ? 'text-blue-600 dark:text-amber-400 font-semibold' : 'text-white'}`}>
              {tA}
            </span>
          </div>

          <div className="font-mono tabular-nums font-semibold text-xs px-3 py-1 bg-surface-2 rounded-xl border border-line text-white shadow-inner">
            {isUpcoming ? 'VS' : `${scoreA} - ${scoreB}`}
          </div>

          <div className="flex items-center gap-2.5 flex-1 justify-end min-w-0">
            <span className={`text-xs font-medium leading-tight break-words line-clamp-2 text-right ${isWinnerB ? 'text-blue-600 dark:text-amber-400 font-semibold' : 'text-white'}`}>
              {tB}
            </span>
            <TeamLogo teamName={tB} teamId={s.team2_id || s.preferredIdB} logoUrl={s.team2_logo || s.logoB} className="w-7 h-7" />
          </div>
        </div>
      </div>

      <div className="w-full mt-4 pt-3 border-t border-line flex items-center justify-between text-xs">
        {isUpcoming ? (
          <>
            <span className="flex items-center gap-1.5 text-white font-mono font-medium">
              <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" aria-hidden="true" />
              {s.startTime || 'Horário a definir'}
            </span>
            <span className={CARD_LINK}>
              <span>{hasStarted ? 'Em andamento · Jogadores' : 'Jogadores no torneio'}</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </>
        ) : (
          <>
            <span className={inProgress && !waiting ? 'text-red-500 font-medium flex items-center gap-1.5' : 'text-gray-400'}>
              {inProgress && !waiting && <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />}
              {inProgress ? (waiting ? 'Aguardando resultado' : 'Em andamento') : s.startTime ? new Date(s.startTime * 1000).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : 'Recentemente'}
            </span>
            <span className={CARD_LINK}>
              <span>Ver replay & draft</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </>
        )}
      </div>
    </button>
  );
}

/** Série começada ou recém-encerrada, com o placar da Liquipedia. */
function OngoingCard({ match: m, liveGame, onOpenLive, onOpenPreview }) {
  const done = Boolean(m.isCompleted || m.winner);
  const { a: scoreA, b: scoreB, winA: leadA, winB: leadB, walkover } = wikiScore(m);
  const status = liveGame ? 'Ao vivo' : done ? 'Encerrada' : 'Em andamento';

  const body = (
    <>
      <div className="flex items-center justify-between text-xs text-gray-400 mb-3 border-b border-line pb-2">
        <span className={CARD_TITLE}>{m.tourneyName}</span>
        <span className="font-mono text-gray-400 font-medium bg-surface-2 border border-line px-2 py-0.5 rounded-lg">{String(m.formato || '').replace(/^BO(\d)$/i, 'MD$1')}</span>
      </div>
      <div className="flex items-center justify-between gap-3 py-2">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <TeamLogo teamName={m.timeA} logoUrl={m.logoA} className="w-7 h-7" />
          <span className={`text-xs leading-tight break-words line-clamp-2 ${leadA ? 'text-white font-semibold' : 'text-gray-400 font-medium'}`}>{m.timeA}</span>
        </div>
        <div className="font-mono tabular-nums font-semibold text-xs px-3 py-1 bg-surface-2 rounded-xl border border-line text-white shadow-inner">
          {scoreA} - {scoreB}
        </div>
        <div className="flex items-center gap-2.5 flex-1 justify-end min-w-0">
          <span className={`text-xs leading-tight break-words line-clamp-2 text-right ${leadB ? 'text-white font-semibold' : 'text-gray-400 font-medium'}`}>{m.timeB}</span>
          <TeamLogo teamName={m.timeB} logoUrl={m.logoB} className="w-7 h-7" />
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-xs">
        <span className={`flex items-center gap-1.5 font-medium ${done ? 'text-gray-400' : 'text-red-500'}`}>
          {!done && <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />}
          {status}
        </span>
        {liveGame ? (
          <span className={CARD_LINK}>Ver partida ao vivo <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" /></span>
        ) : (
          <span className={CARD_LINK}>
            {!walkover && scoreA + scoreB > 0 ? 'Ver mapas jogados' : done ? 'Jogadores no torneio' : 'Intervalo · Jogadores'} <ChevronRight className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
    </>
  );

  // Borda vermelha só enquanto a série está no ar; encerrada fica neutra (Live Red Rule)
  const cls = `tilt-card glass-panel group border ${done ? 'border-line' : 'border-red-500/40'} rounded-3xl p-5 shadow-xl flex flex-col justify-between cursor-pointer`;
  if (liveGame) {
    return (
      <button type="button" onClick={() => onOpenLive(liveGame)} className={`${cls} text-left hover:border-blue-500/50 dark:hover:border-white/20 transition-colors`}>
        {body}
      </button>
    );
  }
  // Sem mapa ao vivo (intervalo ou recém-encerrada): estatísticas dos jogadores no torneio
  return (
    <button type="button" onClick={() => onOpenPreview(m)} className={`${cls} text-left hover:border-blue-500/50 dark:hover:border-white/20 transition-colors`}>
      {body}
    </button>
  );
}
