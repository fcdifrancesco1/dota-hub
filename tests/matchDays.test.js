import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultDay, shiftDay, dayOf } from '../src/utils/matchDays.js';

const today = '2026-12-01';

test('encerradas abrem no dia anterior', () => {
  assert.equal(defaultDay(['2026-11-28', '2026-11-30', '2026-12-01'], 'finished', today), '2026-11-30');
});

test('encerradas sem jogo ontem: o dia mais recente antes de hoje', () => {
  assert.equal(defaultDay(['2026-11-27', '2026-11-29', '2026-12-01'], 'finished', today), '2026-11-29');
});

test('próximas abrem no dia seguinte', () => {
  assert.equal(defaultDay(['2026-12-01', '2026-12-02', '2026-12-05'], 'upcoming', today), '2026-12-02');
});

test('próximas sem jogo amanhã: o primeiro dia depois com partida', () => {
  assert.equal(defaultDay(['2026-12-01', '2026-12-04', '2026-12-09'], 'upcoming', today), '2026-12-04');
});

test('próximas só com jogos hoje: fica em hoje; sem dias, todas as datas', () => {
  assert.equal(defaultDay(['2026-12-01'], 'upcoming', today), '2026-12-01');
  assert.equal(defaultDay([], 'finished', today), 'all');
});

test('virada de mês e dia no horário de Brasília', () => {
  assert.equal(shiftDay('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDay('2026-03-01', -1), '2026-02-28');
  // 01/12 às 01:30 UTC ainda é 30/11 em Brasília
  assert.equal(dayOf({ timestamp: Date.parse('2026-12-01T01:30:00Z') / 1000 }), '2026-11-30');
});
