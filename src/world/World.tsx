import { useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr } from '@react-three/drei'
import { isOutdoor, useGame } from '../game/store'
import { eventNow } from '../game/sim'
import { EVENTS } from '../config/content'
import { buildTown } from './town'
import { buildCamp } from './camp'
import { buildCity, buildTrack } from './city'
import { buildTrip } from './trip'
import { Buddy, Bustle, Orbs, SkyLife, Stroller } from './Fun'
import { TRAVEL, type TripId } from '../config/travel'
import { buildDistrict } from './districts'
import { districtOf, type DistrictId } from '../config/districts'
import { Friends } from './Friends'
import { shopfronts } from '../game/spots'
import { Person as Body } from './Person'
import { bizType } from '../config/business'
import { demand } from '../game/company'
import { randomLook } from '../game/family'
import { seeded } from '../game/rng'
import { builtRoom } from './rooms'
import { makeGrid } from './path'
import { BuiltMesh, HomeFurniture, Rain, RoomShell, Sky, TownLife, footprint } from './Scenery'
import { Markers, Npcs, Player } from './Actors'
import { FlatHome, Lot } from './Homes'
function Town() {
  const ev = useGame(s => { const e = eventNow(s.life!); return e ? EVENTS.indexOf(e) : -1 }), rain = useGame(s => s.life!.weather === 'rain')
  const kin = useGame(s => s.life!.ancestors.map(a => a.name.split(' ')[0]).join('~')), key = useGame(s => shopfronts(s.life!).map(x => x.name + '|' + x.color).join('~')), b = useMemo(() => buildTown(ev, key ? key.split('~').map(x => { const [name, color] = x.split('|'); return { name, color } }) : [], kin ? kin.split('~') : []), [ev, key, kin]), grid = useMemo(() => makeGrid(b.colliders), [b])
  return <><BuiltMesh b={b} /><TownLife /><Bustle /><SkyLife /><Orbs colliders={b.colliders} many />{rain && <Rain />}<Npcs grid={grid} scene="town" /><Player colliders={b.colliders} scene="town" /></>
}
let campCache: ReturnType<typeof buildCamp> | null = null
function Camp() { const b = campCache ??= buildCamp(), grid = useMemo(() => makeGrid(b.colliders), [b]), rain = useGame(s => s.life!.weather === 'rain'); return <><BuiltMesh b={b} />{rain && <Rain />}<Npcs grid={grid} scene="camp" /><Player colliders={b.colliders} scene="camp" /></> }
const tripCache: Record<string, ReturnType<typeof buildTrip>> = {}
function Abroad() { const id = useGame(s => s.life!.trip?.id ?? 'beach') as TripId, b = tripCache[id] ??= buildTrip(id), rain = useGame(s => s.life!.weather === 'rain'); return <><BuiltMesh b={b} /><SkyLife /><Orbs colliders={b.colliders} half={[TRAVEL.half[0] - 2, TRAVEL.half[1] - 3]} />{(id === 'snow' || rain) && <Rain snow={id === 'snow'} />}<Npcs grid={null} scene="trip" /><Player colliders={b.colliders} scene="trip" /></> }
const outCache: Record<string, ReturnType<typeof buildCity>> = {}
function Outing({ id }: { id: 'city' | 'track' }) { const b = outCache[id] ??= id === 'city' ? buildCity() : buildTrack(), rain = useGame(s => s.life!.weather === 'rain'); return <><BuiltMesh b={b} /><SkyLife />{rain && <Rain />}<Player colliders={b.colliders} scene={id} /></> }
const still = { current: { speed: 0 } }
const WALK: Record<DistrictId, [number, number, number, number, number][]> = { cempaka: [[-31, -1.5, 31, -1.5, 1.4], [30, 2.6, -30, 2.6, 1.2], [-28, 0.5, 26, 0.5, 1.7], [28, 10, -6, 10, 1.3]], angsa: [[-27, 1.6, 27, 1.6, 1.3], [14, -3, -9, -3, 1.1]], orchard: [[-30, 9.8, 29, 9.8, 1.4], [28, 6.6, 7, 6.6, 1.2], [-30, -2.4, 2, -2.4, 1.5], [0, 11.4, 27, 11.4, 3]] }
function Quarter({ id }: { id: DistrictId }) {
  const D = districtOf(id)!, rain = useGame(s => s.life!.weather === 'rain'), key = useGame(s => shopfronts(s.life!, id).map(x => x.name + '|' + x.color).join('~')), b = useMemo(() => buildDistrict(id, key ? key.split('~').map(x => { const [name, color] = x.split('|'); return { name, color } }) : []), [id, key]), host = useMemo(() => ({ ...randomLook(seeded(id.length * 7), 'mixed', id === 'cempaka' ? 'male' : 'female'), style: D.host[1] as any, top: D.color }), [id])
  return <><BuiltMesh b={b} /><SkyLife /><Orbs colliders={b.colliders} half={[D.half[0] - 2, D.half[1] - 2]} from={{ cempaka: 200, angsa: 300, orchard: 400 }[id]} />{rain && <Rain />}{WALK[id].map((w, i) => <Stroller key={i} i={i + D.name.length} walk={w} />)}<group position={[D.at.host[0], 0, D.at.host[1] - 0.9]}><Body look={host} ageM={62 * 12} motion={still} wave /></group><Npcs grid={null} scene={id} /><Player colliders={b.colliders} scene={id} /></>
}
const SPOT_POS: Record<string, [number, number, number][]> = { bizfood: [[-1.2, -3.3, 0], [1.6, -3.3, 0], [3, -3.3, 0], [-3, -3.3, 0]], bizshop: [[3.6, -3, 0], [-3, 1.700, Math.PI], [-3, -2.900, Math.PI], [1.2, 0.2, 0]], bizoffice: [[-3.4, -1.500, Math.PI], [0.2, -1.500, Math.PI], [3.8, -1.500, Math.PI], [-3.4, 1.900, Math.PI]] }, GUEST: [number, number, number][] = [[-2.3, 2.3, 2.6], [1.3, 2.500, 3], [2.6, 3, 2.8], [-4.6, 2.600, 2]]
/** Staff at work and a few customers, as many as the business really draws. */
function Shopfolk({ id }: { id: string }) { const l = useGame(s => s.life!), b = l.biz.find(x => x.id === l.at); if (!b) return null; const busy = Math.min(4, Math.round(demand(l, b) / (bizType(b.type).customers * b.outlets * b.size) * 4.4)), r = seeded(l.day + 3); return <>{b.staff.slice(0, 4).map((p, i) => { const [x, z, ry] = SPOT_POS[id][i]; return <group key={p.id} position={[x, 0, z]} rotation-y={ry}><Body look={{ ...p.look, top: '#1f8f86' }} ageM={330} motion={still} /></group> })}{GUEST.slice(0, id === 'bizoffice' ? Math.min(1, busy) : busy).map(([x, z, ry], i) => <group key={i} position={[x, 0, z]} rotation-y={ry}><Body look={randomLook(r, 'mixed', i % 2 ? 'male' : 'female')} ageM={(20 + i * 14) * 12} motion={still} /></group>)}</> }
function Inside({ id }: { id: string }) {
  const b = builtRoom(id), placed = useGame(s => s.life!.placed), cs = useMemo(() => id === 'home' ? [...b.colliders, ...placed.filter(p => p.item !== 'rug').map(p => { const [w, d] = footprint(p.item, p.rot); return { x: p.x, z: p.z, w: w * 0.85, d: d * 0.85 } })] : b.colliders, [b, id, placed])
  return <><RoomShell id={id} /><BuiltMesh b={b} />{id === 'home' && <HomeFurniture />}<Npcs grid={null} scene={id} />{id.startsWith('biz') && <Shopfolk id={id} />}<Player colliders={cs} scene={id} /></>
}
export default function World() {
  const scene = useGame(s => s.life!.scene)
  return <Canvas shadows flat dpr={[1, 1.75]} camera={{ fov: 50, near: 0.1, far: 220 }} gl={{ antialias: true, powerPreference: 'high-performance' }}><Sky inside={!isOutdoor(scene)} />{scene === 'town' ? <Town key="t" /> : scene === 'camp' ? <Camp key="c" /> : scene === 'city' || scene === 'track' ? <Outing key={scene} id={scene} /> : districtOf(scene) ? <Quarter key={scene} id={scene as DistrictId} /> : scene === 'trip' ? <Abroad key="trip" /> : scene === 'own' ? <FlatHome key="o" /> : scene === 'lot' ? <Lot key="l" /> : <Inside key={scene} id={scene} />}<Buddy key={'b' + scene} /><Friends /><Markers /><AdaptiveDpr /></Canvas>
}
