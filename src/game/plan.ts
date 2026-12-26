/** Floor plans as data: a grid of cells, walls on the edges between them, and fixtures. Used by the editor and the 3D world. */
import { BUILD_COST as C, FINISHES, FIXTURES, PLANNING, homeType, type HomeType } from '../config/housing'
export type Edge = 'wall' | 'door' | 'window'
export interface PlanItem { t: string; x: number; z: number; rot: 0 | 1 }
export interface Level { floor: string[]; paint: string[]; walls: Record<string, Edge>; items: PlanItem[] }
export interface Plan { w: number; d: number; levels: Level[]; roof: 'flat' | 'gable' | 'hip'; roofColor: string; skin: string; entry: number }
export const blank = (w: number, d: number): Level => ({ floor: Array(w * d).fill(''), paint: Array(w * d).fill(''), walls: {}, items: [] })
/** `h` edges sit on the top side of a cell, `v` edges on its left side. */
export const H = (x: number, z: number) => `h${x},${z}`, V = (x: number, z: number) => `v${x},${z}`
export const parseEdge = (k: string) => { const [x, z] = k.slice(1).split(',').map(Number); return { h: k[0] === 'h', x, z } }
export const fixture = (id: string) => FIXTURES.find(f => f.id === id)!
export const sizeOf = (i: PlanItem): [number, number] => { const f = fixture(i.t); return i.rot ? [f.d, f.w] : [f.w, f.d] }
export const outdoor = (f: string) => !f || !!FINISHES.find(x => x.id === f)?.outdoor
export const indoor = (p: Plan, lv: number, x: number, z: number) => x >= 0 && z >= 0 && x < p.w && z < p.d && !!p.levels[lv] && !outdoor(p.levels[lv].floor[z * p.w + x])
export function fillRect(p: Plan, lv: number, x: number, z: number, w: number, d: number, finish: string, paint = '#fff3e0') { const L = p.levels[lv]; for (let i = x; i < x + w; i++) for (let j = z; j < z + d; j++) if (i >= 0 && j >= 0 && i < p.w && j < p.d) { L.floor[j * p.w + i] = finish; L.paint[j * p.w + i] = paint } }
export function wallRect(p: Plan, lv: number, x: number, z: number, w: number, d: number) { const W = p.levels[lv].walls; for (let i = x; i < x + w; i++) { W[H(i, z)] ??= 'wall'; W[H(i, z + d)] ??= 'wall' } for (let j = z; j < z + d; j++) { W[V(x, j)] ??= 'wall'; W[V(x + w, j)] ??= 'wall' } }
/** Cells reachable from one cell without crossing any wall, door or window: one room. */
export function room(p: Plan, lv: number, x: number, z: number): number[] {
  const L = p.levels[lv], seen = new Set([z * p.w + x]), q = [[x, z]]
  while (q.length) { const [a, b] = q.pop()!; for (const [c, d, e] of [[a - 1, b, V(a, b)], [a + 1, b, V(a + 1, b)], [a, b - 1, H(a, b)], [a, b + 1, H(a, b + 1)]] as [number, number, string][]) { if (c < 0 || d < 0 || c >= p.w || d >= p.d || L.walls[e]) continue; const k = d * p.w + c; if (seen.has(k) || !L.floor[k] !== !L.floor[z * p.w + x]) continue; seen.add(k); q.push([c, d]) } }
  return [...seen]
}
/** Lays out a house or flat: bedrooms, kitchen and bath along the back, living space in front. */
function layout(p: Plan, lv: number, x: number, z: number, w: number, d: number, beds: number, o: { ground: boolean; stairs?: boolean; front: boolean }) {
  const L = p.levels[lv], b = Math.max(3, Math.floor(d * 0.45)), W = L.walls, add = (t: string, ix: number, iz: number, rot: 0 | 1 = 0) => L.items.push({ t, x: ix, z: iz, rot })
  fillRect(p, lv, x, z, w, d, 'wood'); wallRect(p, lv, x, z, w, d)
  let at = x; const slot = (cw: number, finish: string, paint: string, open = false) => { fillRect(p, lv, at, z, cw, b, finish, paint); wallRect(p, lv, at, z, cw, b); if (open) for (let i = at + 1; i < at + cw; i++) delete W[H(i, z + b)]; else W[H(at + Math.floor(cw / 2), z + b)] = 'door'; W[H(at + Math.floor(cw / 2), z)] = 'window'; const s = at; at += cw; return s }
  if (o.ground) { const k = slot(3, 'tile', '#c9ecd4', true); add('kitchen', k, z) }
  const s = slot(2, 'tile', '#bfe3f5'); add('bath', s, z)
  const left = x + w - at, n = Math.max(1, Math.min(beds, Math.floor(left / 2)))
  const paints = ['#ffd9cc', '#d9d2f7', '#ffe08a', '#f7c6dc', '#c9ecd4']
  for (let i = 0; i < n; i++) { const cw = Math.floor(left / n) + (i < left % n ? 1 : 0), q = slot(cw, 'wood', paints[i % 5]); add('bed', q, z); if (cw > 2) add('wardrobe', q + cw - 1, z) }
  if (o.ground) { if (w >= 7 && d - b >= 3) add('sofa', w < 10 && !o.stairs ? x : x + w - 2, z + b + (d - b > 3 ? 1 : 0)); if (w >= 10) add('dining', x + (o.stairs ? 2 : 1), z + d - 2) } else if (w >= 7) add('desk', x + w - 2, z + d - 1)
  if (o.stairs) add('stairs', x, z + b + (d - b > 3 ? 1 : 0))
  for (let i = x + 1; i < x + w - 1; i += 2) W[H(i, z + d)] = 'window'
  if (o.front) { p.entry = x + Math.floor(w / 2) - (w >= 10 ? 0 : 1); W[H(p.entry, z + d)] = 'door' }
}
export function flatPlan(t: HomeType): Plan {
  const p: Plan = { w: t.w, d: t.d, levels: [blank(t.w, t.d)], roof: 'flat', roofColor: '#ffffff', skin: '#fbf5ec', entry: 0 }
  if (t.beds) layout(p, 0, 0, 0, t.w, t.d, t.beds, { ground: true, front: true })
  else { fillRect(p, 0, 0, 0, t.w, t.d, 'wood', '#ffe08a'); wallRect(p, 0, 0, 0, t.w, t.d); fillRect(p, 0, 0, 0, 2, 3, 'tile', '#bfe3f5'); wallRect(p, 0, 0, 0, 2, 3); const W = p.levels[0].walls; W[V(2, 2)] = 'door'; W[H(4, 0)] = 'window'; p.entry = 3; W[H(3, t.d)] = 'door'; p.levels[0].items.push({ t: 'bath', x: 0, z: 0, rot: 0 }, { t: 'kitchen', x: 2, z: 0, rot: 0 }, { t: 'bed', x: 6, z: 0, rot: 0 }) }
  return p
}
export function plotPlan(t: HomeType, house: boolean): Plan {
  const p: Plan = { w: t.w, d: t.d, levels: [blank(t.w, t.d)], roof: 'hip', roofColor: '#d9694a', skin: '#fff3e0', entry: Math.floor(t.w / 2) }
  if (!house) return p
  const s = PLANNING[t.id].setback, w = Math.min(t.w - s * 2, { terrace: 8, semi: 10, bungalow: 12, luxury: 15 }[t.id]!), d = { terrace: 8, semi: 9, bungalow: 9, luxury: 10 }[t.id]!, x = t.id === 'semi' ? s : Math.floor((t.w - w) / 2), z = s
  layout(p, 0, x, z, w, d, 1, { ground: true, stairs: true, front: true })
  for (let f = 1; f < t.floors; f++) { p.levels.push(blank(t.w, t.d)); layout(p, f, x, z, w, d, Math.max(1, t.beds - 1), { ground: false, stairs: f < t.floors - 1, front: false }); if (f < t.floors - 1) { const it = p.levels[f].items.find(i => i.t === 'stairs')!; it.x = x + 2 } }
  const G = p.levels[0], add = (n: string, ix: number, iz: number, rot: 0 | 1 = 0) => G.items.push({ t: n, x: ix, z: iz, rot }), f = z + d
  for (let j = f; j < t.d; j++) fillRect(p, 0, p.entry, j, 1, 1, 'patio')
  add('tree', x, t.d - 2); add('hedge', x + 1, t.d - 1); add('hedge', x + 2, t.d - 1)
  if (t.id === 'bungalow' || t.id === 'luxury') { add('pool', x + w - 5, f + 2, 1); add('garage', x, f + 1); add('tree', t.w - 2, t.d - 3) } else add('beds', t.w - 3, t.d - 3)
  return p
}
export const startPlan = (typeId: string, house = true) => { const t = homeType(typeId); return t.cls === 'landed' ? plotPlan(t, house) : flatPlan(t) }
/** What an edit costs, by comparing two plans piece by piece. */
export function costOf(a: Plan, b: Plan, landed: boolean) {
  const r = { structure: 0, walls: 0, floors: 0, paint: 0, fixtures: 0, roof: 0, removal: 0 }, key = (i: PlanItem) => `${i.t},${i.x},${i.z},${i.rot}`
  for (let l = 0; l < Math.max(a.levels.length, b.levels.length); l++) {
    const A = a.levels[l] ?? blank(b.w, b.d), B = b.levels[l] ?? blank(b.w, b.d)
    for (const k of new Set([...Object.keys(A.walls), ...Object.keys(B.walls)])) { const o = A.walls[k], n = B.walls[k]; if (o === n) continue; if (n) r.walls += C[n]; if (o) r.removal += C.demolish }
    for (let i = 0; i < b.w * b.d; i++) { const o = A.floor[i], n = B.floor[i]; if (o !== n) { if (n) { r.floors += C.floor; if (landed && outdoor(o ?? '') && !outdoor(n)) r.structure += C.structure } else r.removal += C.demolish } if (n && A.paint[i] !== B.paint[i] && !outdoor(n)) r.paint += C.paint }
    const had = A.items.map(key); for (const i of B.items) { const at = had.indexOf(key(i)); if (at >= 0) had.splice(at, 1); else r.fixtures += fixture(i.t).cost } r.removal += had.length * C.demolish
  }
  if (landed && (a.roof !== b.roof || a.roofColor !== b.roofColor)) r.roof = C.roof * b.levels.reduce((n, L, i) => Math.max(n, L.floor.filter((f, k) => !outdoor(f) && (i === b.levels.length - 1 || outdoor(b.levels[i + 1].floor[k]))).length), 0); if (landed && a.skin !== b.skin) r.paint += 60 * C.paint
  return { ...r, total: Object.values(r).reduce((s, v) => s + v, 0) }
}
/** Problems that would stop a permit. An empty list means the plan can be built. */
export function problems(p: Plan, typeId: string, free = false): string[] {
  const t = homeType(typeId), out: string[] = [], rule = PLANNING[typeId], inside = p.levels[0].floor.filter(f => !outdoor(f)).length, W0 = p.levels[0].walls
  const items = p.levels.flatMap((L, i) => L.items.map(it => ({ ...it, lv: i })))
  for (const it of items) { const [w, d] = sizeOf(it), f = fixture(it.t); let bad = it.x < 0 || it.z < 0 || it.x + w > p.w || it.z + d > p.d; for (let i = it.x; i < it.x + w && !bad; i++) for (let j = it.z; j < it.z + d; j++) if ((f.where === 'in') !== indoor(p, it.lv, i, j)) bad = true; if (bad) { out.push(`${f.name} must be fully ${f.where === 'in' ? 'indoors' : 'outdoors'}`); break } }
  if (!inside) return [...out, 'Draw at least one room']
  if (!Object.entries(W0).some(([k, e]) => { if (e !== 'door') return false; const q = parseEdge(k), a = indoor(p, 0, q.x, q.z), b = q.h ? indoor(p, 0, q.x, q.z - 1) : indoor(p, 0, q.x - 1, q.z); return a !== b })) out.push('Add a front door on an outside wall')
  if (!items.some(i => i.t === 'bed')) out.push('Add a bed, so someone can sleep here')
  if (free) return [...new Set([...out, ...(out.length ? [] : cutOff(p).map(n => `${n} cannot be reached. Check for a missing door, or a fixture in the way`))])]
  if (!items.some(i => i.t === 'bath')) out.push('Add a bathroom'); if (!items.some(i => i.t === 'kitchen')) out.push('Add a kitchen')
  for (let l = 1; l < p.levels.length; l++) { if (!p.levels[l].floor.some(f => f)) continue; let over = 0; for (let z = 0; z < p.d; z++) for (let x = 0; x < p.w; x++) if (p.levels[l].floor[z * p.w + x] && !indoor(p, l - 1, x, z)) over++; if (over) out.push(`Floor ${l + 1} hangs over empty space on ${over} squares`); if (!p.levels[l - 1].items.some(i => i.t === 'stairs')) out.push(`Add stairs up to floor ${l + 1}`) }
  for (let l = 0; l < p.levels.length; l++) for (const s of p.levels[l].items.filter(i => i.t === 'stairs')) { const [w, d] = sizeOf(s); if (!p.levels[l + 1]?.floor.some(f => f)) out.push('Stairs need a floor above them'); else if (!indoor(p, l + 1, s.x + w - 1, s.z + d - 1)) out.push('Stairs must come up inside the floor above') }
  if (!out.length) for (const n of cutOff(p)) out.push(`${n} cannot be reached. Check for a missing door, or a fixture in the way`)
  if (t.cls === 'landed') {
    if (inside > p.w * p.d * rule.cover) out.push(`The house covers ${Math.round(inside / p.w / p.d * 100)}% of the plot. The limit is ${rule.cover * 100}%`)
    let edge = false; for (let z = 0; z < p.d; z++) for (let x = 0; x < p.w; x++) if (indoor(p, 0, x, z) && (x < rule.setback || z < rule.setback || x >= p.w - rule.setback || z >= p.d - rule.setback)) edge = true
    if (edge) out.push(`Keep ${rule.setback} clear square${rule.setback > 1 ? 's' : ''} around the edge of the plot`)
  }
  return [...new Set(out)]
}
/** Fixtures nobody could walk to from the front door. */
export function cutOff(p: Plan): string[] {
  const out = new Set<string>(); let starts: [number, number][] = []
  for (const [k, e] of Object.entries(p.levels[0].walls)) { if (e !== 'door') continue; const q = parseEdge(k), c: [number, number][] = q.h ? [[q.x, q.z], [q.x, q.z - 1]] : [[q.x, q.z], [q.x - 1, q.z]], [a, b] = c.map(([x, z]) => indoor(p, 0, x, z)); if (a !== b) starts.push(a ? c[0] : c[1]) }
  for (let l = 0; l < p.levels.length; l++) {
    const L = p.levels[l], full = new Set(L.items.filter(i => i.t !== 'play').flatMap(i => { const [w, d] = sizeOf(i), c: number[] = []; for (let x = i.x; x < i.x + w; x++) for (let z = i.z; z < i.z + d; z++) c.push(z * p.w + x); return c })), holes = stairHoles(p, l), seen = new Set<number>(), q = starts.filter(([x, z]) => !full.has(z * p.w + x))
    const near = (x: number, z: number) => ([[x - 1, z, V(x, z)], [x + 1, z, V(x + 1, z)], [x, z - 1, H(x, z)], [x, z + 1, H(x, z + 1)]] as [number, number, string][]).filter(([, , e]) => !L.walls[e] || L.walls[e] === 'door')
    q.forEach(([x, z]) => seen.add(z * p.w + x)); while (q.length) { const [x, z] = q.pop()!; for (const [a, b] of near(x, z)) { const k = b * p.w + a; if (!indoor(p, l, a, b) || full.has(k) || holes.has(k) || seen.has(k)) continue; seen.add(k); q.push([a, b]) } }
    for (const i of L.items) { const f = fixture(i.t); if (f.where === 'out') continue; const [w, d] = sizeOf(i); let ok = false; for (let x = i.x; x < i.x + w; x++) for (let z = i.z; z < i.z + d; z++) if (near(x, z).some(([a, b]) => seen.has(b * p.w + a)) || seen.has(z * p.w + x)) ok = true; if (!ok) out.add(f.name) }
    starts = L.items.filter(i => i.t === 'stairs').map(i => { const [w, d] = sizeOf(i); return [i.x + w - 1, i.z + d - 1] as [number, number] })
  }
  return [...out]
}
export const joyOf = (p: Plan) => p.levels.reduce((s, L) => s + L.items.reduce((a, i) => a + (fixture(i.t).joy ?? 0), 0), 0)
/** Cells hidden by the stairwell on the floor above, so the hole lines up. */
export const stairHoles = (p: Plan, lv: number) => new Set((p.levels[lv - 1]?.items ?? []).filter(i => i.t === 'stairs').flatMap(s => { const [w, d] = sizeOf(s), c: number[] = []; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) c.push((s.z + j) * p.w + s.x + i); return c.slice(0, -1) }))
