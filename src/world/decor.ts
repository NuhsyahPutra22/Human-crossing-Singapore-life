/** The playful layer of the estate: things to climb, bounce on and look at. */
import type { Kit } from './kit'
import { bench, tree } from './town'
export const CUP: [number, number, number] = [-14.6, -9, 3.2]
export const STEPS: [number, number, number][] = [[-18.4, -5.4, 0.8], [-19, -8.4, 1.6], [-18.4, -11.4, 2.4]]
export const PADS: [number, number][] = [[-12.4, -15], [-24.4, -14.6], [46, 9], [-13.5, 36.5], [55, -17]]
export const CANDY = ['#ff6b57', '#ffd23f', '#4cc38a', '#58b7d8', '#ff9ec4', '#8a6df0']
function lapis(k: Kit, x: number, z: number, h: number, s: number, c: string) { const n = Math.round(h / 0.2); for (let i = 0; i < n; i++) k.box(x, i * (h / n), z, s, h / n, s, i === n - 1 ? '#ffffff' : i % 2 ? c : '#fff0cf'); k.block(x, z, s, s, 0, h) }
export function bunting(k: Kit, x1: number, z1: number, x2: number, z2: number, y: number, drop = 0.9) { const L = Math.hypot(x2 - x1, z2 - z1), n = Math.round(L / 0.8), a = -Math.atan2(z2 - z1, x2 - x1); for (let i = 0; i <= n; i++) { const t = i / n, yy = y - Math.sin(t * Math.PI) * drop, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t; k.box(x, yy, z, L / n + 0.05, 0.03, 0.03, '#ffffff', { rot: [0, a, 0] }); if (i % 1 === 0 && i < n) k.box(x + (x2 - x1) / n / 2, yy - 0.27, z + (z2 - z1) / n / 2, 0.25, 0.25, 0.03, CANDY[i % 6], { rot: [0, a, Math.PI / 4] }) } }
const pole = (k: Kit, x: number, z: number, h: number, c: string) => { k.cyl(x, 0, z, 0.09, h, '#ffffff', { seg: 6 }); k.ball(x, h + 0.12, z, 0.2, c) }
function flowers(k: Kit, x: number, z: number, w: number, d: number, c: string[]) { k.box(x, 0, z, w, 0.16, d, '#8a5f43'); const nx = Math.round(w / 0.55), nz = Math.max(1, Math.round(d / 0.55)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x - w / 2 + (i + 0.5) * w / nx, b = z - d / 2 + (j + 0.5) * d / nz; k.ball(a, 0.22, b, 0.2, '#4aa657', [1, 0.8, 1], 0); k.ball(a, 0.46, b, 0.17, c[(i + j) % c.length], [1, 0.8, 1], 0) } }
export function pinkTree(k: Kit, x: number, z: number, s: number) { k.cyl(x, 0, z, 0.26 * s, 2.5 * s, '#8a6248', { top: 0.15 * s, seg: 6 }); k.block(x, z, 0.6, 0.6); k.block(x, z, 3.2 * s, 3.2 * s, 1.9 * s, 4 * s, true); for (const [a, b, c, r, q] of [[0, 3, 0, 1.6, '#ff9ec4'], [1.1, 3.4, 0.4, 1.1, '#ffb9d6'], [-1, 3.4, -0.4, 1.1, '#f783b1'], [0.1, 4, -0.3, 0.9, '#ffc9df']] as [number, number, number, number, string][]) k.ball(x + a * s, b * s, z + c * s, r * s, q, [1.15, 0.7, 1.15]); for (let i = 0; i < 9; i++) k.cyl(x + Math.cos(i * 2.4) * (0.8 + i * 0.22), 0.01, z + Math.sin(i * 2.4) * (0.8 + i * 0.22), 0.16, 0.02, '#ffb9d6', { seg: 6 }) }
export function decorate(k: Kit, r: () => number, family: string[]) {
  // lawn with mown stripes and clover, so the grass is never one flat green
  for (let i = 0; i < 28; i++) k.box(-108 + i * 8, -0.006, -19, 4, 0.01, 76, '#9dd878'); for (let i = 0; i < 70; i++) k.cyl(r() * 112 - 56, 0, r() * 70 - 53, 0.5 + r() * 1.5, 0.014, r() < 0.5 ? '#84c55f' : '#aee287', { seg: 9 })
  for (let i = 0; i < 130; i++) { const x = r() * 112 - 56, z = r() * 68 - 52; if (Math.abs(x + 8) < 11 && Math.abs(z + 2) < 20) continue; k.ball(x, 0.06, z, 0.09, ['#ffffff', '#ffd23f', '#ff9ec4'][i % 3], [1, 0.7, 1], 0) }
  // rainbow crossing and hopscotch
  for (let i = 0; i < 9; i++) k.box(-12 + i * 1.1, 0.07, 24, 0.62, 0.02, 9.4, ['#ff6b57', '#ffffff', '#ffd23f', '#ffffff', '#4cc38a', '#ffffff', '#58b7d8', '#ffffff', '#8a6df0'][i])
  for (let i = 0; i < 9; i++) for (const s of i % 3 === 1 ? [-0.42, 0.42] : [0]) k.box(-8 + s, 0.065, -14 + i * 0.86, 0.76, 0.02, 0.76, CANDY[i % 6])
  // the giant kopi cup, with steps of kueh lapis up to the rim
  const [cx, cz, ch] = CUP; k.cyl(cx, 0, cz, 2.7, 0.16, '#ffffff', { seg: 26 }); k.cyl(cx, 0.1, cz, 1.5, ch - 0.1, '#fffaf0', { top: 2.05, seg: 24 }); k.cyl(cx, ch - 0.03, cz, 1.85, 0.06, '#8a5a3a', { seg: 24 }); k.ring(cx, ch, cz, 2, 0.13, '#ffffff', [Math.PI / 2, 0, 0]); k.ring(cx + 2.4, 1.8, cz, 0.72, 0.2, '#fffaf0', [0, 0, 0]); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; k.ball(cx + Math.sin(a) * 1.72, 1.35, cz + Math.cos(a) * 1.72, 0.27, i % 2 ? '#1f8f86' : '#ff6b57', [1, 1, 1], 0) } k.block(cx, cz, 3.3, 3.3, 0, ch)
  STEPS.forEach(([x, z, h], i) => lapis(k, x, z, h, 1.7, ['#e0558f', '#4cc38a', '#8a6df0'][i]))
  for (const [x, z] of PADS) { k.cyl(x, 0, z, 1.25, 0.14, '#1d3f94', { seg: 20 }); k.ring(x, 0.17, z, 1.12, 0.11, '#ffd23f', [Math.PI / 2, 0, 0]); for (let i = 0; i < 6; i++) k.ball(x + Math.cos(i * 1.047) * 1.2, 0.2, z + Math.sin(i * 1.047) * 1.2, 0.13, CANDY[i], [1, 1, 1], 0) }
  // flags, flower beds and blossom trees
  for (const [x, z, c] of [[-10.6, 12.4, '#ff6b57'], [-5.4, 12.4, '#ffd23f'], [-10.6, -6.6, '#4cc38a'], [-5.4, -6.6, '#58b7d8']] as [number, number, string][]) pole(k, x, z, 4.4, c); bunting(k, -10.6, 12.4, -5.4, 12.4, 4.3, 0.5); bunting(k, -10.6, -6.6, -5.4, -6.6, 4.3, 0.5); bunting(k, -10.6, 12.4, -10.6, -6.6, 4.3, 1.1); bunting(k, -5.4, 12.4, -5.4, -6.6, 4.3, 1.1)
  bunting(k, 11.2, 7.9, 29, 7.9, 6.2, 0.7); bunting(k, -8.6, -8.8, 16.6, -8.8, 4.2, 0.5)
  for (const [x, z, w, d] of [[-13.5, -26.6, 9, 1], [-3.5, 15.4, 7, 0.9], [6.5, 14.9, 3, 0.9], [-37.5, -23.4, 5, 0.9], [36.5, -4.7, 4, 0.8], [40.5, -18.6, 1, 6], [-20.4, 15.3, 0.9, 1.2]]) flowers(k, x, z, w, d, ['#ff6b57', '#ffd23f', '#ff9ec4', '#ffffff'])
  for (const [x, z, s] of [[-38, -13.6, 1.1], [-21, -8, 1], [6.5, 10.4, 0.9], [39, -9, 1.1], [31, 1.4, 0.9], [-44, 21, 1], [-4, 34.4, 1.1], [57, 14.5, 1]]) pinkTree(k, x, z, s)
  // topiary otter by the pond
  k.ball(44.6, 0.8, 7.2, 0.8, '#4aa657', [1, 1.1, 1]); k.ball(44.6, 2, 7.2, 0.55, '#5bb45c'); for (const s of [-0.38, 0.38]) k.ball(44.6 + s, 2.45, 7.2, 0.17, '#4aa657'); k.ball(44.4, 2.05, 7.72, 0.12, '#241c33', [1, 1, 1], 0); k.ball(44.8, 2.05, 7.72, 0.12, '#241c33', [1, 1, 1], 0); k.block(44.6, 7.2, 1.3, 1.3, 0, 2.6)
  // family grove: one tree for each person who came before
  k.cyl(49, 0, -18.4, 6.2, 0.07, '#ead8bb', { seg: 26 }); k.cyl(49, 0.02, -18.4, 5.2, 0.08, '#a6dd84', { seg: 26 }); k.box(49, 0, -12.6, 2.4, 0.08, 3, '#ead8bb'); for (const s of [-1.5, 1.5]) k.box(49 + s, 0, -12.9, 0.24, 3, 0.24, '#c98d5a', { solid: true }); k.box(49, 3, -12.9, 4, 0.24, 0.5, '#d9694a'); k.box(49, 3.3, -12.9, 3.2, 0.18, 0.4, '#d9694a'); k.sign('Family grove', 49, 2.6, -12.7, 2.7, 0.55, '#1d8a5a'); bench(k, 49, -18.4)
  if (!family.length) for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; k.ball(49 + Math.cos(a) * 3.8, 0.3, -18.4 + Math.sin(a) * 3.8, 0.3, CANDY[i], [1, 0.8, 1], 0) }
  family.slice(-8).forEach((name, i, A) => { const a = i / A.length * Math.PI * 2 + 0.5, x = 49 + Math.cos(a) * 4, z = -18.4 + Math.sin(a) * 4, grown = 0.62 + Math.min(0.45, (A.length - 1 - i) * 0.12); i % 2 ? tree(k, x, z, grown, 1) : pinkTree(k, x, z, grown); k.sign(name, x, 0.55, z + 0.75, 1.5, 0.42, '#7b5236') })
  // elevated MRT line behind the blocks
  k.box(0, 6.2, -58, 220, 0.6, 3.2, '#d6dde6'); k.box(0, 6.8, -56.5, 220, 0.5, 0.2, '#ffffff'); for (let x = -102; x < 110; x += 14) { k.box(x, 0, -58, 1.2, 6.2, 1.2, '#c3ccd7'); k.box(x, 5.6, -58, 2, 0.6, 3, '#c3ccd7') }
}
