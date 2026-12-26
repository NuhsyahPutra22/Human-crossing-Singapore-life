import { describe, expect, it } from 'vitest'
import { seeded } from '../src/game/rng'
import { cpfFor, enrol, finishShift, heirsOf, hire, incomeTax, newLife, sitPaper, skipTo, succeed, endDay, netWorth, courseOffer } from '../src/game/sim'
import { lesson, tickets, interview, marking } from '../src/game/questions'
import type { Background, Life, Mode } from '../src/game/types'
const start = (seed: number, bg: Background = 'middle', mode: Mode = 'realistic') => newLife({ mode, background: bg, culture: (['malay', 'chinese', 'indian', 'mixed'] as const)[seed % 4], diet: 'halal', sex: seed % 2 ? 'male' : 'female', given: 'Test', surname: 'Tan' }, seeded(seed), seed)
const dead = (l: Life) => l.queue[0]?.kind === 'final'
function resolve(l: Life) { while (l.queue.length && l.queue[0].kind !== 'final') { const q = l.queue.shift()!; if (q.kind === 'psle' || q.kind === 'secexam') sitPaper(l, q.kind, 0.75); if (q.kind === 'enlist') enlist(l, seeded(l.seed)); if (q.kind === 'vocation') post(l, 'medic'); if (q.kind === 'pathway' || q.kind === 'graduate') { for (const c of ['uni', 'poly', 'ite'] as const) if (courseOffer(l, c).ok) { enrol(l, c); break } } } }
describe('money', () => {
  it('uses the 37% CPF rate and the wage ceiling', () => { const c = cpfFor(3000, 30); expect([c.employee, c.employer]).toEqual([600, 510]); expect(cpfFor(20000, 30).total).toBe(2960); expect(c.oa + c.sa + c.ma).toBeCloseTo(c.total) })
  it('taxes progressively', () => { expect(incomeTax(20000)).toBe(0); expect(incomeTax(41000)).toBe(550); expect(incomeTax(81000)).toBe(3350) })
})
describe('a whole life', () => {
  it('runs birth to old age for many families, always ending with sane numbers', () => {
    for (let s = 1; s <= 60; s++) {
      const r = seeded(s); let l = start(s, (['lower', 'middle', 'upper', 'wealthy', 'single', 'multi'] as const)[s % 6]), guard = 0
      while (!dead(l) && guard++ < 400) { resolve(l); if (dead(l)) break; if (l.me.ageM > 22 * 12 && !l.job && l.school.stage === 'none' && l.me.ageM < 780) hire(l, 'itsupport'); if (l.job && l.me.ageM > 780) { l.job = null; l.retired = true }; skipTo(l, l.me.ageM + 12, r) }
      expect(l.queue[0]?.kind).toBe('final')
      const y = l.me.ageM / 12; expect(y).toBeGreaterThan(74); expect(y).toBeLessThan(110)
      expect(l.school.psle).not.toBeNull(); expect(l.school.quals).toContain('sec')
      expect(Number.isFinite(netWorth(l))).toBe(true); expect(l.cash).toBeGreaterThanOrEqual(0)
      const h = heirsOf(l)[0]; if (h) { const n = succeed(l, h.id, r); expect(n.generation).toBe(2); expect(n.me.id).toBe(h.id); expect(n.people.some(p => p.id === h.id)).toBe(false); skipTo(n, n.me.ageM + 120, r) }
    }
  })
  it('heirs exist for families with siblings most of the time', () => { let has = 0, tot = 0; for (let s = 1; s < 40; s++) { const r = seeded(s), l = start(s, 'multi'); if (!l.people.some(p => p.rel === 'brother' || p.rel === 'sister')) continue; tot++; let g = 0; while (!dead(l) && g++ < 300) { resolve(l); if (dead(l)) break; skipTo(l, l.me.ageM + 12, r) } if (heirsOf(l).length) has++ } expect(has / tot).toBeGreaterThan(0.6) })
  it('pausing age still moves days and money', () => { const l = start(3); l.agePace = 0; const d = l.day; endDay(l, seeded(1)); expect(l.day).toBe(d + 1); expect(l.me.ageM).toBe(0) })
  it('promotes a strong worker', () => { const l = start(2); l.me.ageM = 300; hire(l, 'retail'); l.job!.months = 20; l.job!.perf = 80; finishShift(l, 1); expect(l.job!.rank).toBe(1) })
})
it('every question contains its answer once and has at least 3 options', () => { const r = seeded(9); for (let i = 0; i < 300; i++) for (const q of [...lesson(r, i % 4, 8), ...tickets(r), ...interview(r), ...marking(r)]) { expect(q.options.filter(o => o === q.answer).length).toBe(1); expect(new Set(q.options).size).toBe(q.options.length); expect(q.options.length).toBeGreaterThanOrEqual(3) } })
import { enlist, isLiable, newService, post, trainingDone, upgrade } from '../src/game/service'
import { buildShift } from '../src/game/shifts'
import { JOBS } from '../src/config/content'
import { VOCATIONS } from '../src/config/service'
import { jobCheck } from '../src/game/sim'
describe('National Service', () => {
  const live = (l: Life, r: () => number, to: number) => { let g = 0; while (l.me.ageM < to && g++ < 900 && !dead(l)) { while (l.queue.length && !dead(l)) { const q = l.queue.shift()!; if (q.kind === 'psle' || q.kind === 'secexam') sitPaper(l, q.kind, 0.7); if (q.kind === 'enlist') enlist(l, r); if (q.kind === 'vocation') post(l, 'medic') } skipTo(l, l.me.ageM + 1, r) } }
  it('calls up liable men once, for 24 months, and gives them back their life', () => { for (let s = 1; s < 30; s += 2) { const r = seeded(s), l = start(s); live(l, r, 217); expect(l.ns.phase).toBe('serving'); expect(l.job).toBeNull(); expect(jobCheck(l, JOBS[0])).toContain('After'); live(l, r, 216 + 30); expect(l.ns.phase).toBe('done'); expect(l.ns.rank).toBeGreaterThan(0); live(l, r, 41 * 12); expect(l.ns.cycles).toBe(6); expect(l.log.filter(x => x.text.startsWith('Enlisted')).length).toBe(1) } })
  it('leaves women and foreigners free', () => { for (const s of [2, 4]) { const r = seeded(s), l = start(s); live(l, r, 300); expect(l.ns.phase).toBe('none') } const l = start(3); l.status = 'foreign'; live(l, seeded(3), 300); expect(isLiable(l)).toBe(false); expect(l.ns.phase).toBe('none') })
  it('defers students until the course ends', () => { const r = seeded(5), l = start(5); let g = 0; while (l.me.ageM < 230 && g++ < 400) { while (l.queue.length) { const q = l.queue.shift()!; if (q.kind === 'psle' || q.kind === 'secexam') sitPaper(l, q.kind, 1); if (q.kind === 'pathway') { l.school.sec = 90; enrol(l, 'poly') } expect(q.kind).not.toBe('enlist') } skipTo(l, l.me.ageM + 1, r) } expect(l.school.stage).toBe('poly') })
  it('old saves gain the new fields', () => { const l: any = start(1); for (const k of ['status', 'ns', 'cover', 'card', 'loan', 'budget', 'drill']) delete l[k]; l.me.ageM = 360; const n = upgrade(l); expect(n.ns.phase).toBe('done'); expect(n.cover.health).toBe(false); expect(newService().phase).toBe('none') })
  it('training never breaks the needs range', () => { const l = start(1), r = seeded(2); l.me.ageM = 220; enlist(l, r); for (let i = 0; i < 40; i++) { trainingDone(l, i % 2, 'course', r); for (const v of Object.values(l.needs)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100) } } })
  it('every job and vocation has a real activity', () => { for (const k of [...JOBS.map(j => j.mini), ...VOCATIONS.map(v => v.mini)]) { if (k === 'delivery' || k === 'nav') continue; const m = buildShift(k); if (k !== 'ticket') expect(m.title, k).not.toBe('Support queue'); for (const s of m.spots ?? []) expect(s.bad).toBeGreaterThanOrEqual(0); for (const q of m.questions ?? []) { expect(q.options).toContain(q.answer); expect(q.options.length).toBeGreaterThanOrEqual(3) } } })
})
