import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Look } from '../game/types'
const pts: [number, number][] = [[0, 0.66], [1, 0.8], [4, 1.02], [7, 1.2], [12, 1.45], [16, 1.64], [22, 1.7], [60, 1.7], [75, 1.62], [100, 1.54]]
export function heightAt(y: number) { for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]) } return 1.54 }
const mats = new Map<string, THREE.MeshLambertMaterial>()
const mat = (c: string) => { let m = mats.get(c); if (!m) mats.set(c, m = new THREE.MeshLambertMaterial({ color: c })); return m }
const G = { torso: new THREE.CylinderGeometry(0.72, 1, 1, 10), ball: new THREE.SphereGeometry(1, 14, 11), limb: new THREE.CapsuleGeometry(1, 1.6, 3, 7), half: new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), box: new THREE.BoxGeometry(1, 1, 1), smile: new THREE.TorusGeometry(1, 0.2, 4, 8, Math.PI), ring: new THREE.TorusGeometry(1, 0.16, 5, 14), shadow: new THREE.CircleGeometry(1, 16) }
const shadowMat = new THREE.MeshBasicMaterial({ color: '#1c2440', transparent: true, opacity: 0.13, depthWrite: false })
const mixHair = (hex: string, y: number) => { const t = Math.max(0, Math.min(1, (y - 48) / 24)); return '#' + new THREE.Color(hex).lerp(new THREE.Color('#eef0f2'), t).getHexString() }
export interface Motion { speed: number; air?: boolean }
/** One low-poly person, drawn from age and look. Height, proportions, hair colour and posture all follow age. */
export function Person({ look, ageM, motion, riding, wave, hat }: { look: Look; hat?: string; ageM: number; motion: RefObject<Motion>; riding?: boolean | 'moto'; wave?: boolean }) {
  const y = Math.floor(ageM / 12), H = heightAt(ageM / 12), crawl = ageM < 13, old = y > 70
  const head = H * (y < 2 ? 0.2 : y < 8 ? 0.165 : y < 14 ? 0.142 : 0.128), leg = (H - head * 2) * 0.46, tor = (H - head * 2) * 0.56, wid = H * (y < 3 ? 0.16 : 0.125)
  const la = useRef<THREE.Group>(null), ra = useRef<THREE.Group>(null), ll = useRef<THREE.Group>(null), rl = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null)
  const phase = useRef(Math.random() * 6), hair = useMemo(() => mixHair(look.hair, y), [look.hair, y])
  useFrame((_, dt) => {
    const v = motion.current?.speed ?? 0, walk = Math.min(1, v / 1.5); phase.current += dt * (v > 0.1 ? 4 + v * 1.7 : 1.6); const s = Math.sin(phase.current)
    if (!ll.current || !rl.current || !la.current || !ra.current || !body.current) return
    if (riding) { ll.current.rotation.x = -0.9 + s * 0.5; rl.current.rotation.x = -0.9 - s * 0.5; la.current.rotation.x = ra.current.rotation.x = -1.1; body.current.position.y = 0.32; return }
    ll.current.rotation.x = s * 0.75 * walk; rl.current.rotation.x = -s * 0.75 * walk; la.current.rotation.x = -s * 0.6 * walk; ra.current.rotation.x = wave && walk < 0.1 ? -2.6 + Math.sin(phase.current * 5) * 0.25 : s * 0.6 * walk
    if (motion.current?.air) { la.current.rotation.x = ra.current.rotation.x = -2.7; ll.current.rotation.x = 0.5; rl.current.rotation.x = -0.35 }
    if (crawl) { la.current.rotation.x = -1.5 + s * 0.4 * walk; ra.current.rotation.x = -1.5 - s * 0.4 * walk }
    body.current.position.y = crawl ? 0.02 : Math.abs(s) * 0.035 * walk + (walk < 0.1 ? Math.sin(phase.current) * 0.008 : 0)
  })
  const skin = mat(look.skin), top = mat(look.top), bot = mat(look.bottom), hm = mat(look.style === 'tudung' ? look.top : hair), ink = mat('#241c33')
  const limb = (r: React.RefObject<THREE.Group | null>, x: number, yy: number, len: number, rad: number, m: THREE.Material, end: THREE.Material) => <group ref={r} position={[x, yy, 0]}><mesh geometry={G.limb} material={m} position={[0, -len / 2, 0]} scale={[rad, len / 3.6, rad]} /><mesh geometry={G.ball} material={end} position={[0, -len, rad * 0.3]} scale={[rad * 1.15, rad * 0.95, rad * 1.4]} /></group>
  return <group>
    <mesh geometry={G.shadow} material={shadowMat} rotation-x={-Math.PI / 2} position-y={0.075} scale={wid * 1.8} />
    <group ref={body}><group rotation-x={crawl ? 1.15 : old ? 0.12 : 0} position-y={crawl ? 0.02 : 0}>
      {limb(ll, -wid * 0.45, leg, leg * 0.92, wid * 0.36, bot, mat('#f7f4ee'))}{limb(rl, wid * 0.45, leg, leg * 0.92, wid * 0.36, bot, mat('#f7f4ee'))}
      <mesh castShadow geometry={G.torso} material={top} position={[0, leg + tor * 0.47, 0]} scale={[wid, tor, wid * 0.78]} />
      {limb(la, -wid * 0.95, leg + tor * 0.86, tor * 0.86, wid * 0.26, top, skin)}{limb(ra, wid * 0.95, leg + tor * 0.86, tor * 0.86, wid * 0.26, top, skin)}
      <group position={[0, leg + tor + head * 0.82, old ? 0.05 : 0]} rotation-x={crawl ? -1 : old ? -0.1 : 0} scale={head}>
        <mesh castShadow geometry={G.ball} material={skin} />
        <mesh geometry={G.ball} material={ink} position={[-0.36, 0.02, 0.9]} scale={[0.105, 0.15, 0.07]} /><mesh geometry={G.ball} material={ink} position={[0.36, 0.02, 0.9]} scale={[0.105, 0.15, 0.07]} />
        <mesh geometry={G.smile} material={ink} position={[0, -0.28, 0.93]} rotation={[0.3, 0, Math.PI]} scale={0.17} />
        <mesh geometry={G.ball} material={mat('#ff9d8a')} position={[-0.6, -0.24, 0.76]} scale={[0.14, 0.09, 0.05]} /><mesh geometry={G.ball} material={mat('#ff9d8a')} position={[0.6, -0.24, 0.76]} scale={[0.14, 0.09, 0.05]} />
        {(look.glasses && y > 6 || y > 66) && <>{[-0.36, 0.36].map(x => <mesh key={x} geometry={G.ring} material={ink} position={[x, 0.02, 0.98]} scale={0.24} />)}</>}
        {y < 1 ? <mesh geometry={G.ball} material={hm} position={[0, 0.98, 0.1]} scale={[0.2, 0.16, 0.2]} /> : <>
          <mesh geometry={G.half} material={hm} position={[0, 0.06, -0.1]} rotation-x={-0.32} scale={[1.1, 1.08, 1.1]} />
          {look.style === 'bob' && <mesh geometry={G.ball} material={hm} position={[0, -0.22, -0.34]} scale={[1.12, 0.86, 0.82]} />}
          {look.style === 'ponytail' && <mesh geometry={G.ball} material={hm} position={[0, -0.1, -1.25]} scale={[0.3, 0.75, 0.34]} />}
          {look.style === 'bun' && <mesh geometry={G.ball} material={hm} position={[0, 0.95, -0.62]} scale={0.46} />}
          {look.style === 'curly' && [-0.7, 0, 0.7].map(x => <mesh key={x} geometry={G.ball} material={hm} position={[x, 0.74 - Math.abs(x) * 0.35, 0.16]} scale={0.46} />)}
          {look.style === 'tudung' && <><mesh geometry={G.ball} material={hm} position={[0, -0.12, -0.24]} scale={[1.14, 1.12, 1]} /><mesh geometry={G.torso} material={hm} position={[0, -1.05, 0.02]} scale={[1.15, 0.9, 1]} /></>}
          {look.style === 'songkok' && <mesh geometry={G.torso} material={ink} position={[0, 0.85, -0.05]} scale={[1.02, 0.6, 1.02]} />}
        </>}
        {hat && y >= 1 && <Hat id={hat} />}
      </group>
      {y > 78 && <mesh geometry={G.box} material={mat('#8a6248')} position={[wid * 1.5, 0.42, 0.2]} scale={[0.04, 0.84, 0.04]} />}
    </group></group>
    {riding === true && <group>{[-0.55, 0.55].map(z => <mesh key={z} geometry={G.ring} material={ink} position={[0, 0.36, z]} rotation-y={Math.PI / 2} scale={0.33} />)}<mesh geometry={G.box} material={mat('#19b5b0')} position={[0, 0.6, 0]} scale={[0.07, 0.07, 1]} /><mesh geometry={G.box} material={mat('#19b5b0')} position={[0, 0.95, 0.5]} scale={[0.6, 0.06, 0.06]} /><mesh geometry={G.box} material={mat('#19b5b0')} position={[0, 0.66, 0.52]} scale={[0.06, 0.64, 0.06]} /></group>}
  </group>
}

const cone = new THREE.ConeGeometry(1, 1, 12), disc = new THREE.CylinderGeometry(1, 1, 1, 18), spike = new THREE.ConeGeometry(0.16, 0.34, 5)
/** Dress-up headwear, sized in head radii so it fits every age. */
function Hat({ id }: { id: string }) {
  if (id === 'cap') return <group position={[0, 0.34, -0.06]}><mesh geometry={G.half} material={mat('#e2493a')} scale={[1.2, 1.02, 1.2]} /><mesh geometry={disc} material={mat('#c4372a')} position={[0, 0.04, 0.98]} scale={[0.72, 0.09, 0.62]} /></group>
  if (id === 'straw') return <group position={[0, 0.56, -0.05]}><mesh geometry={disc} material={mat('#eac77b')} scale={[1.95, 0.08, 1.95]} /><mesh geometry={G.half} material={mat('#e0b862')} scale={[1.12, 0.86, 1.12]} /><mesh geometry={disc} material={mat('#e2574c')} position={[0, 0.16, 0]} scale={[1.13, 0.2, 1.13]} /></group>
  if (id === 'party') return <group position={[0, 1, -0.05]} rotation-z={-0.18}><mesh geometry={cone} material={mat('#e0558f')} position={[0, 0.62, 0]} scale={[0.62, 1.4, 0.62]} /><mesh geometry={G.ball} material={mat('#ffd23f')} position={[0, 1.36, 0]} scale={0.2} /></group>
  if (id === 'flowers') return <group position={[0, 0.58, -0.05]}>{Array.from({ length: 10 }, (_, i) => <mesh key={i} geometry={G.ball} material={mat(['#ff9ec4', '#ffffff', '#ffd23f', '#ff6b57', '#c9a8ff'][i % 5])} position={[Math.cos(i * 0.628) * 1.06, 0.06, Math.sin(i * 0.628) * 1.06]} scale={0.27} />)}</group>
  if (id === 'phones') return <group position={[0, 0.05, 0]}><mesh geometry={G.ring} material={mat('#1d3f94')} scale={1.16} />{[-1.14, 1.14].map(x => <mesh key={x} geometry={disc} material={mat('#ffd23f')} position={[x, 0, 0]} rotation-z={Math.PI / 2} scale={[0.44, 0.3, 0.44]} />)}</group>
  if (id === 'durian') return <group position={[0, 0.3, -0.05]}><mesh geometry={G.half} material={mat('#8fae3a')} scale={[1.26, 1.14, 1.26]} />{Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, t = Math.acos(1 - (i + 0.5) / 26); const d = new THREE.Vector3(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)); return <mesh key={i} geometry={spike} material={mat('#6f8f28')} position={[d.x * 1.3, d.y * 1.18, d.z * 1.3]} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)} /> })}</group>
  return <group position={[0, 0.82, -0.05]}><mesh geometry={disc} material={mat('#ffd23f')} scale={[0.96, 0.4, 0.96]} />{Array.from({ length: 6 }, (_, i) => <mesh key={i} geometry={cone} material={mat(i % 2 ? '#ffd23f' : '#ffbf1f')} position={[Math.cos(i * 1.047) * 0.8, 0.42, Math.sin(i * 1.047) * 0.8]} scale={[0.3, 0.6, 0.3]} />)}</group>
}
