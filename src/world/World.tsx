import { useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr } from '@react-three/drei'
import { useGame } from '../game/store'
import { eventNow } from '../game/sim'
import { EVENTS } from '../config/content'
import { buildTown } from './town'
import { buildCamp } from './camp'
import { builtRoom } from './rooms'
import { makeGrid } from './path'
import { BuiltMesh, HomeFurniture, Rain, RoomShell, Sky, TownLife, footprint } from './Scenery'
import { Markers, Npcs, Player } from './Actors'
import { FlatHome, Lot } from './Homes'
function Town() {
  const ev = useGame(s => { const e = eventNow(s.life!); return e ? EVENTS.indexOf(e) : -1 }), rain = useGame(s => s.life!.weather === 'rain')
  const b = useMemo(() => buildTown(ev), [ev]), grid = useMemo(() => makeGrid(b.colliders), [b])
  return <><BuiltMesh b={b} /><TownLife />{rain && <Rain />}<Npcs grid={grid} scene="town" /><Player colliders={b.colliders} scene="town" /></>
}
let campCache: ReturnType<typeof buildCamp> | null = null
function Camp() { const b = campCache ??= buildCamp(), grid = useMemo(() => makeGrid(b.colliders), [b]), rain = useGame(s => s.life!.weather === 'rain'); return <><BuiltMesh b={b} />{rain && <Rain />}<Npcs grid={grid} scene="camp" /><Player colliders={b.colliders} scene="camp" /></> }
function Inside({ id }: { id: string }) {
  const b = builtRoom(id), placed = useGame(s => s.life!.placed), cs = useMemo(() => id === 'home' ? [...b.colliders, ...placed.filter(p => p.item !== 'rug').map(p => { const [w, d] = footprint(p.item, p.rot); return { x: p.x, z: p.z, w: w * 0.85, d: d * 0.85 } })] : b.colliders, [b, id, placed])
  return <><RoomShell id={id} /><BuiltMesh b={b} />{id === 'home' && <HomeFurniture />}<Npcs grid={null} scene={id} /><Player colliders={cs} scene={id} /></>
}
export default function World() {
  const scene = useGame(s => s.life!.scene)
  return <Canvas shadows flat dpr={[1, 1.75]} camera={{ fov: 50, near: 0.1, far: 220 }} gl={{ antialias: true, powerPreference: 'high-performance' }}><Sky inside={!['town', 'camp', 'lot'].includes(scene)} />{scene === 'town' ? <Town key="t" /> : scene === 'camp' ? <Camp key="c" /> : scene === 'own' ? <FlatHome key="o" /> : scene === 'lot' ? <Lot key="l" /> : <Inside key={scene} id={scene} />}<Markers /><AdaptiveDpr /></Canvas>
}
