import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'
import { Person as Body, heightAt, type Motion } from './Person'
import { ROOMS } from './rooms'
import { HALF } from './town'
import { CAMP, CAMP_HALF } from './camp'
import { PADS } from './decor'
import { TRAVEL } from '../config/travel'
import { districtOf } from '../config/districts'
import { CITY_HALF, STOPS, TRACK, TRACK_HALF } from './city'
import { VehicleBody } from './Vehicle'
import { vehicleType } from '../config/transport'
import { FLOOR_H, insideAt } from './house'
import { OUTFITS } from '../config/family'
import { BRANCHES } from '../config/service'
import type { Box2 } from './kit'
import { findPath } from './path'
import { whereIs } from './schedule'
import { live } from '../game/live'
import { bounced, didJump, isOutdoor, walked, crash, busy, hitCheckpoint, mut, sleep, toast, useGame } from '../game/store'
import { decayNeeds, years } from '../game/sim'
import { beamAt, activeSpots, suggest } from '../game/spots'
import type { Life, Person } from '../game/types'
import { cut, textTexture } from './Scenery'
import { sfx } from '../game/audio'

const TURN = (a: number, b: number, t: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t }
export function walkSpeed(l: Life, riding: boolean) { const y = years(l.me.ageM); return riding ? 9.5 : l.me.ageM < 13 ? 1.7 : y < 4 ? 3 : y < 10 ? 4.6 : y < 60 ? 5.4 : y < 76 ? 4.4 : 3.3 }

/** Babies and children are small, so the camera sits closer to them. */
const near = (h: number) => Math.max(0.68, Math.min(1, 0.52 + h * 0.32))
export function Player({ colliders, scene }: { colliders: Box2[]; scene: string }) {
  const g = useRef<THREE.Group>(null), motion = useRef<Motion>({ speed: 0 }), me = useGame(s => s.life!.me), riding = useGame(s => s.riding), car = useGame(s => s.car), hat = useGame(s => s.life!.fun.hat), moto = car ? vehicleType(car).cls === 'bike' : false, tilt = useRef<THREE.Group>(null), { camera, gl } = useThree()
  const look = useRef(new THREE.Vector3()), tick = useRef(0), dist = useRef(live.zoom), hole = useRef(0)
  useEffect(() => () => { cut.r.value = 0 }, [])
  useFrame(({ size }, raw) => {
    const dt = Math.min(raw, 0.05), st = useGame.getState(), l = st.life; if (!l || !g.current) return
    const stop = busy(), K = live.keys
    let ix = live.joy.x + (K.has('d') || K.has('arrowright') ? 1 : 0) - (K.has('a') || K.has('arrowleft') ? 1 : 0), iz = live.joy.y + (K.has('s') || K.has('arrowdown') ? 1 : 0) - (K.has('w') || K.has('arrowup') ? 1 : 0)
    const vt = st.car ? vehicleType(st.car) : null, n = Math.hypot(ix, iz); if (n > 1) { ix /= n; iz /= n }
    const max = walkSpeed(l, st.riding) * (l.needs.energy < 8 ? 0.6 : 1), want = stop ? 0 : Math.min(1, n) * max
    if (vt) { // vehicles: up to go, down to brake then reverse, sideways to steer
      const lim = scene === 'track' ? Math.min(9.5, vt.speed) : vt.speed, gas = stop ? 0 : -iz, goal = gas > 0.05 ? gas * lim : gas < -0.05 ? gas * 4.2 : 0, rate = gas < -0.05 && live.speed > 0.3 ? 2.6 : Math.abs(gas) > 0.05 ? 0.95 : 1.1
      live.speed += (goal - live.speed) * Math.min(1, dt * rate); if (Math.abs(gas) < 0.05 && Math.abs(live.speed) < 0.35) live.speed = 0; if (stop) live.speed = 0; live.steer += ((stop ? 0 : ix) - live.steer) * Math.min(1, dt * 9)
      live.ry -= live.steer * dt * 2.5 * live.speed / (Math.abs(live.speed) + 3.2) * (vt.cls === 'bike' ? 1.15 : 1); live.x += Math.sin(live.ry) * live.speed * dt; live.z += Math.cos(live.ry) * live.speed * dt; if (Math.abs(live.speed) > 0.6) live.yaw = TURN(live.yaw, live.ry + Math.PI, Math.min(1, dt * 2.6))
      if (tilt.current) tilt.current.rotation.z = vt.cls === 'bike' ? live.steer * Math.min(1, live.speed / 8) * 0.42 : -live.steer * Math.min(1, live.speed / 12) * 0.05
    } else live.speed += (want - live.speed) * Math.min(1, dt * 11)
    if (!vt && !stop && n > 0.08) { const a = Math.atan2(ix, iz) + live.yaw; live.ry = TURN(live.ry, a, Math.min(1, dt * 12)); live.x += Math.sin(a) * live.speed * dt; live.z += Math.cos(a) * live.speed * dt }
    // jumping, landing on low things, and trampolines
    const outside = isOutdoor(scene) && scene !== 'lot', wasY = live.y; let floor = 0
    if (vt) { live.y = 0; live.vy = 0 } else {
      if (outside) for (const c of colliders) if (!c.ghost && (c.y1 ?? 3) <= live.y + 0.3 && (c.y1 ?? 3) > floor && Math.abs(live.x - c.x) < c.w / 2 + 0.2 && Math.abs(live.z - c.z) < c.d / 2 + 0.2) floor = c.y1!
      if (live.jump && !stop && live.y <= floor + 0.02 && l.me.ageM >= 13) { live.vy = l.me.ageM > 70 * 12 ? 4.8 : 6.3; live.y = floor + 0.03; sfx('jump'); didJump() }
      if (live.y > floor + 0.001 || live.vy > 0) { live.vy -= 16 * dt; live.y += live.vy * dt; if (live.y <= floor) { live.y = floor; live.vy = 0 } }
      if (scene === 'town' && !stop && live.y < 0.2 && live.vy <= 0 && l.me.ageM >= 13 && !st.riding && PADS.some(p => Math.hypot(live.x - p[0], live.z - p[1]) < 1.1)) { live.vy = 12.4; live.y = 0.21; bounced() }
    }
    live.jump = false; live.air = live.y > floor + 0.15; motion.current.air = live.air
    if (!vt && live.speed > 0.5 && !stop && (live.walked += live.speed * dt) > 25) { live.walked = 0; walked(25) }
    // push out of walls
    const rad = scene === 'own' || scene === 'lot' ? 0.26 : vt ? (vt.cls === 'bike' ? 0.5 : 0.95) : 0.32, home = scene === 'own' || scene === 'lot' ? l.homes.find(h => h.id === l.at)?.plan : undefined, base = home ? l.level * FLOOR_H : 0, room = ROOMS[scene] ?? (scene === 'own' && home ? { w: home.w, d: home.d } : undefined), bx = room ? room.w / 2 - 0.35 : scene === 'lot' && home ? home.w / 2 + 8 : districtOf(scene) ? districtOf(scene)!.half[0] : scene === 'trip' ? TRAVEL.half[0] : scene === 'city' ? CITY_HALF[0] : scene === 'track' ? TRACK_HALF[0] : scene === 'camp' ? CAMP_HALF[0] : HALF, bz = room ? room.d / 2 - 0.35 : scene === 'lot' && home ? home.d / 2 + 5 : districtOf(scene) ? districtOf(scene)!.half[1] : scene === 'trip' ? TRAVEL.half[1] : scene === 'city' ? CITY_HALF[1] : scene === 'track' ? TRACK_HALF[1] : scene === 'camp' ? CAMP_HALF[1] : HALF - 6
    for (const c of colliders) { if (c.ghost || (c.y0 ?? 0) > 1.6 + (outside ? live.y : 0) || (c.y1 ?? 3) < 0.2 || (outside && (c.y1 ?? 3) <= Math.max(live.y, wasY) + 0.3)) continue; const dx = live.x - c.x, dz = live.z - c.z, px = c.w / 2 + rad - Math.abs(dx), pz = c.d / 2 + rad - Math.abs(dz); if (px > 0 && pz > 0) { if (vt && Math.abs(live.speed) > 1) { live.speed *= -0.25; crash() } if (px < pz) live.x += Math.sign(dx || 1) * px; else live.z += Math.sign(dz || 1) * pz } }
    live.x = Math.max(-bx, Math.min(bx, live.x)); live.z = Math.max(-bz, Math.min(bz, live.z))
    const inHouse = scene === 'lot' && !!home && (l.level > 0 || insideAt(home, 0, live.x, live.z)); if (inHouse !== st.inHouse) useGame.setState({ inHouse })
    g.current.position.set(live.x, base + live.y, live.z); g.current.rotation.y = live.ry; motion.current.speed = stop ? 0 : live.speed
    // camera
    const h = heightAt(l.me.ageM / 12), tall = size.height > size.width, fov = tall ? 56 : 50, iso = st.cam === 'iso', inside = !!room || inHouse, pitch = iso ? 0.85 : home && inside ? Math.max(0.78, live.pitch) : inside ? Math.max(tall ? 0.62 : 0.5, live.pitch) : live.pitch
    const lens = camera as THREE.PerspectiveCamera; if (lens.fov !== fov) { lens.fov = fov; lens.updateProjectionMatrix() }
    let d = (iso ? live.zoom * (inside ? 1.5 : 2.6) : live.zoom * (inside ? 1.05 : 1)) * (vt ? 1.3 : near(h))
    // indoors, stop the view sliding past the walls: hold it back a little, with the character lower on screen
    const keep = room && !home ? Math.min(d * 0.26, 1.9) : 0, hold = (v: number, m: number) => Math.max(-Math.max(0, m - keep), Math.min(Math.max(0, m - keep), v))
    const tx = keep ? hold(live.x, bx + 0.6) : live.x, ty = base + live.y * 0.85 + h * 0.8 + (inside ? 0.25 : 0.55), tz = keep ? hold(live.z, bz) : live.z
    const cx = Math.sin(live.yaw) * Math.cos(pitch), cz = Math.cos(live.yaw) * Math.cos(pitch), cy = Math.sin(pitch); let blocked = false
    if (!inside) for (let q = 0.8; q < d && !blocked; q += 0.5) { const x = tx + cx * q, y = ty + cy * q, z = tz + cz * q; blocked = colliders.some(c => c.w * c.d > 1.5 && y > (c.y0 ?? 0) - 0.2 && y < (c.y1 ?? 3) + 0.4 && Math.abs(x - c.x) < c.w / 2 + 0.3 && Math.abs(z - c.z) < c.d / 2 + 0.3) }
    dist.current = live.snap || d < dist.current ? d : dist.current + (d - dist.current) * Math.min(1, dt * 4)
    const p = new THREE.Vector3(tx + cx * dist.current, ty + cy * dist.current, tz + cz * dist.current), t = new THREE.Vector3(tx, ty, tz)
    if (live.snap) { camera.position.copy(p); look.current.copy(t); live.snap = false } else { camera.position.lerp(p, 1 - Math.exp(-dt * 12)); look.current.lerp(t, 1 - Math.exp(-dt * 14)) }
    camera.lookAt(look.current)
    // cut away buildings and posts in front of the character, unless the house builder is using the same materials
    const goal = blocked ? 1.6 : 0.16; hole.current = live.snap ? goal : hole.current + (goal - hole.current) * Math.min(1, dt * (goal > hole.current ? 4 : 7))
    camera.updateMatrixWorld(); const eye = new THREE.Vector3(live.x, base + live.y + h * 0.55, live.z).applyMatrix4(camera.matrixWorldInverse), depth = -eye.z; eye.applyMatrix4(camera.projectionMatrix)
    cut.at.value.set(eye.x / 2 + 0.5, eye.y / 2 + 0.5, depth); gl.getDrawingBufferSize(cut.size.value); cut.base.value = base; cut.r.value = st.builder || inside ? 0 : hole.current
    // clock and nearest thing to use
    if (!stop && st.speed) { live.clock += dt * 1.6 * st.speed; if (live.clock - l.minute >= 5 || live.clock < l.minute) { const m = live.clock < l.minute ? 0 : live.clock - l.minute; if (m) mut(x => { x.minute += m; decayNeeds(x, m) }); else live.clock = l.minute; if (useGame.getState().life!.minute >= 1439) { toast('You fell asleep on your feet. Someone carried you home'); sleep() } } }
    if (l.drill && !stop) { live.drillT += dt; const id = l.drill.targets[l.drill.done], t = CAMP[id] ?? TRACK[id], drive = l.drill.kind === 'drive'; if (Math.hypot(live.x - t[0], live.z - t[1]) < (drive ? 2.9 : 1.7) && (!drive || !STOPS.includes(id) || Math.abs(live.speed) < 0.5)) hitCheckpoint() }
    if ((tick.current += dt) > 0.12) {
      tick.current = 0; let best: { id: string; label: string } | null = null, bd = 1e9
      for (const s of activeSpots(l)) { const q = Math.hypot(live.x - s.x, live.z - s.z); if (q < (s.r ?? 1.4) + 0.35 && q < bd) { const label = s.label(l); if (label) { bd = q; best = { id: s.id, label } } } }
      if (!l.drill) for (const [id, q] of live.npcs) { const e = Math.hypot(live.x - q.x, live.z - q.z) + (scene === 'trip' ? 1.1 : 0.25); if (e < (scene === 'trip' ? 2.4 : 1.9) && e < bd) { const who = l.people.find(x => x.id === id); if (who) { bd = e; best = { id: 'npc:' + id, label: `Talk to ${who.given}` } } } }
      if (best?.id !== st.near?.id || best?.label !== st.near?.label) useGame.setState({ near: best })
    }
  })
  const branch = useGame(s => s.life!.ns.branch), suit = useGame(s => scene === 'wedding' ? OUTFITS.find(o => o.id === s.life!.wedding?.outfit)?.color ?? '#fbfaf5' : ''), look2 = useMemo(() => suit ? { ...me.look, top: suit, bottom: suit } : scene === 'camp' || scene === 'bunk' ? { ...me.look, top: me.look.style === 'tudung' ? '#3b4434' : BRANCHES[branch].color, bottom: '#3b4434' } : me.look, [me.look, scene, branch, suit])
  return <group ref={g}>{car ? <group ref={tilt}>{moto && <Body look={look2} ageM={me.ageM} motion={motion} riding="moto" />}<VehicleBody id={car} /></group> : <Body look={look2} ageM={me.ageM} motion={motion} riding={riding} hat={hat} />}</group>
}

function Npc({ p, grid, x, z, follow, wed, lag }: { p: Person; grid: Uint8Array | null; x: number; z: number; follow: boolean; wed: boolean; lag: number }) {
  const g = useRef<THREE.Group>(null), motion = useRef<Motion>({ speed: 0 }), pos = useRef({ x: follow ? live.x + 1 : x, z: follow ? live.z + 1 : z, ry: wed ? Math.PI : 0 }), path = useRef<[number, number][]>([]), goal = useRef(''), near = useGame(s => s.near?.id === 'npc:' + p.id)
  useEffect(() => () => { live.npcs.delete(p.id) }, [p.id])
  const suit = useGame(s => wed && s.life!.love.partner === p.id ? OUTFITS.find(o => o.id === s.life!.wedding?.outfit)?.color ?? '#fbfaf5' : ''), look = useMemo(() => suit ? { ...p.look, top: suit, bottom: suit } : p.look, [p.look, suit])
  const tex = useMemo(() => textTexture(p.given, '#ffffff', '#14294f'), [p.given])
  useFrame(({ camera }, raw) => {
    const dt = Math.min(raw, 0.05), q = pos.current; if (!g.current) return
    g.current.visible = Math.hypot(camera.position.x - q.x, camera.position.z - q.z) > 1.5 // never let someone block the view
    let v = 0
    const step = (tx: number, tz: number, sp: number) => { const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz); if (d > 0.05) { const s = Math.min(d, sp * dt); q.x += dx / d * s; q.z += dz / d * s; q.ry = TURN(q.ry, Math.atan2(dx, dz), Math.min(1, dt * 9)); v = sp } return d }
    if (follow) { const d = Math.hypot(live.x - q.x, live.z - q.z); if (d > 12) { q.x = live.x + 1; q.z = live.z + 1 } else if (d > 1.7 + lag) step(live.x, live.z, Math.min(6, 1.6 * d)) }
    else { const key = x + ',' + z; if (key !== goal.current) { if (goal.current && grid) path.current = findPath(grid, [q.x, q.z], [x, z]); else if (goal.current) path.current = [[x, z]]; goal.current = key } if (path.current.length) { const [a, b] = path.current[0]; if (step(a, b, 2.1) < 0.35) path.current.shift() } }
    const d = Math.hypot(live.x - q.x, live.z - q.z); if (v === 0 && d < (wed ? 1.6 : 3.4)) q.ry = TURN(q.ry, Math.atan2(live.x - q.x, live.z - q.z), Math.min(1, dt * 5))
    motion.current.speed = v; g.current.position.set(q.x, 0, q.z); g.current.rotation.y = q.ry; live.npcs.set(p.id, { x: q.x, z: q.z, ry: q.ry, speed: v })
  })
  return <group ref={g}><Body look={look} ageM={p.ageM} motion={motion} wave={near} />{near && <Billboard position={[0, heightAt(p.ageM / 12) + 0.42, 0]}><mesh><planeGeometry args={[0.36 * tex.aspect, 0.36]} /><meshBasicMaterial map={tex.tex} transparent /></mesh></Billboard>}</group>
}
export function Npcs({ grid, scene }: { grid: Uint8Array | null; scene: string }) {
  const l = useGame(s => s.life!), y = years(l.me.ageM)
  const minder = scene === 'town' && y < 7 ? l.people.find(p => p.alive && ['mother', 'father', 'grandmother', 'grandfather'].includes(p.rel)) : undefined
  const base = ['own', 'lot'].includes(scene) ? l.level * FLOOR_H : 0, kids = scene === 'trip' || districtOf(scene) ? l.along ? l.people.filter(p => p.alive && p.hh && p.ageM >= 12).slice(0, TRAVEL.familyMax - 1) : [] : scene === 'town' && l.along && y >= 18 ? l.people.filter(p => p.alive && p.hh && p.kid && p.ageM >= 12 && p.ageM < 132).slice(0, 3) : []
  return <group position-y={base}>{l.people.filter(p => p.alive).map(p => { const f = p === minder || kids.includes(p), w = whereIs(p, l); return f || w?.scene === scene ? <Npc key={p.id + scene + (f ? 'f' : '')} p={p} grid={grid} x={w?.x ?? 0} z={w?.z ?? 0} follow={f} wed={scene === 'wedding'} lag={Math.max(0, kids.indexOf(p)) * 0.8} /> : null })}</group>
}

/** Bouncing arrow over the thing you can use, and a light beam over where you are heading. */
export function Markers() {
  const near = useGame(s => s.near), nav = useGame(s => s.nav), l = useGame(s => s.life!), a = useRef<THREE.Mesh>(null), b = useRef<THREE.Mesh>(null)
  const spot = near && !near.id.startsWith('npc') ? activeSpots(l).find(s => s.id === near.id) : undefined
  const key = l.drill ? (l.drill.kind !== 'nav' ? l.drill.targets[l.drill.done] : null) : l.delivery ? l.delivery.targets[l.delivery.done] : nav ?? suggest(l)?.nav, beam = key ? beamAt(l, key) : null, to = beam?.pos ?? null, ring = useRef<THREE.Mesh>(null), arrow = useRef<THREE.Group>(null), up = ['own', 'lot'].includes(l.scene) ? l.level * FLOOR_H : 0
  useFrame(({ clock }) => { const t = clock.elapsedTime; if (a.current) { a.current.position.y = 1.9 + Math.sin(t * 4) * 0.12; a.current.rotation.y = t * 2 } if (b.current) { (b.current.material as THREE.MeshBasicMaterial).opacity = 0.34 + Math.sin(t * 3) * 0.1; if (arrow.current && to) { const dx = to[0] - live.x, dz = to[1] - live.z, d = Math.hypot(dx, dz); arrow.current.visible = d > 2 && !live.y; if (d > 0.1) { arrow.current.position.set(live.x + dx / d * 0.95, up + 0.1, live.z + dz / d * 0.95); arrow.current.rotation.y = Math.atan2(dx, dz) } } if (ring.current) ring.current.scale.setScalar(1 + (t * 0.9 % 1) * 0.7); if (to && beam!.final && nav && Math.hypot(live.x - to[0], live.z - to[1]) < 2.5) useGame.setState({ nav: null }) } })
  return <>{spot && <group position-y={['own', 'lot'].includes(l.scene) ? l.level * FLOOR_H : 0}><mesh ref={a} position={[spot.x, 1.9, spot.z]} rotation-x={Math.PI}><coneGeometry args={[0.2, 0.36, 4]} /><meshBasicMaterial color="#ffd23f" /></mesh></group>}
    {to && <group ref={arrow} visible={false}><mesh rotation-x={Math.PI / 2} scale={[1, 1, 0.3]}><coneGeometry args={[0.22, 0.5, 3]} /><meshBasicMaterial color="#ff6b57" /></mesh></group>}
    {to && <mesh ref={ring} position={[to[0], up + 0.07, to[1]]} rotation-x={-Math.PI / 2}><ringGeometry args={[0.5, 0.64, 28]} /><meshBasicMaterial color="#ffb400" transparent opacity={0.85} depthWrite={false} /></mesh>}
    {to && <mesh ref={b} position={[to[0], up + 7, to[1]]}><cylinderGeometry args={[0.42, 0.42, 14, 10, 1, true]} /><meshBasicMaterial color="#ffd23f" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} /></mesh>}</>
}
