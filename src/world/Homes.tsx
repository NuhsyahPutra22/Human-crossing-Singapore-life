/** The player's own homes: a flat seen from inside, or a landed plot you can walk around and into. */
import { useEffect, useMemo } from 'react'
import { useGame } from '../game/store'
import { startPlan } from '../game/plan'
import type { Property } from '../game/types'
import { Kit, type Box2, type Built } from './kit'
import { lamp, tree } from './town'
import { FLOOR_H, buildHouse, houseColliders } from './house'
import { BuiltMesh, HomeFurniture, Rain, footprint } from './Scenery'
import { Npcs, Player } from './Actors'
import { homeSpace } from './space'
const useHome = () => useGame(s => s.life!.homes.find(h => h.id === s.life!.at))
export function useBuilt(make: () => Built, deps: unknown[]) { const b = useMemo(make, deps); useEffect(() => () => { b.solid?.dispose(); b.glow?.dispose() }, [b]); return b }
function useWalls(h: Property | undefined, extra: Box2[] = []) { const l = useGame(s => s.life!), placed = h?.placed; return useMemo(() => { if (!h) return []; const sp = homeSpace(l); return [...houseColliders(h.plan, l.level), ...(sp?.placed ?? []).filter(p => p.item !== 'rug').map(p => { const [w, d] = footprint(p.item, p.rot); return { x: p.x, z: p.z, w: w * 0.8, d: d * 0.8 } }), ...extra] }, [h?.plan, placed, l.level, extra]) }
export function FlatHome() { const h = useHome(); return h ? <Flat h={h} /> : null }
function Flat({ h }: { h: Property }) {
  const b = useBuilt(() => buildHouse(h.plan, 0), [h.plan]), cs = useWalls(h)
  return <><mesh rotation-x={-Math.PI / 2} position-y={-0.12} receiveShadow><planeGeometry args={[h.plan.w + 1.4, h.plan.d + 1.4]} /><meshLambertMaterial color="#c9d3e0" /></mesh><BuiltMesh b={b} /><HomeFurniture /><Npcs grid={null} scene="own" /><Player colliders={cs} scene="own" /></>
}
export function Lot() { const h = useHome(); return h ? <Plot h={h} /> : null }
const NEXT = { terrace: ['terrace', 'terrace'], semi: ['semi', 'terrace'], bungalow: ['semi', 'bungalow'], luxury: ['bungalow', 'bungalow'] } as Record<string, [string, string]>
let nextCache: Record<string, Built> = {}
const nextDoor = (t: string, i: number) => nextCache[t + i] ??= (() => { const p = startPlan(t); p.roofColor = ['#4b6fb0', '#3f8f74'][i]; p.skin = ['#ffe9d9', '#eaf3e4'][i]; p.roof = i ? 'gable' : 'hip'; return buildHouse(p, null) })()
function Plot({ h }: { h: Property }) {
  const { w, d } = h.plan, level = useGame(s => s.life!.level), inHouse = useGame(s => s.inHouse), rain = useGame(s => s.life!.weather === 'rain'), works = !!h.works, [L, Rr] = NEXT[h.type], lw = startPlan(L), rw = startPlan(Rr)
  const house = useBuilt(() => buildHouse(h.plan, inHouse ? level : null), [h.plan, inHouse, level])
  const land = useBuilt(() => {
    const k = new Kit(), hw = w / 2, hd = d / 2, gate = h.plan.entry - hw + 0.5
    k.box(0, -0.5, 0, 160, 0.5, 160, '#93d06f'); k.box(0, 0, hd + 7.5, 160, 0.04, 6, '#666e80'); k.box(0, 0, hd + 3.4, 160, 0.06, 2.2, '#ddd3c8'); for (let x = -70; x < 72; x += 5) k.box(x, 0.04, hd + 7.5, 2.4, 0.02, 0.15, '#ffffff')
    const wall = (x: number, z: number, a: number, b: number) => k.box(x, 0, z, a, 0.95, b, '#fbf5ec', { solid: true }); wall(-hw - 0.1, 0, 0.2, d + 0.4); wall(hw + 0.1, 0, 0.2, d + 0.4); wall(0, -hd - 0.1, w + 0.4, 0.2)
    const l1 = gate - 1.1 + hw, r1 = hw - gate - 1.1; if (l1 > 0) wall(-hw + l1 / 2, hd + 0.1, l1, 0.2); if (r1 > 0) wall(hw - r1 / 2, hd + 0.1, r1, 0.2); for (const s of [-1.1, 1.1]) k.box(gate + s, 0, hd + 0.1, 0.4, 1.5, 0.4, '#d9694a', { solid: true }); k.box(gate, 0, hd + 1.2, 2, 0.06, 2.4, '#d9cbb8')
    k.sign(h.name, gate + 1.1 + Math.min(r1, 3) / 2, 0.62, hd + 0.22, Math.max(1.4, Math.min(r1, 3)), 0.5, '#d9694a'); lamp(k, -hw - 3, hd + 3); lamp(k, hw + 4, hd + 3); for (const [x, z, s] of [[-hw - 4, -hd - 4, 1.4], [hw + 3, -hd - 5, 1.3], [0, -hd - 7, 1.5], [-hw - 14, -hd - 7, 1.4], [hw + 14, -hd - 6, 1.5]]) tree(k, x, z, s, 1)
    for (let i = 0; i < 9; i++) { const x = -72 + i * 18; k.box(x, 0, hd + 24, 12, 6 + (i % 3) * 1.4, 9, ['#fff3e0', '#ffe3da', '#e9f3e4'][i % 3]); k.roof(x, 6 + (i % 3) * 1.4, hd + 24, 13, 10, 2.6, ['#d9694a', '#4b6fb0', '#8a4b3c'][i % 3], true) } for (let i = 0; i < 14; i++) k.box(-78 + i * 12, 0, -hd - 46 - (i % 3) * 6, 9, 16 + (i * 7) % 17, 7, ['#dfe9f2', '#f3e2dc', '#e3efdf'][i % 3])
    if (works) { for (let f = 0; f < 3; f++) for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) { k.box(-hw + 1 + i * (w - 2) / 6, f * 2, s * (hd - 1) * 0.86, 0.09, 2, 0.09, '#f2a516'); if (i < 6) k.box(-hw + 1 + (i + 0.5) * (w - 2) / 6, f * 2 + 1.95, s * (hd - 1) * 0.86, (w - 2) / 6, 0.07, 0.8, '#c98d5a') } k.sign('Building in progress', gate, 2.2, hd - 0.4, 4.4, 0.8, '#f2a516', '#14294f') }
    return k.build()
  }, [h.plan.w, h.plan.d, h.plan.entry, h.name, works])
  const block = useMemo<Box2[]>(() => inHouse ? [] : [{ x: 0, z: 0, w: w * 0.6, d: d * 0.5, y0: 0.2, y1: h.plan.levels.length * FLOOR_H, ghost: true }], [inHouse, w, d, h.plan.levels.length]), extra = useMemo(() => [...land.colliders, ...block], [land, block]), cs = useWalls(h, extra)
  return <><BuiltMesh b={land} /><BuiltMesh b={house} /><group position={[-w / 2 - lw.w / 2 - 1, 0, (d - lw.d) / 2]}><BuiltMesh b={nextDoor(L, 0)} /></group><group position={[w / 2 + rw.w / 2 + 1, 0, (d - rw.d) / 2]}><BuiltMesh b={nextDoor(Rr, 1)} /></group><HomeFurniture /><Npcs grid={null} scene="lot" />{rain && !inHouse && <Rain />}<Player colliders={cs} scene="lot" /></>
}
