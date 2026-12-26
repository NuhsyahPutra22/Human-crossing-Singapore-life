import { describe, expect, it } from 'vitest'
import { newLife, endDay } from '../src/game/sim'
import { buyFrom, canMake, make, residents, sell, worth } from '../src/game/market'
import { MAKES } from '../src/config/market'
import { DISTRICTS, SITES } from '../src/config/districts'
import { buildDistrict, MAZE } from '../src/world/districts'
import { findPath, makeGrid } from '../src/world/path'
import { orbsFor } from '../src/world/Fun'
import { bizRent, demand, expand, openBiz, sitesOf, unitsFree } from '../src/game/company'
import { shopfronts, SPOTS } from '../src/game/spots'
import { clean, newCode, tidyCode, PHRASES } from '../src/net/protocol'
import { upgrade } from '../src/game/service'
import { seeded } from '../src/game/rng'
const mk = () => { const l = newLife({ mode: 'realistic', background: 'middle', culture: 'indian', diet: 'none', sex: 'female', given: 'Devi', surname: 'Nair' }, seeded(4), 4); l.me.ageM = 360; l.queue = []; l.cash = 300000; l.minute = 540; l.needs.energy = 100; l.ns.phase = 'done'; l.skills = { knowledge: 90, fitness: 90, social: 50, creativity: 90, cooking: 90 }; return l }
describe('districts', () => {
  for (const D of DISTRICTS) it(`${D.name}: everything can be walked to`, () => {
    const cs = buildDistrict(D.id, []).colliders, g = makeGrid(cs), solid = (x: number, z: number) => cs.some(c => !c.ghost && (c.y0 ?? 0) < 1.6 && (c.y1 ?? 3) > 0.2 && Math.abs(x - c.x) < c.w / 2 + 0.33 && Math.abs(z - c.z) < c.d / 2 + 0.33); expect(solid(...D.at.mrt)).toBe(false)
    for (const s of SPOTS.filter(s => s.scene === D.id && s.id !== D.id + ':maze')) { let ok = false; for (let a = 0; a < 24 && !ok; a++) for (const R of [0, 0.8, (s.r ?? 1.4)]) { const x = s.x + Math.cos(a / 24 * 6.283) * R, z = s.z + Math.sin(a / 24 * 6.283) * R; if (Math.abs(x) > D.half[0] || Math.abs(z) > D.half[1] || solid(x, z)) continue; if (findPath(g, D.at.mrt, [x, z]).length) { ok = true; break } } expect(ok, s.id).toBe(true) }
    expect(orbsFor(3, 2, cs, [D.half[0] - 2, D.half[1] - 2]).length).toBeGreaterThan(7)
  })
  it('the maze can be solved', () => { const seen = new Set(['4,8']), q = [[4, 8]]; while (q.length) { const [i, j] = q.shift()!; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, k = x + ',' + y; if (MAZE[y]?.[x] && MAZE[y][x] !== '#' && !seen.has(k)) { seen.add(k); q.push([x, y]) } } } expect(seen.has('3,5')).toBe(true) })
})
describe('community market', () => {
  it('making costs money and time, and skill opens better goods', () => { const l = mk(); expect(make(l, 'kueh')).toBeGreaterThan(5); expect(l.cash).toBe(299994); l.skills.creativity = 5; expect(canMake(l, 'chest')).toContain('creativity 65'); expect(make(l, 'chest')).toBe(0) })
  it('pays best where people love a good, and high prices sell less', () => { const l = mk(); let love = 0, cool = 0; for (let d = 0; d < 60; d++) { l.day = d; love += worth(l, 'kueh', 'cempaka'); cool += worth(l, 'kueh', 'angsa') } expect(love).toBeGreaterThan(cool * 1.5); const run = (k: number) => { const a = mk(); a.goods = { kueh: 60 }; return sell(a, 'cempaka', { kueh: worth(a, 'kueh', 'cempaka') * k }, 0.8).n }; expect(run(0.7)).toBeGreaterThan(run(1)); expect(run(1)).toBeGreaterThan(run(1.4)); expect(run(1)).toBeGreaterThan(4); expect(run(3)).toBe(0) })
  it('never sells more than you have, or buys more than a neighbour has', () => { const l = mk(); l.goods = { tarts: 2 }; const x = sell(l, 'cempaka', { tarts: 1 }, 1); expect(x.n).toBe(2); expect(l.goods.tarts).toBe(0); const o = residents(l, 'angsa')[0]; for (let i = 0; i < 12; i++) buyFrom(l, 'angsa', o.key); expect(l.goods[o.id]).toBe(o.left); expect(buyFrom(l, 'angsa', 'nonsense')).toBe(false) })
  it('is a modest side income, not a money machine', () => { const l = mk(); let made = 0; const start = l.cash; for (let d = 0; d < 40; d++) { l.day = d; l.minute = 540; l.needs.energy = 100; for (const m of MAKES) while (!canMake(l, m.id) && l.minute < 900) { make(l, m.id); l.minute += m.minutes; made++ } l.minute = 960; sell(l, DISTRICTS[d % 3].id, {}, 0.9) } const per = (l.cash - start) / 40; expect(made).toBeGreaterThan(40); expect(per).toBeGreaterThan(20); expect(per).toBeLessThan(600) })
})
describe('branches', () => {
  it('each district changes customers and rent', () => { const l = mk(), b = openBiz(l, 'cafe', 'Kopi Sudut', 20000, seeded(1), 'cempaka'); expect(sitesOf(b)).toEqual(['cempaka']); const d = demand(l, b), rent = bizRent(l, b); b.sites = ['angsa']; expect(demand(l, b)).toBeLessThan(d); expect(bizRent(l, b)).toBeLessThan(rent); expand(l, b, 'orchard'); expect(sitesOf(b)).toEqual(['angsa', 'orchard']); expect(shopfronts(l, 'orchard')[0].name).toBe('Kopi Sudut'); expect(shopfronts(l, 'town').length).toBe(0); expect(unitsFree(l, 'orchard')).toBe(2) })
  it('old businesses stay in Rintis', () => { const l: any = mk(), b = openBiz(l, 'cafe', 'Old Shop', 9000, seeded(1)); b.outlets = 3; delete b.sites; for (const k of ['goods', 'bought', 'marketRep', 'marketDay', 'visited', 'door']) delete l[k]; const n = upgrade(l); expect(sitesOf(n.biz[0])).toEqual(['town', 'town', 'town']); expect(shopfronts(n)[0].name).toBe('Old Shop'); endDay(n, seeded(2)); expect(SITES.length).toBe(4) })
})
describe('messages from other players', () => {
  it('drops nonsense and trims anything odd', () => {
    for (const x of [null, 5, 'hi', {}, { t: 'eval' }, { t: 'sold', ok: true, item: 'gold', kind: 'goods' }]) expect(clean(x)).toBeNull()
    const i: any = clean({ t: 'info', info: { name: '<img src=x onerror=1>' + 'a'.repeat(90), age: 1e9, look: { skin: 'url(x)', style: 'nope' }, hat: '../x' } }); expect(i.info.name).not.toMatch(/[<>=]/); expect(i.info.name.length).toBeLessThanOrEqual(14); expect(i.info.age).toBe(1400); expect(i.info.look.skin).toMatch(/^#/); expect(i.info.hat).toBe('')
    const p: any = clean({ t: 'pos', s: 'town', x: NaN, y: Infinity, z: '4', r: 0, v: 9e9, c: 'tank' }); for (const k of ['x', 'y', 'z', 'v']) expect(Number.isFinite(p[k])).toBe(true); expect(p.c).toBe('')
    const s: any = clean({ t: 'stall', list: [{ id: 'a', kind: 'goods', item: 'kueh', price: -50, left: 1e6 }, { kind: 'bag', item: 'house' }, null], shops: 'x' }); expect(s.list).toEqual([{ id: 'a', kind: 'goods', item: 'kueh', price: 1, left: 99 }]); expect(s.shops).toEqual([]); expect((clean({ t: 'say', n: 99 }) as any).n).toBe(PHRASES.length - 1)
  })
  it('makes codes that are easy to read out', () => { for (let i = 0; i < 200; i++) { const c = newCode(); expect(tidyCode(c)).toBe(c); expect(c).not.toMatch(/[IO01]/) } expect(tidyCode(' ab-cde ')).toBe('ABCDE') })
})
