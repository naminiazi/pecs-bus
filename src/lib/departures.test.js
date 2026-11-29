// Run with: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addDays, runsOn, nextDepartures, formatTime, normalize, pecsNow } from './departures.js'

const weekdays = { days: [1, 1, 1, 1, 1, 0, 0], start: '20261028', end: '20261218', added: [], removed: [] }
const sundays = { days: [0, 0, 0, 0, 0, 0, 1], start: '20261028', end: '20261218', added: [], removed: [] }

test('addDays crosses month and year boundaries', () => {
  assert.equal(addDays('20261130', 1), '20261201')
  assert.equal(addDays('20270101', -1), '20261231')
})

test('runsOn follows the weekly pattern', () => {
  assert.equal(runsOn(weekdays, '20261130'), true) // Monday
  assert.equal(runsOn(weekdays, '20261129'), false) // Sunday
  assert.equal(runsOn(sundays, '20261129'), true)
})

test('runsOn respects the validity period', () => {
  assert.equal(runsOn(weekdays, '20261221'), false) // Monday, after end date
})

test('runsOn respects holiday exceptions', () => {
  const holiday = { ...weekdays, removed: ['20261130'] }
  assert.equal(runsOn(holiday, '20261130'), false)
  const extra = { ...sundays, added: ['20261130'] }
  assert.equal(runsOn(extra, '20261130'), true)
})

test('nextDepartures returns only future departures of active services, sorted', () => {
  const services = { M: weekdays, V: sundays }
  const rows = [
    [8 * 3600, '1', 'Kertváros', 'M'],
    [9 * 3600, '2', 'Uránváros', 'M'],
    [9 * 3600 + 600, '3', 'Árkád', 'V'],
  ]
  const now = { ymd: '20261130', seconds: 8 * 3600 + 60 } // Monday 08:01
  const result = nextDepartures(rows, services, now)
  assert.deepEqual(result.map((d) => d.routeId), ['2'])
  assert.equal(result[0].time, '09:00')
  assert.equal(result[0].minutes, 59)
})

test('nextDepartures passes the shape id through', () => {
  const services = { M: weekdays }
  const rows = [[9 * 3600, '2', 'Uránváros', 'M', '42']]
  const now = { ymd: '20261130', seconds: 8 * 3600 }
  assert.equal(nextDepartures(rows, services, now)[0].shapeId, '42')
})

test('nextDepartures includes trips after midnight from yesterday', () => {
  const services = { V: sundays }
  const rows = [[24 * 3600 + 30 * 60, '1', 'Kertváros', 'V']] // "24:30" on Sunday's service
  const now = { ymd: '20261130', seconds: 10 * 60 } // Monday 00:10
  const result = nextDepartures(rows, services, now)
  assert.equal(result.length, 1)
  assert.equal(result[0].time, '00:30')
  assert.equal(result[0].minutes, 20)
})

test('formatTime wraps past midnight', () => {
  assert.equal(formatTime(90600), '01:10')
})

test('normalize removes Hungarian accents', () => {
  assert.equal(normalize('Széchenyi tér'), 'szechenyi ter')
  assert.equal(normalize('Őz utca'), 'oz utca')
})

test('pecsNow uses Budapest time', () => {
  // 2026-11-29 23:30 UTC is already 00:30 on the 30th in Budapest (UTC+1 in winter)
  const now = pecsNow(new Date('2026-11-29T23:30:00Z'))
  assert.equal(now.ymd, '20261130')
  assert.equal(now.seconds, 30 * 60)
})
