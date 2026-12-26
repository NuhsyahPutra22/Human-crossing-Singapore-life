/** Pulau Rintis: an invented training island. Obstacle course, navigation field, cookhouse and bunks only. */
import { Kit, type Built } from './kit'
import { bench, civic, lamp, tree } from './town'
import { seeded } from '../game/rng'
export const CAMP_HALF: [number, number] = [36, 25]
export const CAMP: Record<string, [number, number]> = {
  gate: [-31, 11.5], board: [-13.4, -4.2], bunk: [-18, -9.4], cook: [6, -9.4], medical: [24, -9.4], start: [-21, 19],
  c0: [-14, 20.6], c1: [-6.5, 17.2], c2: [1.5, 20.6], c3: [9.5, 17.2], c4: [17.5, 20.6], c5: [27, 19], n0: [31, -3], n1: [16.5, 9], n2: [31, 11], n3: [-29, -3], n4: [-16.5, 9.5], n5: [21, 1.5],
}
export function buildCamp(): Built {
  const k = new Kit(), r = seeded(77)
  k.box(0, -0.9, 0, 300, 0.4, 300, '#4fb8dc'); k.box(0, -0.6, 0, 84, 0.5, 62, '#f0dcae'); k.box(0, -0.5, 0, 76, 0.5, 54, '#8fcb68')
  k.box(0, 0, 3, 24, 0.06, 13, '#b9bfc9'); for (let i = 0; i < 5; i++) k.box(0, 0.05, -2 + i * 2.5, 21, 0.03, 0.12, '#ffffff')
  const path = (x: number, z: number, w: number, d: number) => k.box(x, 0, z, w, 0.05, d, '#ecdcc0'); path(0, -7.2, 62, 2.6); path(-22, 4, 3, 22); path(-26, 12, 12, 3)
  k.at(-18, -15, 0, () => civic(k, 20, 9, 6.4, '#eaf0dc', '#5d7a43', 'Bunks', '#4b6336')); k.at(6, -15, 0, () => civic(k, 15, 9, 3.6, '#fff1d8', '#e07a3f', 'Cookhouse', '#b9552a')); k.at(24, -15, 0, () => civic(k, 12, 9, 3.6, '#ffffff', '#19a7a0', 'Medical centre', '#12857f'))
  k.cyl(0, 0, -4.6, 0.1, 8, '#ffffff', { seg: 6, solid: true }); k.box(0.95, 6.8, -4.6, 1.8, 1.1, 0.05, '#ffd23f')
  k.box(-15, 0, -4.6, 0.14, 2, 0.14, '#7b5236'); k.box(-12, 0, -4.6, 0.14, 2, 0.14, '#7b5236'); k.box(-13.5, 0.9, -4.75, 3.3, 1.5, 0.12, '#c98d5a', { solid: true }); k.sign('Today’s training', -13.5, 1.95, -4.66, 3, 0.7, '#4b6336')
  // jetty and gate
  k.box(-40, -0.2, 11.5, 14, 0.24, 3, '#c98d5a'); for (const z of [9.4, 13.6]) k.box(-33, 0, z, 0.5, 3.2, 0.5, '#5d7a43', { solid: true }); k.box(-33, 3.2, 11.5, 0.6, 0.5, 5, '#5d7a43'); k.sign('Pulau Rintis', -32.6, 3.9, 11.5, 5, 0.95, '#4b6336', '#ffffff', Math.PI / 2); k.box(-31.4, 0, 15.4, 2.2, 2.5, 2.2, '#eaf0dc', { solid: true }); k.box(-31.4, 2.5, 15.4, 2.8, 0.2, 2.8, '#5d7a43')
  // obstacle course: weave between the obstacles through each ring
  k.box(3, 0, 19, 54, 0.05, 7.6, '#e6c892'); k.sign('Obstacle course', -23, 1.7, 22.4, 4.4, 0.8, '#b9552a', '#ffffff', Math.PI); k.sign('Obstacle course', -23, 1.7, 22.3, 4.4, 0.8, '#b9552a')
  for (const [i, x] of [-10.3, -2.5, 5.5, 13.5, 22].entries()) { const z = i % 2 ? 20.5 : 17.4
    if (i === 0) for (let j = 0; j < 3; j++) k.cyl(x, 0.3 + j * 0.55 - 1.9, z, 0.3, 3.8, '#8a6248', { rot: [Math.PI / 2, 0, 0], seg: 8 })
    if (i === 1) for (let j = 0; j < 4; j++) k.ring(x - 0.6 + (j % 2) * 1.2, 0.25, z - 1.2 + (j >> 1) * 2, 0.6, 0.22, '#3a3f52', [Math.PI / 2, 0, 0])
    if (i === 2) { for (const s of [-1.8, 1.8]) k.cyl(x, 0, z + s, 0.12, 2.6, '#e2574c', { seg: 6 }); for (let j = 0; j < 8; j++) k.box(x, 2.5, z - 1.7 + j * 0.48, 1, 0.08, 0.08, '#e2574c') }
    if (i === 3) { k.box(x, 0, z, 0.5, 2, 3.8, '#c98d5a'); k.box(x, 0.8, z, 0.56, 0.14, 3.8, '#ffd23f') }
    if (i === 4) { k.box(x, 0.7, z, 3.2, 0.18, 0.5, '#c98d5a'); for (const s of [-1.4, 1.4]) k.box(x + s, 0, z, 0.3, 0.7, 0.6, '#8a6248') }
    k.block(x, z, i === 1 ? 2.4 : 1.3, i === 4 ? 1.2 : 3.8, 0, 2) }
  for (let i = 0; i < 6; i++) { const [x, z] = CAMP['n' + i]; k.cyl(x + 0.7, 0, z, 0.07, 1.6, '#ffffff', { seg: 6 }); k.sign(String(i + 1), x + 0.7, 1.6, z + 0.08, 0.8, 0.8, '#e2574c'); k.sign(String(i + 1), x + 0.7, 1.6, z - 0.02, 0.8, 0.8, '#e2574c', '#ffffff', Math.PI) }
  bench(k, -8, -5.4); bench(k, 12, -5.4); for (const [x, z] of [[-24, -7], [-5, -7.4], [15, -7.4], [33, -7], [-14, 12], [14, 12]]) lamp(k, x, z)
  for (const [x, z, s, t] of [[-33, -20, 1.4, 1], [-4, -21, 1.3, 1], [15, -21, 1.3, 1], [34, -20, 1.4, 1], [26, 5, 1.2, 0], [20, 5.4, 1.1, 2], [34, 5, 1.2, 2], [25.5, -1.5, 1, 0], [15.6, 4, 1, 0], [-33, 3, 1.3, 2], [-27, 5.5, 1.1, 0], [-27, -4.6, 1, 2], [34, 22, 1.2, 2], [-34, 22, 1.3, 2], [27, 13.4, 1, 0]]) tree(k, x, z, s, t)
  for (let i = 0; i < 22; i++) { const x = 14 + r() * 20, z = -4 + r() * 17; if (Object.values(CAMP).some(p => Math.hypot(p[0] - x, p[1] - z) < 2)) continue; k.ball(x, 0.2, z, 0.35, ['#4aa657', '#5bb45c', '#79c967'][i % 3], [1.2, 0.9, 1.2], 0) }
  for (let i = 0; i < 9; i++) k.ball(-90 + i * 24, -1, i % 2 ? -110 : 105, 14 + (i % 3) * 5, ['#6fb27a', '#82c086', '#5fa36e'][i % 3], [1.6, 0.6, 1])
  return k.build()
}
