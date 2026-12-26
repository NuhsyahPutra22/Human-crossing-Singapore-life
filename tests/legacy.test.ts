import { describe, expect, it } from 'vitest'
import { advanceMonth, endDay, hire, netWorth, newLife, skipTo, succeed } from '../src/game/sim'
import { distantCousin, checkFeats, newWill, passDown, retirement, settle, sharesFor, signWill, legacyRank, topUp } from '../src/game/legacy'
import { heirsOf, makePerson } from '../src/game/family'
import { addChild } from '../src/game/household'
import { bookWedding, commit, marry, propose } from '../src/game/love'
import { openBiz } from '../src/game/company'
import { newProperty, sell, buy, quote } from '../src/game/property'
import { homeType } from '../src/config/housing'
import { startPlan } from '../src/game/plan'
import { invest, holdings } from '../src/game/wealth'
import { earn, level, rollDay, track, unlock } from '../src/game/fun'
import { QUESTS } from '../src/config/fun'
import { upgrade } from '../src/game/service'
import { seeded } from '../src/game/rng'
import type { Life } from '../src/game/types'
const mk = (age = 60, seed = 5) => { const l = newLife({ mode: 'realistic', background: 'middle', culture: 'malay', diet: 'halal', sex: 'female', given: 'Mei', surname: 'Tan' }, seeded(seed), seed); l.me.ageM = age * 12; l.queue = []; l.people.forEach(p => { p.ageM = Math.max(p.ageM, (age + 25) * 12); if (p.line === 'family') p.alive = false }); l.school.quals = ['sec', 'poly']; l.ns.phase = 'done'; l.cash = 100000; l.savings = 200000; return l }
const family = (l: Life) => { const r = seeded(3), p = makePerson(r, 'malay', 'friend', l.me.ageM + 10, 'male', { likes: 'all', bond: 80, given: 'Danial' }); l.people.push(p); l.me.likes = 'all'; commit(l, p); l.love.trust = 80; propose(l, 'simple'); bookWedding(l, 'garden', 60, 'white', 1); marry(l, 1); const a = addChild(l, r, { given: 'Ada', sex: 'female', ageM: 360 }), b = addChild(l, r, { given: 'Bo', sex: 'male', ageM: 330 }); l.cash = 100000; l.savings = 200000; l.queue = []; return { p, a, b } }
const home = (l: Life, name: string, value = 500000) => { const h = newProperty('4room', name, value, startPlan('4room'), seeded(value)); l.homes.push(h); return h }
describe('estates', () => {
  it('shares always add up, with and without a will', () => {
    const l = mk(), { p, a, b } = family(l), sum = () => { const s = sharesFor(l); return Object.values(s.by).reduce((x, y) => x + y, 0) + s.charity }
    expect(sum()).toBeCloseTo(100); expect(sharesFor(l).by[p.id]).toBe(50); expect(sharesFor(l).by[a.id]).toBe(25)
    for (const split of ['equal', 'partner', 'custom'] as const) for (const charity of [0, 10, 50]) { l.will = { ...newWill(l), split, charity, shares: { [a.id]: 30, [b.id]: 10 } }; expect(sum()).toBeCloseTo(100) }
    expect(sharesFor(l).by[a.id]).toBeCloseTo(37.5); l.will = null; l.love = { ...l.love, stage: 'none', partner: null }; expect(sharesFor(l).by[a.id]).toBe(50)
  })
  it('never creates or loses money', () => {
    const l = mk(), { a, b } = family(l); home(l, 'Flat A'); home(l, 'Flat B', 400000); l.homeId = l.homes[0].id; invest(l, 'world', 50000); openBiz(l, 'hawker', 'Test Stall', 5000, seeded(1))
    for (const will of [null, { ...newWill(l), split: 'equal' as const, heir: a.id }, { ...newWill(l), charity: 20, heir: a.id, homes: { [l.homes[1].id]: b.id }, biz: { [l.biz[0].id]: 'sell' } }]) {
      l.will = will; const e = settle(l, a.id), money = e.rows.reduce((s, r) => s + r[1], 0), out = e.money + e.investments + e.charity + e.gifts.reduce((s, g) => s + g.value, 0) - e.gifts.reduce((s, g) => s + (g.what.includes('Flat B') ? 400000 : 0), 0)
      expect(out).toBeGreaterThan((money + holdings(l)) * 0.995 - 5); expect(out).toBeLessThan((money + holdings(l)) * 1.005 + 5); expect(e.forgiven).toBe(0)
    }
  })
  it('debts are paid from the estate and never passed to the family', () => {
    const l = mk(), { a } = family(l); l.cash = 0; l.savings = 0; l.cpf = { oa: 0, sa: 0, ma: 0, ra: 0 }; l.loan = { owed: 90000, monthly: 900 }; const e = settle(l, a.id); expect(e.forgiven).toBeGreaterThan(0); expect(e.money).toBe(0)
    const n = succeed(l, a.id, seeded(2)); expect(n.loan).toBeNull(); expect(n.cash).toBeGreaterThanOrEqual(0); expect(netWorth(n)).toBeGreaterThanOrEqual(0)
    home(l, 'Flat A', 300000); const e2 = settle(l, a.id); expect(e2.forgiven).toBe(0); expect(e2.sold).toContain('Flat A')
  })
  it('a will sends homes and businesses where you say', () => {
    const l = mk(), { a, b } = family(l); const h = home(l, 'Flat A'), k = home(l, 'Flat B', 510000), z = openBiz(l, 'cafe', 'Kopi Corner', 9000, seeded(1)); z.rating = 4; l.savings = 100000
    expect(signWill(l, { ...newWill(l), heir: a.id, homes: { [k.id]: b.id } })).toBe(true); const n = succeed(l, a.id, seeded(2)); expect(n.homes.map(x => x.id)).toEqual([h.id]); expect(n.biz[0].rating).toBe(4); expect(n.people.find(p => p.id === b.id)!.wealth).toBeGreaterThanOrEqual(500000); expect(n.will).toBeNull(); expect(n.heirlooms.length).toBe(1); expect(n.ancestors[0].line).toBeTruthy()
    l.will = null; expect(succeed(l, a.id, seeded(2)).biz[0].rating).toBeLessThan(4)
  })
  it('leaving someone out hurts, and an earlier share comes back later', () => { const l = mk(), { p, a, b } = family(l); l.will = { ...newWill(l), split: 'custom', shares: { [a.id]: 100 }, heir: a.id }; expect(settle(l, a.id).leftOut.sort()).toEqual([p.id, b.id].sort()); const n = succeed(l, a.id, seeded(2)); expect(n.people.find(x => x.id === b.id)!.bond).toBeLessThan(l.people.find(x => x.id === b.id)!.bond + 1); const dad = n.people.find(x => x.id === p.id)!; expect(dad.rel).toBe('father'); dad.wealth = 90000; dad.alive = false; expect(passDown(n, dad)).toBe(45000); expect(passDown(n, dad)).toBe(0) })
})
describe('generations', () => {
  it('runs for ten generations without breaking', () => {
    let l = mk(30), r = seeded(77)
    for (let g = 2; g <= 11; g++) { let guard = 0; while (!l.queue.some(q => q.kind === 'final') && guard++ < 400) { l.queue = l.queue.filter(q => q.kind === 'final'); if (years(l) > 28 && !heirsOf(l).length) addChild(l, r, { given: 'Kid' + g, sex: g % 2 ? 'male' : 'female' }); if (years(l) > 22 && !l.job && years(l) < 60) hire(l, 'itsupport'); skipTo(l, l.me.ageM + 12, r) } expect(l.queue[0].kind).toBe('final'); const h = heirsOf(l)[0] ?? distantCousin(l, r); l = succeed(l, h.id, r); expect(l.generation).toBe(g); expect(l.ancestors.length).toBe(g - 1); expect(Number.isFinite(netWorth(l))).toBe(true); expect(l.cash).toBeGreaterThanOrEqual(0) }
    expect(l.feats.some(f => f.id === 'gen5')).toBe(true); expect(legacyRank(l).points).toBeGreaterThan(80); expect(l.people.length).toBeLessThan(140); expect(JSON.stringify(l).length).toBeLessThan(400000)
  }, 60000)
})
const years = (l: Life) => Math.floor(l.me.ageM / 12)
describe('retirement', () => {
  it('saving more raises readiness, and waiting raises CPF payouts', () => { const l = mk(60); l.cpf.ra = 150000; const a = retirement(l); topUp(l, 50000); const b = retirement(l); expect(b.rows[0][1]).toBeGreaterThan(a.rows[0][1]); l.payFrom = 70; expect(retirement(l).rows[0][1]).toBeGreaterThan(b.rows[0][1]) })
  it('pays from the age you chose', () => { const l = mk(64), r = seeded(1); l.cpf.ra = 100000; l.payFrom = 67; const paid = () => l.ledger.some(x => x.text === 'Retirement payout'); while (l.me.ageM < 67 * 12 - 1) advanceMonth(l, r, { ageing: true, payFactor: 1, auto: true }); expect(paid()).toBe(false); for (let i = 0; i < 3; i++) advanceMonth(l, r, { ageing: true, payFactor: 1, auto: true }); expect(paid()).toBe(true) })
  it('gives a bonus for moving somewhere smaller', () => { const l = mk(62), h = home(l, 'Big flat', 700000); sell(l, h.id); expect(l.downsize).toBeTruthy(); const t = homeType('2room'), q = quote(l, t, 200000, 'resale', 1); buy(l, t, 'Small flat', 200000, 'resale', q, startPlan('2room'), seeded(4)); expect(l.ledger.some(x => x.text === 'Right-sizing bonus')).toBe(true); expect(l.downsize).toBeNull() })
})
describe('stars and missions', () => {
  it('gives three different missions a day that suit your age', () => { for (const age of [0.5, 2, 5, 9, 30, 80]) for (let d = 0; d < 40; d++) { const l = mk(30); l.me.ageM = Math.round(age * 12); l.day = d; l.fun.day = -1; rollDay(l); expect(l.fun.quests.length).toBe(3); const q = l.fun.quests.map(x => QUESTS.find(z => z.id === x.id)!); expect(new Set(q.map(x => x.kind)).size).toBe(3); q.forEach(x => { expect(age).toBeGreaterThanOrEqual(x.from ?? 0); expect(age).toBeLessThan(x.to ?? 999) }) } })
  it('pays each mission once', () => { const l = mk(30); l.fun.quests = [{ id: 'jump', n: 0, done: false }]; track(l, 'jump', 14); expect(l.fun.stars).toBe(0); track(l, 'jump'); const s = l.fun.stars; expect(s).toBe(32); track(l, 'jump', 50); expect(l.fun.stars).toBe(s) })
  it('unlocks only what you can afford', () => { const l = mk(30); expect(unlock(l, 'cap')).toBe(false); earn(l, 70); expect(level(l)).toBe(2); expect(unlock(l, 'cap')).toBe(true); expect(l.fun.stars).toBe(45); expect(l.fun.hat).toBe('cap'); unlock(l, 'cap'); expect(l.fun.hat).toBe(''); expect(l.fun.stars).toBe(45) })
  it('records family achievements once', () => { const l = mk(30); l.homes = []; home(l, 'x'); checkFeats(l); const n = l.feats.length; checkFeats(l); expect(l.feats.length).toBe(n); endDay(l, seeded(1)); expect(l.feats.filter(f => f.id === 'home').length).toBe(1) })
})
describe('old saves', () => {
  it('open with the new features ready and nothing lost', () => { const l: any = mk(40); for (const k of ['will', 'payFrom', 'downsize', 'bucket', 'album', 'trip', 'feats', 'heirlooms', 'fun']) delete l[k]; l.heirloom = 'Jade-green enamel mug'; const n = upgrade(l); expect(n.cash).toBe(l.cash); expect(n.fun.quests.length).toBe(3); expect(n.payFrom).toBe(65); expect(n.heirlooms.length).toBe(1); endDay(n, seeded(3)); expect(n.fun.day).toBe(n.day) })
})
