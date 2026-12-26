import { expect, it } from 'vitest'
import { buildTown, PLACES } from '../src/world/town'
import { findPath, makeGrid } from '../src/world/path'
import { ROOMS, builtRoom } from '../src/world/rooms'
it('every place in town can be reached on foot from home', () => { const t = buildTown(3), g = makeGrid(t.colliders); for (const [k, p] of Object.entries(PLACES)) { if (k === 'home') continue; expect(findPath(g, PLACES.home, p).length, k).toBeGreaterThan(1); expect(t.colliders.some(c => !c.ghost && (c.y0 ?? 0) < 1.5 && Math.abs(p[0] - c.x) < c.w / 2 + 0.3 && Math.abs(p[1] - c.z) < c.d / 2 + 0.3), k + ' is inside a wall').toBe(false) } })
it('rooms have clear entrances', () => { for (const [id, r] of Object.entries(ROOMS)) expect(builtRoom(id).colliders.some(c => Math.abs(r.entry[0] - c.x) < c.w / 2 + 0.35 && Math.abs(r.entry[1] - c.z) < c.d / 2 + 0.35), id).toBe(false) })
import { CAMP, buildCamp } from '../src/world/camp'
it('every spot on the training island can be reached', () => { const t = buildCamp(), g = makeGrid(t.colliders); for (const [k, p] of Object.entries(CAMP)) { expect(t.colliders.some(c => !c.ghost && (c.y0 ?? 0) < 1.5 && Math.abs(p[0] - c.x) < c.w / 2 + 0.3 && Math.abs(p[1] - c.z) < c.d / 2 + 0.3), k + ' is inside a wall').toBe(false); if (k !== 'gate') expect(findPath(g, CAMP.gate, p).length, k).toBeGreaterThan(1) } })
