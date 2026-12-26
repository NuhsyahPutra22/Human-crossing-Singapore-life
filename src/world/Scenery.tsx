import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { Built, Sign } from './kit'
import { ROOMS, furnitureKit } from './rooms'
import { useGame } from '../game/store'
import { live } from '../game/live'
import { GOODS } from '../config/content'
import type { Placed } from '../game/types'
import { homeSpace, type Space } from './space'
const cache = new Map<string, { tex: THREE.CanvasTexture; aspect: number }>()
export function textTexture(text: string, fg: string, bg: string, aspect?: number) {
  const key = [text, fg, bg, aspect].join('|'), hit = cache.get(key); if (hit) return hit
  const c = document.createElement('canvas'), x = c.getContext('2d')!, H = 128, font = '700 78px "Baloo 2", "Trebuchet MS", sans-serif'; x.font = font
  const w = x.measureText(text).width; c.height = H; c.width = Math.round(aspect ? Math.min(1536, H * aspect) : w + 70); const y = c.getContext('2d')!
  y.fillStyle = bg; y.beginPath(); y.roundRect(0, 0, c.width, H, aspect ? 14 : 60); y.fill(); y.fillStyle = fg; y.font = font; y.textAlign = 'center'; y.textBaseline = 'middle'; const s = Math.min(1.25, (c.width - 40) / w); y.translate(c.width / 2, H / 2 + 7); y.scale(s, s); y.fillText(text, 0, 0)
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const r = { tex, aspect: c.width / H }; cache.set(key, r); return r
}
const SignMesh = ({ s }: { s: Sign }) => { const t = useMemo(() => textTexture(s.text, s.fg, s.bg, s.w / s.h), [s]); return <mesh position={[s.x, s.y, s.z]} rotation-y={s.ry}><planeGeometry args={[s.w, s.h]} /><meshLambertMaterial map={t.tex} transparent emissive="#ffffff" emissiveMap={t.tex} emissiveIntensity={0.28} onBeforeCompile={cutShader} /></mesh> }
export const night = (min: number) => { const h = min / 60; return h < 5.8 ? 1 : h < 7.2 ? 1 - (h - 5.8) / 1.4 : h < 18.3 ? 0 : h < 19.6 ? (h - 18.3) / 1.3 : 1 }
/** Whatever stands between the camera and the player is cut away: a small window for posts, a wide one for buildings. */
export const cut = { at: { value: new THREE.Vector3() }, size: { value: new THREE.Vector2(1, 1) }, r: { value: 0 }, base: { value: 0 } }
function cutShader(sh: THREE.WebGLProgramParametersWithUniforms) {
    Object.assign(sh.uniforms, { cutAt: cut.at, cutSize: cut.size, cutR: cut.r, cutBase: cut.base })
    sh.vertexShader = 'varying float vCutZ; varying float vCutY;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvCutZ = -mvPosition.z; vCutY = (modelMatrix * vec4(transformed, 1.0)).y;')
    sh.fragmentShader = 'varying float vCutZ; varying float vCutY; uniform vec3 cutAt; uniform vec2 cutSize; uniform float cutR; uniform float cutBase;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (cutR > 0.0 && vCutZ < cutAt.z - 0.8 && vCutY > cutBase + 0.35 && length((gl_FragCoord.xy - cutAt.xy * cutSize) / cutSize.y) < cutR) discard;')
}
const seeThrough = <M extends THREE.Material>(m: M): M => { m.onBeforeCompile = cutShader; return m }
const solidMat = seeThrough(new THREE.MeshLambertMaterial({ vertexColors: true })), glowMat = seeThrough(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffcf7a', emissiveIntensity: 0 }))
export function BuiltMesh({ b, shadow = true }: { b: Built; shadow?: boolean }) { return <>{b.solid && <mesh geometry={b.solid} material={solidMat} castShadow={shadow} receiveShadow />}{b.glow && <mesh geometry={b.glow} material={glowMat} />}{b.signs.map((s, i) => <SignMesh key={i} s={s} />)}</> }

export function Sky({ inside }: { inside: boolean }) {
  const sun = useRef<THREE.DirectionalLight>(null), hemi = useRef<THREE.HemisphereLight>(null), { scene } = useThree(), c = useMemo(() => ({ day: new THREE.Color('#9fdcf7'), dusk: new THREE.Color('#ffb28a'), night: new THREE.Color('#1c2a5c'), rain: new THREE.Color('#a9bccb'), cur: new THREE.Color(), room: new THREE.Color('#7db4dc') }), [])
  useFrame(() => {
    const l = useGame.getState().life; if (!l) return; const n = night(l.minute), dusk = Math.max(0, 1 - Math.abs(n - 0.5) * 2)
    c.cur.copy(l.weather === 'rain' ? c.rain : c.day).lerp(c.dusk, dusk * 0.8).lerp(c.night, n * n)
    if (inside) c.cur.copy(c.room)
    if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color(); (scene.background as THREE.Color).copy(c.cur)
    if (inside) scene.fog = null; else { if (!scene.fog) scene.fog = new THREE.Fog('#fff', 55, 130); scene.fog.color.copy(c.cur) }
    glowMat.emissiveIntensity = inside ? 0.35 : n * 1.1
    if (hemi.current) hemi.current.intensity = inside ? 2.05 : 1.85 - n * 1.0
    if (sun.current) { sun.current.intensity = inside ? 1.35 : (l.weather === 'rain' ? 1 : 2.0) * (1 - n) + n * 0.45; sun.current.color.set(n > 0.6 ? '#a9bcff' : dusk > 0.2 ? '#ffc08a' : '#fff3dc'); const a = inside ? 0.5 : (l.minute / 60 - 12) / 7 * 0.9; const x = Math.round(live.x), z = Math.round(live.z); sun.current.position.set(x + Math.sin(a) * 26, 30, z + 16); sun.current.target.position.set(x, 0, z); sun.current.target.updateMatrixWorld() }
  })
  return <><hemisphereLight ref={hemi} args={['#ffffff', '#c9b79c', 1.9]} /><directionalLight ref={sun} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-far={80} shadow-bias={-0.0006} shadow-normalBias={0.05} /></>
}
export function Rain({ snow }: { snow?: boolean }) {
  const m = useRef<THREE.LineSegments>(null), geo = useMemo(() => { const p = new Float32Array(260 * 6); for (let i = 0; i < 260; i++) { const x = Math.random() * 30 - 15, y = Math.random() * 14, z = Math.random() * 30 - 15; p.set([x, y, z, x + (snow ? 0.12 : 0), y + (snow ? 0.12 : 0.6), z], i * 6) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return g }, [])
  useFrame((_, dt) => { if (!m.current) return; m.current.position.set(live.x, 0, live.z); const a = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 260; i++) { let y = a.getY(i * 2) - dt * (snow ? 1.8 : 17); if (y < 0) y += 14; a.setY(i * 2, y); a.setY(i * 2 + 1, y + (snow ? 0.12 : 0.6)) } a.needsUpdate = true })
  return <lineSegments ref={m} geometry={geo} frustumCulled={false}><lineBasicMaterial color={snow ? '#ffffff' : '#e8f4ff'} transparent opacity={snow ? 0.95 : 0.5} /></lineSegments>
}
const M = (c: string) => <meshLambertMaterial color={c} />
export function TownLife() {
  const bus = useRef<THREE.Group>(null), otters = useRef<THREE.Group>(null), cat = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, k = (t / 26) % 1, x = k < 0.42 ? -100 + (k / 0.42) * 112 : k < 0.6 ? 12 : 12 + ((k - 0.6) / 0.4) * 95
    if (bus.current) bus.current.position.x = x
    otters.current?.children.forEach((o, i) => { const a = t * 0.3 + i * 0.42; o.position.set(51 + Math.cos(a) * 3.4, 0.14 + Math.sin(t * 3 + i) * 0.04, 1 + Math.sin(a) * 3.4); o.rotation.y = -a })
    if (cat.current) { cat.current.position.x = -28 + Math.sin(t * 0.18) * 4; cat.current.rotation.y = Math.cos(t * 0.18) > 0 ? Math.PI / 2 : -Math.PI / 2 }
  })
  return <>
    <group ref={bus} position={[0, 0, 21.4]}><mesh castShadow position={[0, 1.75, 0]}><boxGeometry args={[9, 2.5, 2.4]} />{M('#19a78f')}</mesh><mesh position={[0, 2.15, 0]}><boxGeometry args={[8.4, 0.95, 2.44]} />{M('#22315a')}</mesh><mesh position={[0, 3.05, 0]}><boxGeometry args={[8.8, 0.16, 2.3]} />{M('#ffffff')}</mesh>{[-3, 3].map(x => <mesh key={x} position={[x, 0.45, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.48, 0.48, 2.5, 12]} />{M('#23283a')}</mesh>)}</group>
    <group ref={otters}>{[1, 0.85, 0.7].map(s => <group key={s} scale={s}><mesh><sphereGeometry args={[0.3, 8, 6]} />{M('#7a5540')}</mesh><mesh position={[0, 0.12, -0.42]}><sphereGeometry args={[0.2, 8, 6]} />{M('#946a50')}</mesh></group>)}</group>
    <group ref={cat} position={[-28, 0.1, -30]}><mesh position={[0, 0.24, 0]}><boxGeometry args={[0.2, 0.22, 0.5]} />{M('#f0a04b')}</mesh><mesh position={[0, 0.42, 0.3]}><boxGeometry args={[0.24, 0.22, 0.2]} />{M('#f0a04b')}</mesh>{[-0.08, 0.08].map(x => <mesh key={x} position={[x, 0.56, 0.3]}><coneGeometry args={[0.05, 0.1, 4]} />{M('#f0a04b')}</mesh>)}<mesh position={[0, 0.42, -0.32]} rotation-x={-0.6}><boxGeometry args={[0.05, 0.42, 0.05]} />{M('#f0a04b')}</mesh>{[-0.07, 0.07].flatMap(x => [-0.18, 0.18].map(z => <mesh key={x + ':' + z} position={[x, 0.07, z]}><boxGeometry args={[0.05, 0.14, 0.05]} />{M('#ffffff')}</mesh>))}</group>
  </>
}
/** Inward-facing walls: seen from outside they vanish, so the camera can always look in. */
export function RoomShell({ id }: { id: string }) {
  const r = ROOMS[id], H = 2.9, w = (x: number, z: number, ry: number, len: number) => <group key={`${x},${z}`} position={[x, 0, z]} rotation-y={ry}><mesh position={[0, H / 2, 0]} receiveShadow><planeGeometry args={[len, H]} /><meshLambertMaterial color={r.wall} /></mesh><mesh position={[0, 0.12, 0.03]}><planeGeometry args={[len, 0.24]} /><meshLambertMaterial color="#ffffff" /></mesh></group>
  return <><mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[r.w, r.d]} /><meshLambertMaterial color={r.floor} /></mesh>{w(0, -r.d / 2, 0, r.w)}{w(0, r.d / 2, Math.PI, r.w)}{w(-r.w / 2, 0, Math.PI / 2, r.d)}{w(r.w / 2, 0, -Math.PI / 2, r.d)}<mesh position={[0, 0.02, r.d / 2 - 0.5]} rotation-x={-Math.PI / 2}><planeGeometry args={[1.8, 0.8]} /><meshLambertMaterial color="#1d3f94" /></mesh></>
}
export const footprint = (item: string, rot: number): [number, number] => { const [w, d] = GOODS.find(g => g.id === item)!.size!; return rot % 2 ? [d, w] : [w, d] }
const Piece = ({ p }: { p: Placed }) => <group position={[p.x, 0, p.z]} rotation-y={p.rot * Math.PI / 2} onClick={e => { const s = useGame.getState(); if (s.deco && !s.deco.from) return; if (!s.deco && !decorating.on) return; e.stopPropagation(); useGame.setState({ deco: { item: p.item, x: p.x, z: p.z, rot: p.rot, from: p.id } }) }}><BuiltMesh b={furnitureKit(p.item)} /></group>
export const decorating = { on: false }
export function decoValid(d: { item: string; x: number; z: number; rot: number; from?: string }, sp: Space) {
  const { colliders, placed } = sp
  const [w, h] = footprint(d.item, d.rot), flat = d.item === 'rug', hit = (c: { x: number; z: number; w: number; d: number }) => Math.abs(d.x - c.x) < (w + c.w) / 2 - 0.12 && Math.abs(d.z - c.z) < (h + c.d) / 2 - 0.12
  if (Math.abs(d.x) + w / 2 > sp.w / 2 - 0.05 || Math.abs(d.z) + h / 2 > sp.d / 2 - 0.05) return false
  if (Math.abs(d.x - sp.clear[0]) < w / 2 + 0.6 && Math.abs(d.z - sp.clear[1]) < h / 2 + 0.7) return false // keep the front door clear
  return flat || !(colliders.some(hit) || placed.some(p => p.id !== d.from && p.item !== 'rug' && hit({ x: p.x, z: p.z, w: footprint(p.item, p.rot)[0], d: footprint(p.item, p.rot)[1] })))
}
export function HomeFurniture() {
  const l = useGame(s => s.life!), sp = homeSpace(l)!, placed = sp.placed, d = useGame(s => s.deco), ok = d ? decoValid(d, sp) : false
  useEffect(() => () => { useGame.setState({ deco: null }); decorating.on = false }, [])
  const move = (e: { point: THREE.Vector3; stopPropagation: () => void }) => { const s = useGame.getState().deco; if (!s) return; e.stopPropagation(); useGame.setState({ deco: { ...s, x: Math.round(e.point.x * 2) / 2, z: Math.round(e.point.z * 2) / 2 } }) }
  return <group position-y={sp.y}>{placed.filter(p => p.id !== d?.from).map(p => <Piece key={p.id} p={p} />)}
    {d && <><group position={[d.x, 0.02, d.z]} rotation-y={d.rot * Math.PI / 2}><BuiltMesh b={furnitureKit(d.item)} /></group><mesh position={[d.x, 0.09, d.z]} rotation-x={-Math.PI / 2}><planeGeometry args={footprint(d.item, d.rot)} /><meshBasicMaterial color={ok ? '#2fd18a' : '#ff4d4d'} transparent opacity={0.5} /></mesh><gridHelper args={[Math.max(sp.w, sp.d), Math.max(sp.w, sp.d), '#ffffff', '#ffffff']} position-y={0.06} /><mesh rotation-x={-Math.PI / 2} position-y={0.05} onPointerDown={move} onPointerMove={e => e.buttons && move(e)}><planeGeometry args={[sp.w, sp.d]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh></>}</group>
}
