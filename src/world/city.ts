/** Two places a train ride away: the Marina Quay waterfront, and the Kranji driving circuit. Original buildings throughout. */
import { Kit, type Built } from './kit'
import { bench, lamp, tree } from './town'
import { seeded } from '../game/rng'
export const CITY_HALF: [number, number] = [38, 24], TRACK_HALF: [number, number] = [40, 28]
export const CITY: Record<string, [number, number]> = { mrt: [-30, 8.4], showroom: [-14, -4.4], exchange: [4, -4.4], bizhub: [22, -4.4], view: [4, 16.6], cart: [-6, 9.6], taxi: [32, 7.4] }
export const TRACK: Record<string, [number, number]> = { office: [-31, 21.6], mrt: [31, 22], start: [-22, 14], t0: [-8, 14], t1: [4, 14], t2: [16, 14], t3: [29.5, 5], t4: [20, -13.8], t5: [4, -13.8], t6: [-13, -13.8], t7: [-29, -4], t8: [-17, 1.5] }
/** Checkpoints where the vehicle must come to a full stop. */
export const STOPS = ['t2', 't5', 't8']
function tower(k: Kit, x: number, z: number, w: number, d: number, h: number, c: string, glass: string) { k.box(x, 0, z, w, h, d, c); k.block(x, z, w, d, 0, h); for (let y = 3.8; y < h - 1; y += 2.6) for (const s of [-1, 1]) { k.box(x, y, z + s * (d / 2 + 0.02), w * 0.88, 1.5, 0.06, glass, { glow: true }); k.box(x + s * (w / 2 + 0.02), y, z, 0.06, 1.5, d * 0.85, glass, { glow: true }) } }
export function buildCity(): Built {
  const k = new Kit(), r = seeded(9)
  k.box(0, -1.2, 60, 300, 0.4, 84, '#3f9fd0'); k.box(0, -0.5, -20, 300, 0.5, 76, '#e6ddd0'); k.box(0, 0, 14.6, 78, 0.1, 6.8, '#c99a68'); for (let i = 0; i < 26; i++) k.box(-37.500 + i * 3, 0.1, 17.7, 0.12, 1, 0.12, '#ffffff'); k.box(0, 1.05, 17.7, 76, 0.1, 0.14, '#ffffff'); k.block(0, 18.1, 78, 0.6)
  for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) k.box(-36.400 + i * 5.6, 0, -1.4 + j * 3.2, 5.5, 0.05, 3.1, '#f3ebdf')
  // showroom, exchange and business hub
  k.at(-14, -11, 0, () => { k.box(0, 0, 0, 15, 5, 11, '#f7fafb', { solid: true }); k.box(0, 0.2, 5.55, 14, 3.8, 0.1, '#9fd6ea', { glow: true }); k.box(0, 5, 0, 16, 0.5, 13, '#d8322c'); k.sign('Angsana Motors', 0, 4.500, 6.55, 8, 1.1, '#d8322c'); for (const [x, c] of [[-4, '#ffd23f'], [4, '#5fc0e8']] as const) { k.box(x, 0.35, 7.600, 3.2, 0.7, 1.5, c); k.box(x - 0.2, 1.05, 7.600, 1.7, 0.55, 1.3, '#23283a'); for (const a of [-1, 1]) for (const b of [-0.7, 0.7]) k.cyl(x + a, 0, 7.600 + b, 0.32, 0.2, '#23283a', { rot: [Math.PI / 2, 0, 0], seg: 10 }); k.block(x, 7.600, 3.2, 1.5) } })
  k.at(4, -11, 0, () => { k.box(0, 0, 0, 14, 8, 11, '#efe7d6', { solid: true }); for (let i = 0; i < 6; i++) k.cyl(-5.5 + i * 2.2, 0, 6.2, 0.4, 6.4, '#ffffff', { seg: 12, solid: i !== 2 && i !== 3 }); k.box(0, 6.4, 5.8, 14, 0.7, 2.6, '#ffffff'); k.roof(0, 7.1, 5.8, 14.4, 2.8, 1.7, '#d9cbb8', false); k.box(0, 0, 5.55, 2.6, 3.2, 0.1, '#22406e'); k.sign('Marina Exchange', 0, 6.76, 7.13, 7, 0.6, '#22406e') })
  k.at(22, -11, 0, () => { k.box(0, 0, 0, 13, 3.6, 11, '#22406e', { solid: true }); tower(k, 0, -0.5, 11, 9, 30, '#dfeaf6', '#8fc7e6'); k.box(0, 0.1, 5.55, 3, 2.8, 0.1, '#ffd23f'); k.sign('Towkay Hub', 0, 3.1, 5.62, 6, 0.9, '#ff6b57') })
  tower(k, -31, -16, 10, 10, 34, '#cfe0ee', '#7fb8dc'); tower(k, 36, -18, 8, 10, 40, '#f3e3da', '#ffcf9a'); tower(k, -4, -24, 9, 7, 46, '#e3e9f4', '#9fc2ea'); tower(k, 13, -25, 9, 7, 38, '#d9efe9', '#8fd3c4')
  for (let i = 0; i < 22; i++) k.box(-120 + i * 11.500, 0, -48 - (i % 3) * 9, 8, 24 + r() * 34, 8, ['#d5e3f0', '#efe0da', '#dcebe0', '#e8e2f1'][i % 4])
  // across the bay: an invented ring-shaped landmark
  k.ring(18, 13, 92, 14, 0.9, '#ffffff'); for (let i = 0; i < 12; i++) k.box(18 + Math.cos(i * 0.5236) * 14, 12.2 + Math.sin(i * 0.5236) * 14, 92, 1.6, 1.6, 1.6, i % 2 ? '#ff6b57' : '#ffd23f'); k.box(18, -1, 92, 40, 2, 10, '#8fcb68'); k.box(-46, -1, 98, 60, 5, 12, '#f3e3da'); for (let i = 0; i < 6; i++) k.box(-70 + i * 9, 4, 98, 6, 12 + (i * 5) % 14, 8, '#dfe9f2')
  station(k, -30, 4, 'Marina Quay'); k.box(-6, 0, 7.6, 2.4, 1.1, 1.1, '#ff8a3d', { solid: true }); k.box(-6, 2.1, 7.6, 3, 0.14, 2, '#ffd23f'); for (const s of [-1.3, 1.3]) k.cyl(-6 + s, 0, 7.6, 0.05, 2.1, '#ffffff', { seg: 5 }); k.sign('Kopi Cart', -6, 0.55, 8.17, 1.9, 0.6, '#1d3f94')
  k.box(32, 0, 5.6, 0.12, 2.6, 0.12, '#4d5668'); k.sign('Taxi', 32, 2.6, 5.7, 1.5, 0.7, '#ffd23f', '#14294f')
  for (const x of [-22, -12, 14, 24]) bench(k, x, 13); for (const x of [-26, -16, -1, 10, 20, 30]) { lamp(k, x, 11.2); tree(k, x + 4, 5.6, 1.1, 2) }
  return k.build()
}
export function station(k: Kit, x: number, z: number, name: string, ry = 0) { k.at(x, z, ry, () => { k.box(0, 0, 0, 9, 0.2, 5.6, '#e9edf2'); k.box(0, 0.2, -1.6, 8.6, 3, 2, '#ffffff', { solid: true }); k.box(0, 0.2, -0.56, 3.2, 2.4, 0.1, '#23283a'); for (const s of [-1, 1]) k.box(s * 0.75, 0.2, 0.2, 0.16, 1, 1.1, '#96a2b1'); for (const s of [-3.9, 3.9]) k.cyl(s, 0.2, 2, 0.14, 3, '#1d3f94', { seg: 8, solid: true }); k.box(0, 3.2, 0.2, 10, 0.3, 6, '#1d3f94', { rot: [-0.06, 0, 0] }); k.sign(`MRT ${name}`, 0, 2.9, 3.26, Math.max(4, name.length * 0.36 + 1.8), 0.8, '#d8322c'); k.block(0, 0.2, 10, 6, 2.9, 3.8, true) }) }
export function buildTrack(): Built {
  const k = new Kit(); k.box(0, -0.5, 0, 200, 0.5, 200, '#93d06f')
  const road = (x: number, z: number, w: number, d: number) => k.box(x, 0, z, w, 0.05, d, '#5f6779'); road(0, 14, 66, 7); road(0, -13.8, 66, 7); road(-29.5, 0, 7, 34); road(29.5, 0, 7, 34); road(-17, 0, 9, 9); road(-23, 0, 6, 5)
  for (let x = -22; x < 25; x += 4) for (const z of [14, -13.8]) k.box(x, 0.05, z, 1.8, 0.02, 0.14, '#ffffff'); for (let z = -8; z < 10; z += 4) for (const x of [-29.5, 29.5]) k.box(x, 0.05, z, 0.14, 0.02, 1.8, '#ffffff')
  for (const [x, z, v] of [[18.4, 14, 1], [1.6, -13.8, 1]] as const) { k.box(x, 0.05, z, 0.5, 0.03, 6.4, '#ffffff'); k.cyl(x, 0, z + 4.4 * v, 0.07, 2.4, '#ffffff', { seg: 6 }); k.sign('Stop', x - 0.05, 2.4, z + 4.4 * v, 1.1, 1.1, '#d8322c', '#ffffff', -Math.PI / 2); k.sign('Stop', x + 0.05, 2.4, z + 4.4 * v, 1.1, 1.1, '#d8322c', '#ffffff', Math.PI / 2) }
  for (const [a, b, w, d] of [[-17, -1.2, 5.6, 0.16], [-17, 4.2, 5.6, 0.16], [-14.2, 1.5, 0.16, 5.4]]) k.box(a, 0.05, b, w, 0.03, d, '#ffd23f'); k.sign('P', -12.6, 1.8, 1.5, 1.1, 1.1, '#1d3f94', '#ffffff', -Math.PI / 2)
  const cone = (x: number, z: number) => { k.cyl(x, 0.05, z, 0.32, 0.8, '#ff7a3d', { top: 0.06, seg: 8 }); k.box(x, 0.05, z, 0.8, 0.06, 0.8, '#ff7a3d'); k.block(x, z, 0.6, 0.6, 0, 0.8) }
  for (const [x, z] of [[-13, 15.6], [-13, 17], [-3, 11.2], [-3, 12.4], [9.5, 15.6], [9.5, 17], [26.8, -3], [32.2, -3], [26.8, 0], [32.2, 0], [12, -11.6], [12, -10.6], [-4, -16], [-4, -17], [-32.4, -6.5], [-26.6, -6.5], [-19.8, -1.2], [-14.2, -1.2], [-14.2, 4.2], [-19.8, 4.2]]) cone(x, z)
  for (const [x, z, w, d] of [[0, 18.2, 70, 0.4], [0, -18, 70, 0.4], [-33.6, 0, 0.4, 36], [33.6, 0, 0.4, 36]]) for (let i = 0; i < Math.max(w, d) / 4; i++) { const h = w > d; k.box(h ? -w / 2 + 2 + i * 4 : x, 0, h ? z : -d / 2 + 2 + i * 4, h ? 3.8 : 0.3, 0.4, h ? 0.3 : 3.8, i % 2 ? '#d8322c' : '#ffffff') }
  k.at(-31, 24.6, 0, () => {}); k.box(-31, 0, 25, 12, 3.4, 5, '#fff3d6', { solid: true }); k.box(-31, 3.4, 25, 13, 0.4, 6, '#ff8a3d'); k.box(-31, 0, 22.45, 2.2, 2.4, 0.12, '#7fb6d6'); k.sign('Kranji Driving Circuit', -31, 2.95, 22.44, 7.4, 0.75, '#1d3f94', '#ffffff', Math.PI); station(k, 31, 25.4, 'Kranji', Math.PI)
  for (const [x, z, s, t] of [[-8, 23, 1.4, 1], [10, 24, 1.3, 1], [0, 2, 1.6, 1], [10, -2, 1.3, 1], [17, 4, 1.3, 0], [-4, -4, 1.2, 0], [-38, -20, 1.4, 1], [38, -22, 1.4, 1], [38, 10, 1.2, 2]] as const) tree(k, x, z, s, t); for (let i = 0; i < 20; i++) k.box(-95 + i * 10, 0, -62 - (i % 3) * 7, 8, 12 + (i * 7) % 19, 7, ['#dfe9f2', '#f3e2dc', '#e3efdf'][i % 3])
  return k.build()
}
