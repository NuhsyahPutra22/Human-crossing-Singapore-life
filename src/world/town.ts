import { Kit, type Built } from './kit'
import { EVENTS, STALLS } from '../config/content'
import { seeded } from '../game/rng'
import { station } from './city'
import { decorate } from './decor'
export const HALF = 60
export const PLACES: Record<string, [number, number]> = {
  home: [-34, -25.6], lift215: [-47.5, 0], preschool: [10, -38.6], playground: [-29, -9], plaza: [-8, 5], garden: [-33.2, 12.4], shop: [32, -6.2], club: [44, -26.4],
  pond: [42.4, 2], fitness: [36, 11], bench: [50, 11], bus: [12, 14.4], school: [-34, 37.6], campus: [4, 38.6], clinic: [28, 39.6], hub: [48, 38.6],
  stall0: [-5.6, -18.3], stall1: [-0.8, -18.3], stall2: [4, -18.3], stall3: [8.8, -18.3], stall4: [13.6, -18.3], hawkerjob: [17.4, -17], safety: [20, -25.6], condo: [46, -43.8], bukit: [55, 15.8], site: [-46.6, -9.5], taxi: [22, 15.6], mrt: [-24, 8.2], unit0: [13.2, 9.4], unit1: [17.7, 9.4], unit2: [22.2, 9.4], unit3: [26.7, 9.4], grove: [49, -12.4], cat: [-28, -29.2],
}
const PASTEL = ['#ff9d8a', '#ffd76e', '#8fd3f0', '#a9dd9c', '#f5b6d2']
function hdb(k: Kit, w: number, floors: number, num: string, accent: string, accent2: string) {
  const d = 9, vh = 3.4, fh = 2.7, H = floors * fh
  k.box(0, 0, 0, w + 1, 0.16, d + 1, '#e4d8c8')
  for (let x = -w / 2 + 0.6; x <= w / 2; x += (w - 1.2) / Math.round(w / 5)) for (const z of [-d / 2 + 0.6, d / 2 - 0.6]) k.box(x, 0, z, 0.55, vh, 0.55, accent, { solid: true })
  k.box(0, 0, -1.2, 5, vh, 5.4, '#f3ece2', { solid: true }); k.box(0, 0.1, 1.55, 1.7, 2.3, 0.12, '#8c97a8')
  k.box(0, vh, 0, w, H, d, '#fbf5ec'); k.block(0, 0, w, d, vh, vh + H, true)
  for (let f = 0; f < floors; f++) {
    const y = vh + f * fh
    k.box(0, y, d / 2 + 0.35, w, 1, 0.7, f % 3 === 1 ? accent2 : accent); k.box(0, y + fh - 0.12, d / 2 + 0.35, w, 0.12, 0.8, '#ffffff')
    k.box(0, y - 0.1, -d / 2 - 0.12, w, 0.3, 0.24, f % 3 === 1 ? accent2 : accent)
    for (let x = -w / 2 + 2; x < w / 2 - 1; x += 4) {
      k.box(x, y + 1, d / 2 + 0.02, 1.3, 1.1, 0.06, '#ffe2a0', { glow: true }); k.box(x + 1.7, y + 0.05, d / 2 + 0.02, 0.9, 2.1, 0.08, f % 2 ? '#a5694b' : '#5f86a8')
      k.box(x + 0.7, y + 0.9, -d / 2 - 0.02, 1.9, 1.2, 0.06, '#ffe2a0', { glow: true })
    }
  }
  for (const s of [-1, 1]) { k.box(s * (w / 2 + 0.06), vh, 0, 0.12, H, 3, accent); k.sign(num, s * (w / 2 + 0.16), vh + H - 3.4, 0, 5.4, 3, accent2, '#ffffff', s * Math.PI / 2); for (let i = 0; i < Math.floor(floors / 2); i++) { const x = s * (w / 2 + 0.17), y = vh + 1.6 + i * 4; if (y > vh + H - 6) break; k.cyl(x, y, i % 2 ? 0.8 : -0.8, 1.7 - i * 0.12, 0.08, ['#ffd23f', '#ff9ec4', '#4cc38a', '#58b7d8'][i % 4], { rot: [0, 0, Math.PI / 2], seg: 20 }); k.cyl(x + s * 0.05, y, i % 2 ? 0.8 : -0.8, 0.95, 0.08, '#ffffff', { rot: [0, 0, Math.PI / 2], seg: 18 }); k.cyl(x + s * 0.1, y, i % 2 ? 0.8 : -0.8, 0.45, 0.08, ['#ff6b57', '#8a6df0', '#ffd23f', '#ff6b57'][i % 4], { rot: [0, 0, Math.PI / 2], seg: 14 }) } }
  k.sign(`Blk ${num}`, -w / 2 + 3.6, 2.8, d / 2 + 0.08, 3.4, 0.9, '#1d3f94')
  k.box(0, vh + H, 0, w + 0.8, 0.4, d + 1.4, '#ffffff'); k.box(-w / 4, vh + H, 0, 5, 2.4, 5, accent2); k.box(w / 4, vh + H, 0, 4, 1.8, 4, accent)
}
export function tree(k: Kit, x: number, z: number, s: number, kind: number) {
  k.cyl(x, 0, z, 0.24 * s, (kind ? 2.6 : 2.1) * s, '#8a6248', { top: 0.15 * s, seg: 6 }); k.block(x, z, 0.6, 0.6); k.block(x, z, 3.2 * s, 3.2 * s, 1.9 * s, 4 * s, true)
  if (kind === 2) { for (let i = 0; i < 6; i++) k.box(x + Math.cos(i * 1.05) * 0.8 * s, 2.5 * s, z + Math.sin(i * 1.05) * 0.8 * s, 1.9 * s, 0.09, 0.42 * s, i % 2 ? '#3f9e54' : '#57b75f', { rot: [0, -i * 1.05, -0.4] }) }
  else if (kind) { k.ball(x, 3 * s, z, 1.9 * s, '#4aa657', [1.25, 0.5, 1.25]); k.ball(x + 1.1 * s, 3.3 * s, z + 0.5 * s, 1.2 * s, '#63bb62', [1.2, 0.5, 1.2]); k.ball(x - 1 * s, 3.4 * s, z - 0.4 * s, 1.1 * s, '#3c9450', [1.2, 0.5, 1.2]) }
  else { k.ball(x, 2.8 * s, z, 1.2 * s, '#5bb45c'); k.ball(x + 0.5 * s, 3.5 * s, z, 0.8 * s, '#79c967') }
}
export function bench(k: Kit, x: number, z: number) { k.box(x, 0.42, z, 1.9, 0.1, 0.55, '#c98d5a', { solid: true }); for (const s of [-0.7, 0.7]) k.box(x + s, 0, z, 0.14, 0.42, 0.5, '#5a6172') }
export function lamp(k: Kit, x: number, z: number) { k.cyl(x, 0, z, 0.08, 4, '#4d5668', { seg: 6 }); k.box(x, 4, z, 0.7, 0.2, 0.35, '#fff1c4', { glow: true }) }
export function civic(k: Kit, w: number, d: number, h: number, wall: string, roof: string, name: string, bg: string) {
  k.box(0, 0, 0, w, h, d, wall, { solid: true }); k.box(0, h, 0, w + 1, 0.4, d + 1, roof)
  for (let y = 0; y < Math.floor(h / 3); y++) for (let x = -w / 2 + 1.6; x < w / 2 - 0.8; x += 2.6) if (y > 0 || Math.abs(x) > 2.2) { k.box(x, y * 3 + 1, d / 2 + 0.03, 1.5, 1.3, 0.08, '#ffe9b0', { glow: true }); k.box(x, y * 3 + 0.8, d / 2 + 0.12, 1.8, 0.14, 0.3, roof) }
  k.box(0, 0, d / 2 + 0.05, 2.8, 2.5, 0.12, '#7fb6d6'); k.box(0, 2.6, d / 2 + 1.1, 4.4, 0.2, 2.4, roof); for (const s of [-1.9, 1.9]) k.cyl(s, 0, d / 2 + 2, 0.12, 2.6, '#ffffff', { seg: 6 })
  k.sign(name, 0, 3.4, d / 2 + 1.35, Math.min(w - 1, name.length * 0.46 + 1.4), 1.05, bg)
}
export function buildTown(eventIndex: number, shops: { name: string; color: string }[] = [], family: string[] = []): Built {
  const k = new Kit(), r = seeded(214)
  k.box(0, -0.5, 0, 220, 0.5, 220, '#93d06f')
  const path = (x: number, z: number, w: number, d: number, c = '#f0e2cf') => k.box(x, 0, z, w, 0.06, d, c)
  // road and pavements
  k.box(0, 0, 24, 220, 0.05, 10, '#666e80'); path(0, 17.6, 220, 2.8, '#ddd3c8'); path(0, 30.4, 220, 2.8, '#ddd3c8')
  for (let x = -106; x < 110; x += 5) k.box(x, 0.05, 24, 2.4, 0.02, 0.16, '#ffffff')
  path(-8, -3, 4, 40); path(-14, -24, 52, 3.4); path(12, -5, 44, 3); path(28, -24, 36, 3); path(33, -13, 3, 24); path(-22, 7, 30, 2.6); path(-34, -20, 3.4, 8); path(-26, 1, 3, 12); path(-49, -11, 3, 30); path(-48, 7, 18, 2.6); path(43, -2, 12, 3)
  k.box(-8, 0.03, 5, 16, 0.06, 11, '#ffc9a8'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) k.box(-14 + i * 4, 0.05, 1.6 + j * 3.6, 3.8, 0.06, 3.4, '#ff9f86')
  for (const [x, z] of [[-34, 34.5], [4, 35], [28, 35.6], [48, 35]]) path(x, z, 4.4, 9)
  // housing blocks
  k.at(-34, -32, 0, () => hdb(k, 40, 9, '214', '#ff8f7a', '#ffd15c')); k.at(-55, 0, Math.PI / 2, () => hdb(k, 32, 7, '215', '#5fc0e8', '#8a7be0')); k.at(10, -46, 0, () => hdb(k, 36, 11, '216', '#7ccf8a', '#ff9d5c'))
  k.box(10, 0, -45.4, 18, 3.3, 7.6, '#fff0b8', { solid: true }); for (let i = 0; i < 6; i++) k.cyl(3 + i * 2.8, 0.6, -41.55, 0.7, 0.08, PASTEL[i % 5], { rot: [Math.PI / 2, 0, 0], seg: 14 }); k.box(10, 0, -41.5, 2.4, 2.3, 0.15, '#7fb6d6'); k.sign('Little Sprouts Preschool', 10, 2.85, -41.4, 8, 0.8, '#e2574c')
  // distant skyline
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, R = 84 + (i % 3) * 7, h = 14 + r() * 26; k.box(Math.cos(a) * R, 0, Math.sin(a) * R, 14, h, 9, ['#dfe9f2', '#f3e2dc', '#e3efdf', '#efe7f3'][i % 4], { rot: [0, -a + Math.PI / 2, 0] }); k.box(Math.cos(a) * R, h, Math.sin(a) * R, 6, 2.4, 5, PASTEL[i % 5], { rot: [0, -a + Math.PI / 2, 0] }) }
  // original mosaic snail playground
  k.cyl(-30, 0, -9, 8.4, 0.09, '#ef7f6d', { seg: 28 }); k.cyl(-30, 0.02, -9, 6, 0.1, '#ffcf6b', { seg: 28 }); k.cyl(-30, 0.04, -9, 3.6, 0.1, '#58b7d8', { seg: 24 })
  k.cyl(-31.5, 0.3, -11, 1.9, 1.5, '#f08a4b', { rot: [Math.PI / 2, 0, 0], seg: 18 }); k.cyl(-31.5, 0.35, -11, 1.35, 1.7, '#ffe08a', { rot: [Math.PI / 2, 0, 0], seg: 16 }); k.cyl(-31.5, 0.4, -11, 0.75, 1.9, '#3aa6a0', { rot: [Math.PI / 2, 0, 0], seg: 14 }); k.block(-31.5, -11, 3.6, 1.8)
  k.box(-29.4, 0, -11, 3.4, 0.7, 1.4, '#ffd9b5', { solid: true }); k.ball(-27.6, 1.1, -11, 0.75, '#ffd9b5'); for (const s of [-0.3, 0.3]) { k.cyl(-27.5, 1.6, -11 + s, 0.06, 0.6, '#ffd9b5', { seg: 5 }); k.ball(-27.5, 2.25, -11 + s, 0.14, '#2a2440') }
  k.box(-34.6, 0.85, -11, 3.2, 0.12, 1.1, '#3f8efc', { rot: [0, 0, 0.5] }); k.block(-34.6, -11, 2.6, 1.2)
  for (const z of [-7.6, -4.4]) { k.cyl(-33, 0, z, 0.09, 2.6, '#e2574c', { seg: 6 }); k.block(-33, z, 0.3, 0.3) } k.box(-33, 2.6, -6, 0.14, 0.14, 3.6, '#e2574c')
  for (const z of [-6.8, -5.2]) { for (const s of [-0.3, 0.3]) k.box(-33, 0.6, z + s, 0.04, 2, 0.04, '#5a6172'); k.box(-33, 0.55, z, 0.5, 0.08, 0.75, '#ffd23f') }
  k.box(-25.4, 0.5, -5.6, 3.4, 0.12, 0.4, '#8a6df0', { rot: [0, 0.4, 0.18] }); k.cyl(-25.4, 0, -5.6, 0.2, 0.55, '#5a6172')
  // hawker centre
  k.box(4, 0, -15.6, 27, 0.14, 15, '#f3d9c2'); for (const x of [-8.6, -0.2, 8.2, 16.6]) for (const z of [-9, -16.8]) k.box(x, 0, z, 0.4, 4.4, 0.4, '#1f8f86', { solid: true })
  k.box(4, 4.4, -12, 28.6, 0.3, 8.8, '#ee6c5a', { rot: [0.13, 0, 0] }); k.box(4, 4.4, -19.6, 28.6, 0.3, 8.6, '#f08a6d', { rot: [-0.13, 0, 0] }); k.block(4, -15.6, 27, 15, 4.2, 6, true)
  Object.values(STALLS).forEach((s, i) => { const x = -5.6 + i * 4.8; k.box(x, 0, -22, 4.5, 3.4, 2.4, '#fff7ec'); k.box(x, 0, -20.3, 4.3, 1.05, 0.9, s.color); k.box(x, 1.05, -20.3, 4.4, 0.08, 1, '#e8edf2'); k.box(x, 1.4, -20.78, 3.6, 1.2, 0.08, '#ffeec2', { glow: true }); k.box(x - 1.2, 1.13, -20.3, 0.7, 0.45, 0.5, '#b9c3cf'); k.ball(x + 1, 1.3, -20.3, 0.28, s.color); k.sign(s.name, x, 3.05, -20.7, 4.3, 0.7, s.color) })
  k.block(4, -21.4, 24, 3.2, 0, 3.4)
  for (let i = 0; i < 3; i++) for (const z of [-14.2, -11]) { const x = -3 + i * 7; k.cyl(x, 0, z, 0.14, 0.75, '#7a8494', { seg: 6 }); k.cyl(x, 0.75, z, 0.95, 0.09, i % 2 ? '#ffd23f' : '#58b7d8', { seg: 14 }); k.block(x, z, 1.5, 1.5); for (let j = 0; j < 4; j++) k.cyl(x + Math.cos(j * 1.57 + 0.78) * 1.4, 0, z + Math.sin(j * 1.57 + 0.78) * 1.4, 0.26, 0.45, '#ee6c5a', { seg: 8 }) }
  k.sign('Keramat Lane Hawker Centre', 4, 4.4, -7.4, 11, 1.2, '#1f8f86')
  // shop, club and the south-side buildings
  k.at(32, -12, 0, () => { civic(k, 12, 9, 3.4, '#fff3d6', '#2f6fd6', 'Happy Basket Mart', '#2f6fd6'); for (let i = 0; i < 6; i++) k.box(-5 + i * 2, 2.5, 5.1, 1, 0.1, 1.5, i % 2 ? '#ffffff' : '#2f6fd6', { rot: [0.3, 0, 0] }); for (const x of [-4.4, 4.4]) { k.box(x, 0, 5.4, 1.6, 0.6, 0.9, '#c98d5a', { solid: true }); for (let i = 0; i < 5; i++) k.ball(x - 0.6 + i * 0.3, 0.7, 5.4, 0.18, ['#ff7a3d', '#ffd23f', '#6abf4b'][i % 3], [1, 1, 1], 0) } })
  k.at(44, -33, 0, () => civic(k, 18, 11, 6.4, '#ffe3da', '#e2574c', 'Rintis Community Club', '#e2574c'))
  k.at(-34, 46, Math.PI, () => { civic(k, 36, 14, 9.4, '#fff8e6', '#2fa36b', 'Rintis Hill School', '#1d7a4d'); k.cyl(9, 0, 9, 0.08, 7, '#ffffff', { seg: 6 }); k.box(8.2, 5.9, 9, 1.5, 0.9, 0.05, '#ffd23f') })
  k.at(4, 47, Math.PI, () => civic(k, 24, 14, 9.4, '#e9eefc', '#5a57c9', 'Lakeside Campus', '#4340ad')); k.at(28, 46.4, Math.PI, () => { civic(k, 13, 10, 6.4, '#ffffff', '#19a7a0', 'Rintis Polyclinic', '#12857f'); k.box(4.6, 4.2, 5.1, 0.5, 1.6, 0.14, '#e2574c'); k.box(4.6, 4.75, 5.12, 1.6, 0.5, 0.14, '#e2574c') }); k.at(48, 47, Math.PI, () => civic(k, 15, 14, 18.4, '#cfe3f2', '#22406e', 'Harbour Work Hub', '#22406e'))
  // safety post, worksite and taxi stand
  k.at(20, -32, 0, () => { civic(k, 12, 8, 4, '#f4f6fb', '#22406e', 'Rintis Safety Post', '#22406e'); k.box(-3.6, 0, 4.05, 2.6, 2.4, 0.12, '#c9452f'); k.box(3.6, 0, 4.05, 2.6, 2.4, 0.12, '#22406e') })
  for (let y = 0; y < 3; y++) for (const z of [-15, -12]) { k.box(-49.2, y * 1.8, z, 0.12, 1.8, 0.12, '#f2a516'); k.box(-47, y * 1.8, z, 0.12, 1.8, 0.12, '#f2a516'); k.box(-48.1, y * 1.8 + 1.75, -13.5, 2.4, 0.08, 3.2, '#c98d5a') } k.block(-48.1, -13.5, 2.6, 3.6); for (const z of [-10.6, -8.4]) k.cyl(-48.6, 0, z, 0.25, 0.6, '#ff7a3d', { top: 0.05, seg: 8 }); k.sign('Upgrading works', -48.1, 2.6, -11.7, 3, 0.7, '#f2a516', '#14294f')
  k.box(22, 0, 16.9, 0.12, 2.6, 0.12, '#4d5668'); k.sign('Taxi', 22, 2.6, 16.98, 1.5, 0.7, '#ffd23f', '#14294f'); k.sign('Taxi', 22, 2.6, 16.8, 1.5, 0.7, '#ffd23f', '#14294f', Math.PI)
  // condominium and the way to the landed homes
  path(31, -34, 3, 20); path(38, -43.6, 18, 2.8)
  k.at(46, -49.6, 0, () => { const F = 12, fh = 2.7; k.box(0, 0, 0, 15, 3.4, 8, '#dfe7ee', { solid: true }); k.box(0, 0.1, 4.05, 3, 2.6, 0.12, '#7fb6d6'); k.sign('Tembusu Heights', 0, 3, 4.12, 6.4, 0.8, '#2b4c5e'); k.block(0, 0, 15, 8, 3.4, 3.4 + F * fh, true); for (let f = 0; f < F; f++) { const y = 3.4 + f * fh; k.box(0, y, 0, 13.6 - (f % 2) * 0.8, fh, 7, '#f7fafb'); for (const x of [-4.6, 0, 4.6]) { k.box(x, y + 0.5, 3.55, 3.2, 1.7, 0.06, '#cdeaf5', { glow: true }); k.box(x, y, 4, 3.6, 0.85, 0.9, f % 2 ? '#9fd0c8' : '#ffffff'); k.box(x, y + 0.5, -3.55, 2.4, 1.6, 0.06, '#ffe2a0', { glow: true }) } } k.box(0, 3.4 + F * fh, 0, 14.4, 0.5, 8, '#2b4c5e') })
  for (const s of [-1, 1]) k.box(55 + s * 1.9, 0, 14.4, 0.7, 2.6, 0.7, '#d9694a', { solid: true }); k.box(55, 2.6, 14.4, 5, 0.4, 0.9, '#ffffff'); k.sign('Bukit Rintis', 55, 3.6, 14.5, 4.4, 0.9, '#d9694a'); k.sign('Bukit Rintis', 55, 3.6, 14.4, 4.4, 0.9, '#d9694a', '#ffffff', Math.PI)
  // shophouse units for the player's businesses, and the MRT station
  station(k, -24, 13.2, 'Rintis', Math.PI); path(20, 10.2, 20, 2.6); path(29.6, 3, 2.4, 16)
  for (let i = 0; i < 4; i++) { const x = 13.2 + i * 4.5, s = shops[i], wall = ['#ffd9cc', '#fff0b8', '#cfeeea', '#e3dbf7'][i]; k.box(x, 0, 4.6, 4.4, 5.6, 6, wall, { solid: true }); k.box(x, 0.1, 7.62, 3.6, 2.5, 0.08, s ? '#ffeec2' : '#96a2b1', { glow: !!s }); if (!s) for (let y = 0; y < 5; y++) k.box(x, 0.3 + y * 0.46, 7.68, 3.6, 0.06, 0.04, '#7a8494'); else { k.box(x - 1.2, 0, 8.2, 0.7, 0.8, 0.5, s.color); k.ball(x - 1.2, 1, 8.2, 0.32, '#5bb45c') } k.box(x, 2.75, 8.2, 4.3, 0.1, 1.3, s?.color ?? '#b9c3cf', { rot: [0.22, 0, 0] }); k.sign(s?.name ?? 'Shop to let', x, 3.35, 7.66, 4, 0.75, s?.color ?? '#7a8494'); for (const q of [-1.1, 1.1]) { k.box(x + q, 4, 7.62, 1, 1.1, 0.06, '#ffe2a0', { glow: true }); for (const e of [-0.62, 0.62]) k.box(x + q + e, 3.95, 7.66, 0.24, 1.2, 0.06, ['#1f8f86', '#d9694a', '#3f6fb0', '#8a6df0'][i]) } k.box(x, 5.6, 4.6, 4.5, 0.3, 6.3, '#d9694a') }
  // bus stop
  k.box(12, 0, 16.6, 6, 0.1, 2, '#c9ced8'); for (const x of [9.4, 14.6]) k.box(x, 0, 17.4, 0.16, 2.7, 0.16, '#4d5668', { solid: true }); k.box(12, 2.7, 16.8, 6.4, 0.18, 2.4, '#ffd23f'); k.box(12, 0.5, 17.3, 3.4, 0.1, 0.5, '#e2574c'); k.box(12, 0.5, 17.6, 5.2, 1.8, 0.06, '#bfe0ee'); k.block(12, 17.5, 5.4, 0.5); k.block(12, 16.8, 6.4, 2.4, 2.6, 2.95, true); k.cyl(16, 0, 16.2, 0.07, 3, '#4d5668', { seg: 6 }); k.sign('Bus 214', 16, 2.7, 16.3, 1.6, 0.8, '#1d3f94'); k.sign('Bus 214', 16, 2.7, 16.1, 1.6, 0.8, '#1d3f94', '#ffffff', Math.PI)
  // park, pond, fitness corner, garden
  k.cyl(51, -0.02, 1, 8, 0.1, '#e8d6b4', { seg: 26 }); k.cyl(51, 0.02, 1, 7, 0.1, '#4fb8dc', { seg: 26 }); k.block(51, 1, 12, 9.4); k.block(51, 1, 8, 13); for (let i = 0; i < 6; i++) { const a = i * 1.1; k.cyl(51 + Math.cos(a) * 4.6, 0.12, 1 + Math.sin(a) * 4.6, 0.6, 0.04, '#63bb62', { seg: 9 }); if (i % 2) k.ball(51 + Math.cos(a) * 4.6, 0.28, 1 + Math.sin(a) * 4.6, 0.2, '#ff9ec4', [1, 0.8, 1], 0) }
  k.box(43.6, 0.05, 2, 3.4, 0.14, 1.8, '#c98d5a'); k.box(36, 0, 12, 8, 0.08, 4.6, '#7ea6e0'); for (const x of [33.4, 35.2]) k.cyl(x, 0, 13, 0.08, 2.4, '#e2574c', { seg: 6 }); k.box(34.3, 2.35, 13, 1.9, 0.09, 0.09, '#e2574c'); k.cyl(38.4, 0.5, 12.6, 0.12, 1, '#5a6172'); k.box(38.4, 0.5, 12.6, 1.8, 0.12, 0.5, '#ffd23f', { solid: true })
  for (let i = 0; i < 6; i++) { const x = -43 + (i % 3) * 3.6, z = 10.4 + Math.floor(i / 3) * 3.4 + 1.6; k.box(x, 0, z, 2.8, 0.35, 1.5, '#9b6b47', { solid: true }); for (let j = 0; j < 6; j++) k.ball(x - 1 + j * 0.4, 0.5, z + (j % 2 ? 0.3 : -0.3), 0.2, ['#63bb62', '#ee6c5a', '#8acb5a', '#ffd23f'][(i + j) % 4], [1, 1.2, 1], 0) } k.sign('Rintis community garden', -39.4, 1.2, 9.4, 5, 0.8, '#7b5236'); k.box(-39.4, 0, 9.3, 0.12, 1, 0.1, '#7b5236')
  bench(k, 50, 12.4); bench(k, -20, -3); bench(k, -1, 9.6); bench(k, -15, 9.6); 
  for (const [x, z] of [[-18, 14], [2, 14], [26, 14], [44, 14], [-42, 17], [-18, -21], [22, -21], [38, -4], [-24, 33], [16, 33], [38, 33], [-46, 33]]) lamp(k, x, z)
  const spots: [number, number, number, number][] = [[59, 9, 1.2, 1], [57, -9, 1.3, 1], [42, -9, 1.1, 0], [-18, -14, 1.3, 1], [-40, -16, 1.1, 0], [-42, -4, 1.1, 0], [-21, 2, 1, 0], [-10, -36, 1.4, 1], [-9, -50, 1.5, 1], [32, -44, 1.4, 1], [57, -24, 1.3, 1], [-50, 24, 0, 0], [-56, 34, 1.4, 1], [-13, 34, 1.3, 1], [-11, 46, 1.4, 1], [18, 44, 1.2, 1], [38, 45, 1.2, 0], [58, 34, 1.2, 1], [6, 6, 1.2, 2], [2, 0, 1.1, 2], [43.6, -6.4, 1.1, 2], [58, 4, 1.2, 2], [-57, -28, 1.3, 1], [-48, 15, 1.1, 2]]
  for (const [x, z, s, t] of spots) if (s) tree(k, x, z, s, t)
  for (let i = 0; i < 46; i++) { const x = r() * 114 - 57, z = r() * 72 - 52; if (Math.abs(z - 24) < 9 || k.colliders.some(c => Math.abs(x - c.x) < c.w / 2 + 1.4 && Math.abs(z - c.z) < c.d / 2 + 1.4) || Math.hypot(x + 30, z + 9) < 10 || (x > -11 && x < 19 && z > -25 && z < 13)) continue; k.ball(x, 0.2, z, 0.34, ['#4aa657', '#ff9ec4', '#ffd23f', '#5bb45c', '#ff8f7a'][i % 5], [1.2, 0.9, 1.2], 0) }
  decorate(k, r, family)
  // seasonal decorations on the plaza
  const ev = EVENTS[eventIndex]; if (ev) { for (const x of [-15, -1]) { k.cyl(x, 0, 1, 0.09, 4.2, '#ffffff', { seg: 6 }); k.cyl(x, 0, 9.4, 0.09, 4.2, '#ffffff', { seg: 6 }) } for (let i = 0; i < 9; i++) for (const z of [1, 9.4]) { const x = -15 + i * 1.75; k.cyl(x, 3.5 - Math.sin(i / 8 * Math.PI) * 0.7, z, 0.26, 0.45, i % 2 ? ev.color : '#ffd23f', { glow: true, seg: 8 }) } k.sign(ev.name, -8, 4, 1, 8, 1.1, ev.color); k.sign(ev.name, -8, 4, 0.95, 8, 1.1, ev.color, '#ffffff', Math.PI); k.box(-8, 0, 0.2, 7, 0.9, 1.1, ev.color, { solid: true }); k.box(-8, 0.9, 0.2, 7.3, 0.1, 1.3, '#ffffff'); for (let i = 0; i < 7; i++) k.ball(-11 + i, 1.15, 0.2, 0.2, ['#ffd23f', '#ff8f7a', '#7ccf8a'][i % 3], [1, 0.8, 1], 0) }
  return k.build()
}
