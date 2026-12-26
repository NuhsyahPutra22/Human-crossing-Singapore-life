import { describe, expect, it } from 'vitest'
import { advanceMonth, endDay, hire, netWorth, newLife, skipTo, succeed } from '../src/game/sim'
import { bookWedding, canCommit, commit, dateBlock, dateScore, divorce, marry, match, mayDate, newFriend, open, partner, profiles, propose, proposeBlock, reconcile, separate } from '../src/game/love'
import { addChild, birth, canSwitch, careDecay, familyMonth, finishAdoption, fussy, household, householdCosts, myKids, switchTo, tryBlock } from '../src/game/household'
import { heirsOf, makePerson, relationTo } from '../src/game/family'
import { FAMILY_EVENTS, LOVE } from '../src/config/family'
import { whereIs } from '../src/world/schedule'
import { seeded } from '../src/game/rng'
import type { Life } from '../src/game/types'
const mk = (age = 336, sex: 'male' | 'female' = 'female', seed = 5) => { const l = newLife({ mode: 'realistic', background: 'middle', culture: 'chinese', diet: 'none', sex, given: 'Mei', surname: 'Tan' }, seeded(seed), seed); l.me.ageM = age; l.me.likes = 'all'; l.queue = []; l.people.forEach(p => { if (['mother', 'father'].includes(p.rel)) p.ageM = age + 330 }); l.school.quals = ['sec', 'poly']; l.ns.phase = 'done'; hire(l, 'itsupport'); l.cash = 80000; return l }
const wed = (l: Life, sex: 'male' | 'female' = 'male') => { const r = seeded(3), p = makePerson(r, 'malay', 'friend', l.me.ageM + 10, sex, { likes: 'all', bond: 80, given: 'Danial' }); l.people.push(p); commit(l, p); l.love.trust = 80; propose(l, 'simple'); bookWedding(l, 'garden', 60, 'white', 1); marry(l, 1); return p }
describe('romance rules', () => {
  it('is only ever between adults close in age who are not family', () => {
    const l = mk(17 * 12), r = seeded(1); for (const p of l.people) expect(mayDate(l, p)).toBe(false); expect(profiles(l)).toEqual([])
    l.me.ageM = 40 * 12; const teen = makePerson(r, 'mixed', 'friend', 17 * 12 + 11, 'male', { bond: 100, likes: 'all' }); expect(mayDate(l, teen)).toBe(false); expect(open(l, teen)).toBe(false); expect(dateBlock(l, teen)).toBeTruthy()
    l.me.ageM = 19 * 12; const older = makePerson(r, 'mixed', 'friend', 26 * 12, 'male', { likes: 'all' }); expect(mayDate(l, older)).toBe(false); for (const p of l.people.filter(p => p.line === 'family')) { p.ageM = 19 * 12; expect(mayDate(l, p)).toBe(false) }
    for (let a = 18; a < 90; a++) { l.me.ageM = a * 12; for (let m = 0; m < 12; m += 3) { l.month = m; for (const p of profiles(l)) { expect(p.ageM).toBeGreaterThanOrEqual(LOVE.minAge * 12); expect(mayDate(l, p)).toBe(true) } } }
    for (let i = 0; i < 50; i++) expect(newFriend(l, r, 'x').ageM).toBeGreaterThanOrEqual(216)
  })
  it('respects a no, and needs time before a proposal', () => { const l = mk(), r = seeded(2), p = makePerson(r, 'mixed', 'friend', 330, 'male', { bond: 60, likes: 'men' }); l.people.push(p); expect(dateBlock(l, p)).toContain('friends'); expect(canCommit(l, p)).toBe(false); p.likes = 'all'; expect(dateBlock(l, p)).toBeNull(); dateScore(l, p, 'pond', 1); expect(dateBlock(l, p)).toContain('already'); l.dated = []; dateScore(l, p, 'pond', 1); expect(canCommit(l, p)).toBe(true); commit(l, p); expect(proposeBlock(l)).toContain('time'); expect(match(l, p)).toBeLessThanOrEqual(100) })
})
describe('family life', () => {
  it('marriage, birth, separation and divorce keep everyone sane', () => {
    const l = mk(), r = seeded(8), p = wed(l); expect(p.rel).toBe('husband'); expect(p.hh).toBe(true); expect(tryBlock(l)).toBeNull(); l.trying = true; let g = 0; while (!l.queue.some(q => q.kind === 'birth') && g++ < 100) familyMonth(l, r, true); birth(l, r, [{ given: 'Ada', sex: 'female' }]); const k = myKids(l)[0]; expect(k.rel).toBe('daughter'); expect(l.familyLeave).toBe(12); expect(household(l).length).toBe(2); expect(householdCosts(l)).toBeGreaterThan(200)
    careDecay(l, 900); expect(fussy(l)?.id).toBe(k.id); separate(l); expect(household(l).length).toBe(1); reconcile(l); separate(l); const before = l.cash + l.savings; divorce(l); expect(l.cash + l.savings).toBeCloseTo(before / 2, -1); expect(p.rel).toBe('friend'); expect(partner(l)).toBeUndefined(); expect(k.kid!.other).toBe(p.id)
  })
  it('same-sex couples and single people can adopt', () => { const l = mk(); const p = wed(l, 'female'); expect(p.rel).toBe('wife'); expect(tryBlock(l)).toContain('Adoption'); finishAdoption(l, seeded(1), { given: 'Kai', sex: 'male', ageM: 40 }); expect(myKids(l)[0].rel).toBe('son'); const s = mk(); finishAdoption(s, seeded(1), { given: 'Kai', sex: 'male', ageM: 40 }); expect(heirsOf(s)[0].given).toBe('Kai') })
  it('knows grandchildren, in-laws and spouses from both sides', () => { const l = mk(700), r = seeded(4), p = wed(l), k = addChild(l, r, { given: 'Ada', sex: 'female', ageM: 360 }), g = makePerson(r, 'chinese', 'relative', 24, 'male', { line: 'family', parent: k.id }); l.people.push(g); expect(relationTo(l.me, g, l.people)).toBe('grandson'); switchTo(l, p.id, r); const old = l.people.find(x => x.given === 'Mei')!; expect(old.rel).toBe('wife'); expect(l.people.find(x => x.id === k.id)!.rel).toBe('daughter'); expect(l.people.find(x => x.id === g.id)!.rel).toBe('grandson'); expect(l.love.partner).toBe(old.id); expect(l.love.stage).toBe('married') })
  it('switching there and back returns you to your own life', () => { const l = mk(), r = seeded(6), p = wed(l), id = l.me.id; l.job!.rank = 2; l.skills.cooking = 77; const cash = l.cash, w = netWorth(l); switchTo(l, p.id, r); expect(l.me.id).toBe(p.id); expect(l.cash).toBe(cash); expect(l.people.some(x => x.id === p.id)).toBe(false); for (let i = 0; i < 12; i++) advanceMonth(l, r, { ageing: true, payFactor: 1, auto: true }); l.queue = []; expect(canSwitch(l, l.people.find(x => x.id === id))).toBe(true); switchTo(l, id, r); expect(l.me.id).toBe(id); expect(l.job!.rank).toBe(2); expect(l.skills.cooking).toBe(77); expect(l.job!.months).toBeGreaterThanOrEqual(12); expect(Number.isFinite(w)).toBe(true) })
  it('playing as a child gives a child’s life', () => { const l = mk(), r = seeded(6); wed(l); const k = addChild(l, r, { given: 'Ada', sex: 'female', ageM: 100 }); switchTo(l, k.id, r); expect(l.school.stage).toBe('primary'); expect(l.job).toBeNull(); expect(l.people.find(p => p.given === 'Mei')!.rel).toBe('mother'); expect(l.people.find(p => p.given === 'Danial')!.rel).toBe('father'); for (const p of l.people) expect(mayDate(l, p)).toBe(false); for (let i = 0; i < 80; i++) advanceMonth(l, r, { ageing: true, payFactor: 1, auto: true }); expect(l.queue.some(q => q.kind === 'psle')).toBe(true); expect(l.cash).toBeGreaterThanOrEqual(0) })
})
it('forty families run for a hundred years without breaking', () => {
  for (let s = 1; s <= 40; s++) { const r = seeded(s); let l = mk(300, s % 2 ? 'male' : 'female', s), gens = 0; l.me.ageM = 300
    for (let m = 0; m < 1200; m += 6) {
      while (l.queue.length) { const q = l.queue[0]; if (q.kind === 'final') break; l.queue.shift(); if (q.kind === 'birth') birth(l, r, [{ given: 'Kid' + m, sex: r() < 0.5 ? 'male' : 'female' }]) }
      if (l.queue[0]?.kind === 'final') { const h = heirsOf(l)[0]; if (!h) break; l = succeed(l, h.id, r); gens++; expect(l.people.filter(p => p.id === l.me.id).length).toBe(0); if (l.me.ageM < 200) l.me.ageM = 220 }
      if (l.me.ageM > 264 && l.love.stage === 'none' && l.me.ageM < 500) { l.cash += 9000; wed(l, l.me.sex === 'male' ? 'female' : 'male') } if (l.love.stage === 'married' && myKids(l).length < 2) l.trying = true
      skipTo(l, l.me.ageM + 6, r); if (!l.queue.length) endDay(l, r); for (const p of l.people) if (p.line === 'family') { expect(p.rel, `${s}/${m} ${p.given}`).not.toBe('self'); whereIs(p, l) }
      expect(Number.isFinite(l.cash)).toBe(true); expect(l.cash).toBeGreaterThanOrEqual(-1)
    } if (s === 1) expect(gens).toBeGreaterThan(0) }
}, 60000)
it('every family event has at least two choices', () => { for (const e of FAMILY_EVENTS) expect(e.choices.length).toBeGreaterThan(1) })
