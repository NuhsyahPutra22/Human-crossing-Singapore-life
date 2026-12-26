/** Turns a floor plan into 3D geometry and walls you can bump into. Shared by the world and the design preview. */
import { FINISHES, homeType } from '../config/housing'
import { fixture, indoor, outdoor, parseEdge, sizeOf, stairHoles, type Plan, type PlanItem } from '../game/plan'
import type { Property } from '../game/types'
import { Kit, type Box2, type Built } from './kit'
export const FLOOR_H = 2.8
export const cellPos = (p: Plan, x: number, z: number): [number, number] => [x - p.w / 2 + 0.5, z - p.d / 2 + 0.5]
export const itemPos = (p: Plan, i: PlanItem): [number, number] => { const [w, d] = sizeOf(i); return [i.x + w / 2 - p.w / 2, i.z + d / 2 - p.d / 2] }
function fit(k: Kit, t: string, y: number, w: number, d: number) {
  const b = (x: number, yy: number, z: number, a: number, h: number, c: number, col: string, o = {}) => k.box(x, y + yy, z, a, h, c, col, o)
  switch (t) {
    case 'bed': b(0, 0.05, 0, 0.9, 0.42, 1.85, '#ffffff'); b(0, 0.47, 0.25, 0.92, 0.09, 1.3, '#6f86d6'); b(0, 0.47, -0.65, 0.7, 0.14, 0.4, '#ffd9e6'); b(0, 0.05, -0.93, 0.95, 0.85, 0.08, '#b9824f'); break
    case 'kitchen': b(0, 0.05, -0.05, 1.96, 0.85, 0.8, '#58b7a8'); b(0, 0.9, -0.05, 2, 0.07, 0.86, '#ffffff'); b(-0.5, 0.97, 0, 0.7, 0.04, 0.5, '#2a2f3d'); k.cyl(-0.5, y + 1.01, 0, 0.18, 0.18, '#ee6c5a'); b(0.55, 0.97, 0, 0.5, 0.03, 0.4, '#b9c3cf'); break
    case 'bath': b(0, 0.05, -0.45, 0.9, 0.1, 0.9, '#d6ecf7'); k.cyl(0.3, y + 0.1, -0.8, 0.035, 1.8, '#9aa5b4', { seg: 6 }); b(0.2, 1.85, -0.7, 0.3, 0.05, 0.3, '#9aa5b4'); b(0, 0.05, 0.6, 0.45, 0.42, 0.6, '#ffffff'); b(0, 0.05, 0.9, 0.5, 0.8, 0.14, '#ffffff'); break
    case 'sofa': b(0, 0.02, 0, 1.9, 0.03, 2.4, '#8fc7d8'); b(0, 0.05, 0.95, 1.9, 0.42, 0.85, '#ee6c5a'); b(0, 0.45, 1.32, 1.9, 0.45, 0.18, '#d9574a'); b(0, 0.05, -1.3, 1.6, 0.42, 0.35, '#8a6248'); b(0, 0.5, -1.35, 1.4, 0.75, 0.07, '#23283a'); b(0, 0.55, -1.3, 1.3, 0.65, 0.02, '#7fc4e8', { glow: true }); break
    case 'dining': k.cyl(0, y + 0.05, 0, 0.12, 0.68, '#8a6248'); k.cyl(0, y + 0.72, 0, 0.68, 0.08, '#c98d5a', { seg: 16 }); for (let i = 0; i < 4; i++) k.cyl(Math.cos(i * 1.57 + 0.78) * 0.82, y + 0.05, Math.sin(i * 1.57 + 0.78) * 0.82, 0.2, 0.42, '#ffd23f', { seg: 8 }); break
    case 'desk': b(0, 0.7, -0.1, 1.8, 0.07, 0.7, '#e6bd8a'); for (const s of [-0.8, 0.8]) b(s, 0.05, -0.1, 0.1, 0.65, 0.6, '#c98d5a'); b(0, 0.77, -0.25, 0.8, 0.5, 0.06, '#23283a'); b(0, 0.05, 0.38, 0.45, 0.45, 0.2, '#5a57c9'); break
    case 'play': b(0, 0.04, 0, 1.8, 0.04, 1.8, '#ffd76e'); b(-0.5, 0.08, -0.4, 0.3, 0.3, 0.3, '#ee6c5a'); b(-0.15, 0.08, -0.45, 0.3, 0.3, 0.3, '#3f8efc'); b(-0.35, 0.38, -0.42, 0.3, 0.3, 0.3, '#2fa36b'); k.ball(0.45, y + 0.3, 0.3, 0.24, '#ff8f7a'); b(0.4, 0.08, -0.6, 0.6, 0.7, 0.2, '#8a7be0'); break
    case 'wardrobe': b(0, 0.05, 0, 0.92, 1.75, 0.8, '#c98d5a'); b(0, 0.9, 0.41, 0.03, 0.4, 0.03, '#ffffff'); break
    case 'stairs': for (let i = 0; i < 9; i++) b(0, 0.05, 1.33 - i * 0.333 + 0.0, 0.92, (9 - i) * 0 + (i + 1) * 0.29, 0.33, i % 2 ? '#d2a26e' : '#c08d5b'); break
    case 'pool': b(0, 0, 0, w - 0.1, 0.16, d - 0.1, '#f4f7fa'); b(0, 0.12, 0, w - 0.6, 0.07, d - 0.6, '#3fb6e6'); for (const s of [-0.25, 0.25]) k.cyl(w / 2 - 0.35, y + 0.1, s, 0.03, 0.7, '#cfd6de', { seg: 5 }); break
    case 'garage': b(0, 0, -0.1, w - 0.2, 2.3, d - 0.4, '#fbf5ec'); b(0, 2.3, -0.1, w, 0.15, d - 0.1, '#6b7385'); b(0, 0.05, d / 2 - 0.27, w - 0.7, 1.95, 0.08, '#b9c3cf'); for (let i = 0; i < 5; i++) b(0, 0.3 + i * 0.36, d / 2 - 0.22, w - 0.75, 0.04, 0.05, '#96a2b1'); break
    case 'beds': b(0, 0, 0, 1.9, 0.32, 0.9, '#9b6b47'); for (let j = 0; j < 7; j++) k.ball(-0.75 + j * 0.25, y + 0.42, j % 2 ? 0.2 : -0.2, 0.16, ['#63bb62', '#ee6c5a', '#8acb5a'][j % 3], [1, 1.2, 1], 0); break
    case 'tree': k.cyl(0, y, 0, 0.13, 1.5, '#8a6248', { top: 0.08, seg: 6 }); k.ball(0, y + 1.9, 0, 0.75, '#5bb45c', [1.2, 0.75, 1.2]); for (let i = 0; i < 5; i++) k.ball(Math.cos(i * 1.3) * 0.6, y + 2.1, Math.sin(i * 1.3) * 0.6, 0.12, '#fff3d6', [1, 1, 1], 0); break
    case 'hedge': b(0, 0, 0, 0.98, 0.9, 0.7, '#4aa657'); b(0, 0.82, 0, 0.9, 0.12, 0.6, '#63bb62'); break
    case 'pond': k.cyl(0, y, 0, 0.98, 0.16, '#b9bfc9', { seg: 14 }); k.cyl(0, y + 0.1, 0, 0.8, 0.1, '#3f9fc4', { seg: 14 }); k.ball(0.2, y + 0.21, 0.1, 0.11, '#ff7a3d', [2, 0.4, 1], 0); k.ball(-0.25, y + 0.21, -0.2, 0.11, '#ffffff', [2, 0.4, 1], 0); break
  }
}
/** `cut` = the level being walked on: its walls are lowered and everything above is hidden, like a doll's house. */
export function buildHouse(p: Plan, cut: number | null): Built {
  const k = new Kit(), top = cut ?? p.levels.length - 1, half = p.w / 2, hd = p.d / 2, last = p.levels.length - 1
  for (let l = 0; l <= top; l++) {
    const L = p.levels[l], y = l * FLOOR_H, low = l === cut, h = low ? 1.12 : FLOOR_H, holes = stairHoles(p, l), side = (x: number, z: number) => indoor(p, l, x, z) ? L.paint[z * p.w + x] || '#fff3e0' : p.skin
    for (let z = 0; z < p.d; z++) for (let x = 0; x < p.w; x++) { const f = FINISHES.find(q => q.id === L.floor[z * p.w + x]); if (!f || holes.has(z * p.w + x)) continue; k.box(x - half + 0.5, l ? y - 0.16 : 0, z - hd + 0.5, 1, l ? 0.2 : f.outdoor ? 0.05 : 0.07, 1, (x + z) % 2 ? f.alt : f.color) }
    for (const [key, e] of Object.entries(L.walls)) {
      const q = parseEdge(key), a = side(q.x, q.z), b = q.h ? side(q.x, q.z - 1) : side(q.x - 1, q.z), X = q.x - half + (q.h ? 0.5 : 0), Z = q.z - hd + (q.h ? 0 : 0.5)
      const slab = (yy: number, hh: number) => { for (const [s, c] of [[1, a], [-1, b]] as [number, string][]) q.h ? k.box(X, y + yy, Z + s * 0.04, 1.08, hh, 0.08, c) : k.box(X + s * 0.04, y + yy, Z, 0.08, hh, 1.08, c) }
      const bar = (yy: number, hh: number, len: number, t: number, c: string, o = {}) => q.h ? k.box(X, y + yy, Z, len, hh, t, c, o) : k.box(X, y + yy, Z, t, hh, len, c, o)
      if (e === 'wall') { slab(0, h); if (low) bar(h, 0.05, 1.1, 0.2, '#ffffff') }
      if (e === 'window') { slab(0, 0.85); bar(0.85, low ? 0.25 : 1.15, 1, 0.05, '#bfe6f7', { glow: true }); bar(0.82, 0.06, 1.1, 0.24, '#ffffff'); if (!low) { slab(2, FLOOR_H - 2); bar(0.85, 1.15, 0.06, 0.1, '#ffffff') } }
      if (e === 'door') { for (const s of [-0.5, 0.5]) q.h ? k.box(X + s, y, Z, 0.1, low ? h : 2.15, 0.22, '#ffffff') : k.box(X, y, Z + s, 0.22, low ? h : 2.15, 0.1, '#ffffff'); if (!low) { slab(2.1, FLOOR_H - 2.1); if (l === 0 && (indoor(p, l, q.x, q.z) !== (q.h ? indoor(p, l, q.x, q.z - 1) : indoor(p, l, q.x - 1, q.z)))) q.h ? k.box(X - 0.42, y, Z + 0.4, 0.06, 2.05, 0.85, '#8a4b3c') : k.box(X + 0.4, y, Z - 0.42, 0.85, 2.05, 0.06, '#8a4b3c') } }
    }
    for (const it of L.items) { const [x, z] = itemPos(p, it), f = fixture(it.t); if (it.t === 'stairs' && cut !== null && l < cut) continue; k.at(x, z, it.rot ? Math.PI / 2 : 0, () => fit(k, it.t, l ? y + 0.04 : 0.05, f.w, f.d)) }
    if (cut === null) {
      const cells: [number, number][] = []; for (let z = 0; z < p.d; z++) for (let x = 0; x < p.w; x++) if (indoor(p, l, x, z) && !indoor(p, l + 1, x, z)) cells.push([x, z])
      if (cells.length) { const xs = cells.map(c => c[0]), zs = cells.map(c => c[1]), x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, z0 = Math.min(...zs), z1 = Math.max(...zs) + 1, w = x1 - x0, d = z1 - z0
        if (p.roof !== 'flat' && cells.length >= w * d * 0.85) k.roof((x0 + x1) / 2 - half, y + FLOOR_H, (z0 + z1) / 2 - hd, w + 1, d + 1, Math.min(w, d) * 0.32, p.roofColor, p.roof === 'hip')
        else for (const [x, z] of cells) k.box(x - half + 0.5, y + FLOOR_H, z - hd + 0.5, 1.12, 0.22, 1.12, l === last ? p.roofColor : '#eef0f2') }
    }
  }
  return k.build()
}
/** Walls, fixtures and missing floor on one level, as boxes. */
export function houseColliders(p: Plan, lv: number): Box2[] {
  const L = p.levels[lv]; if (!L) return []; const out: Box2[] = [], half = p.w / 2, hd = p.d / 2, y0 = 0, y1 = 1.2
  for (const [key, e] of Object.entries(L.walls)) { if (e === 'door') continue; const q = parseEdge(key); out.push(q.h ? { x: q.x - half + 0.5, z: q.z - hd, w: 1, d: 0.16, y0, y1 } : { x: q.x - half, z: q.z - hd + 0.5, w: 0.16, d: 1, y0, y1 }) }
  for (const it of L.items) { if (it.t === 'play') continue; const [x, z] = itemPos(p, it), [w, d] = sizeOf(it); if (it.t === 'sofa') { const f = it.rot ? -1 : 1; out.push(it.rot ? { x: x + 1.05, z, w: 0.9, d: 1.8, y0, y1 } : { x, z: z + 1.05 * f, w: 1.8, d: 0.9, y0, y1 }, it.rot ? { x: x - 1.3, z, w: 0.4, d: 1.6, y0, y1 } : { x, z: z - 1.3, w: 1.6, d: 0.4, y0, y1 }); continue } out.push({ x, z, w: w * 0.88, d: d * 0.88, y0, y1 }) }
  if (lv > 0) { const holes = stairHoles(p, lv); for (let z = 0; z < p.d; z++) { let s = -1; for (let x = 0; x <= p.w; x++) { const gap = x < p.w && (!L.floor[z * p.w + x] || holes.has(z * p.w + x)); if (gap && s < 0) s = x; if (!gap && s >= 0) { out.push({ x: (s + x) / 2 - half, z: z - hd + 0.5, w: x - s, d: 1, y0, y1 }); s = -1 } } } }
  return out
}
/** Somewhere to stand next to a fixture. */
export function standBy(p: Plan, lv: number, it: PlanItem): [number, number] {
  const [w, d] = sizeOf(it), [ix, iz] = itemPos(p, it), cs = houseColliders(p, lv), ok: [number, number, number][] = []
  for (let x = it.x - 1; x <= it.x + w; x++) for (let z = it.z - 1; z <= it.z + d; z++) { if (x >= it.x && x < it.x + w && z >= it.z && z < it.z + d) continue; if (!indoor(p, lv, x, z)) continue; const [a, b] = cellPos(p, x, z); if (cs.some(c => Math.abs(a - c.x) < c.w / 2 + 0.3 && Math.abs(b - c.z) < c.d / 2 + 0.3)) continue; const mx = (a + ix) / 2, mz = (b + iz) / 2, corner = (x < it.x || x >= it.x + w) && (z < it.z || z >= it.z + d); ok.push([a, b, Math.hypot(a - mx, b - mz) + (corner ? 3 : 0) + (cs.some(c => c.w * c.d < 0.2 && Math.abs(mx - c.x) < c.w / 2 + 0.1 && Math.abs(mz - c.z) < c.d / 2 + 0.1) ? 9 : 0)]) }
  ok.sort((a, b) => a[2] - b[2]); return ok[0] ? [ok[0][0], ok[0][1]] : [ix, iz]
}
export const isLanded = (h: Property) => homeType(h.type).cls === 'landed'
export const sceneOf = (h: Property) => (isLanded(h) ? 'lot' : 'own')
export const doorOf = (h: Property) => ({ rent: 'lift215', hdb: 'lift215', condo: 'condo', landed: 'bukit' })[homeType(h.type).cls]
export function arrival(h: Property): [number, number] { const p = h.plan; return isLanded(h) ? [cellPos(p, p.entry, 0)[0], p.d / 2 + 1.6] : [cellPos(p, p.entry, 0)[0], p.d / 2 - 0.6] }
export const insideAt = (p: Plan, lv: number, x: number, z: number) => { const cx = Math.floor(x + p.w / 2), cz = Math.floor(z + p.d / 2); return cx >= 0 && cz >= 0 && cx < p.w && cz < p.d && !outdoor(p.levels[lv]?.floor[cz * p.w + cx] ?? '') }
