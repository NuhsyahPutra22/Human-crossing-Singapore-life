/** Other players, drawn wherever you are both outdoors or in the same public building. */
import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'
import { bubbles, sceneKey, spots, useNet, type Friend } from '../net/room'
import { PHRASES } from '../net/protocol'
import { Person as Body, heightAt, type Motion } from './Person'
import { VehicleBody } from './Vehicle'
import { textTexture } from './Scenery'
import { live } from '../game/live'
import { useGame } from '../game/store'
const BUBBLE = 3600
function Tag({ text, y, bg, fg, h = 0.34 }: { text: string; y: number; bg: string; fg: string; h?: number }) { const t = useMemo(() => textTexture(text, fg, bg), [text, bg]); return <Billboard position={[0, y, 0]}><mesh renderOrder={5}><planeGeometry args={[h * t.aspect, h]} /><meshBasicMaterial map={t.tex} transparent depthTest={false} /></mesh></Billboard> }
function Mate({ f }: { f: Friend }) {
  const g = useRef<THREE.Group>(null), m = useRef<Motion>({ speed: 0 }), [car, setCar] = useState(''), [says, setSays] = useState(-1), fresh = useRef(true), h = heightAt(f.info.age / 12)
  useFrame((_, dt) => {
    const p = spots.get(f.id); if (!g.current) return; const here = !!p && p.s !== '' && p.s === sceneKey() && performance.now() - p.at < 12000; g.current.visible = here; if (!here || !p) { fresh.current = true; return }
    const o = g.current.position, far = Math.hypot(p.x - o.x, p.z - o.z) > 9, k = fresh.current || far ? 1 : 1 - Math.exp(-dt * 9); o.x += (p.x - o.x) * k; o.y += (p.y - o.y) * k; o.z += (p.z - o.z) * k; let a = p.r - g.current.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.current.rotation.y += a * k; fresh.current = false; m.current.speed = Math.abs(p.v); m.current.air = p.y > 0.4
    if (p.c !== car) setCar(p.c); const b = bubbles.get(f.id), n = b && performance.now() - b.at < BUBBLE ? b.n : -1; if (n !== says) setSays(n)
  })
  return <group ref={g}>{car ? <VehicleBody id={car} /> : <Body look={f.info.look} ageM={f.info.age} motion={m} hat={f.info.hat} wave={says === 0 || says === 9} />}<Tag text={f.info.name} y={(car ? 2.3 : h) + 0.4} bg="#1d8a5a" fg="#ffffff" />{says >= 0 && <Tag text={PHRASES[says]} y={(car ? 2.3 : h) + 0.86} bg="#ffffff" fg="#14294f" h={0.44} />}</group>
}
function Mine() { const g = useRef<THREE.Group>(null), [n, setN] = useState(-1), age = useGame(s => s.life!.me.ageM); useFrame(() => { g.current?.position.set(live.x, live.y, live.z); const b = bubbles.get('me'), v = b && performance.now() - b.at < BUBBLE ? b.n : -1; if (v !== n) setN(v) }); return <group ref={g}>{n >= 0 && <Tag text={PHRASES[n]} y={heightAt(age / 12) + 0.55} bg="#ffffff" fg="#14294f" h={0.44} />}</group> }
export function Friends() { const friends = useNet(s => s.friends), on = useNet(s => s.status === 'on'); return on ? <>{Object.values(friends).map(f => <Mate key={f.id} f={f} />)}<Mine /></> : null }
