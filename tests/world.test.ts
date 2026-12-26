import { TRIPS, TRAVEL } from '../src/config/travel'
import { buildTrip } from '../src/world/trip'
import { CUP, PADS, STEPS } from '../src/world/decor'
import { orbsFor } from '../src/world/Fun'
import { describe, expect, it } from 'vitest'
import { buildTown, PLACES } from '../src/world/town'
import { findPath, makeGrid } from '../src/world/path'
import { ROOMS, builtRoom } from '../src/world/rooms'
it('every place in town can be reached on foot from home', () => { const t = buildTown(3), g = makeGrid(t.colliders); for (const [k, p] of Object.entries(PLACES)) { if (k === 'home') continue; expect(findPath(g, PLACES.home, p).length, k).toBeGreaterThan(1); expect(t.colliders.some(c => !c.ghost && (c.y0 ?? 0) < 1.5 && Math.abs(p[0] - c.x) < c.w / 2 + 0.3 && Math.abs(p[1] - c.z) < c.d / 2 + 0.3), k + ' is inside a wall').toBe(false) } })
it('rooms have clear entrances', () => { for (const [id, r] of Object.entries(ROOMS)) expect(builtRoom(id).colliders.some(c => Math.abs(r.entry[0] - c.x) < c.w / 2 + 0.35 && Math.abs(r.entry[1] - c.z) < c.d / 2 + 0.35), id).toBe(false) })
import { CAMP, buildCamp } from '../src/world/camp'
it('every spot on the training island can be reached', () => { const t = buildCamp(), g = makeGrid(t.colliders); for (const [k, p] of Object.entries(CAMP)) { expect(t.colliders.some(c => !c.ghost && (c.y0 ?? 0) < 1.5 && Math.abs(p[0] - c.x) < c.w / 2 + 0.3 && Math.abs(p[1] - c.z) < c.d / 2 + 0.3), k + ' is inside a wall').toBe(false); if (k !== 'gate') expect(findPath(g, CAMP.gate, p).length, k).toBeGreaterThan(1) } })
import { CITY, TRACK, buildCity, buildTrack } from '../src/world/city'
it('Marina Quay and the driving circuit are walkable, with shops open or shut in town', () => { for (const [build, places] of [[buildCity, CITY], [buildTrack, TRACK]] as const) { const t = build(), g = makeGrid(t.colliders); for (const [k, p] of Object.entries(places)) { expect(t.colliders.some(c => !c.ghost && (c.y0 ?? 0) < 1.5 && Math.abs(p[0] - c.x) < c.w / 2 + 0.3 && Math.abs(p[1] - c.z) < c.d / 2 + 0.3), k + ' is inside a wall').toBe(false); if (k !== 'mrt') expect(findPath(g, places.mrt, p).length, k).toBeGreaterThan(1) } } expect(buildTown(1, [{ name: 'Laksa', color: '#ff0000' }]).signs.some(s => s.text === 'Laksa')).toBe(true) })
describe('holidays and play', () => {
  it('every photo spot, trampoline and star can be reached', () => {
    for (const t of TRIPS) { const cs = buildTrip(t.id).colliders, g = makeGrid(cs); for (const [name, x, z] of t.spots) { let ok = false; for (let a = 0; a < 16 && !ok; a++) { const px = x + Math.cos(a / 16 * 6.283) * 2.2, pz = z + Math.sin(a / 16 * 6.283) * 2.2; if (Math.abs(px) > TRAVEL.half[0] || Math.abs(pz) > TRAVEL.half[1] || cs.some(c => !c.ghost && Math.abs(px - c.x) < c.w / 2 + 0.33 && Math.abs(pz - c.z) < c.d / 2 + 0.33)) continue; ok = findPath(g, [0, 9], [px, pz]).length > 0 } expect(ok, t.id + ' ' + name).toBe(true) } }
    const cs = buildTown(-1).colliders.filter(c => !c.ghost); for (const [x, z] of PADS) expect(cs.some(c => Math.abs(x - c.x) < c.w / 2 && Math.abs(z - c.z) < c.d / 2), `pad ${x},${z}`).toBe(false)
    const [cx, cz, h] = CUP; let last: [number, number, number] = [-18.4, -3, 0]; for (const s of [...STEPS, [cx, cz, h] as [number, number, number]]) { expect(s[2] - last[2]).toBeLessThan(1.1); expect(Math.hypot(s[0] - last[0], s[1] - last[1])).toBeLessThan(4.7); last = s }
    for (let d = 0; d < 10; d++) { const o = orbsFor(5, d, buildTown(-1).colliders); expect(o.length).toBeGreaterThan(20); expect(o.filter(x => x.gold).length).toBe(1) }
  })
})
