/** Grid A* for neighbours walking around the estate. */
import type { Box2 } from './kit'
const N = 80, S = 1.5, O = -60
const cell = (v: number) => Math.max(0, Math.min(N - 1, Math.floor((v - O) / S))), mid = (c: number) => O + (c + 0.5) * S
export function makeGrid(cs: Box2[]) { const g = new Uint8Array(N * N); for (const c of cs) { if (c.ghost || (c.y0 ?? 0) > 1.5) continue; const p = 0.35; for (let i = cell(c.x - c.w / 2 - p); i <= cell(c.x + c.w / 2 + p); i++) for (let j = cell(c.z - c.d / 2 - p); j <= cell(c.z + c.d / 2 + p); j++) if (Math.abs(mid(i) - c.x) < c.w / 2 + p + 0.2 && Math.abs(mid(j) - c.z) < c.d / 2 + p + 0.2) g[j * N + i] = 1 } return g }
function open(g: Uint8Array, x: number, z: number) { let i = cell(x), j = cell(z); if (!g[j * N + i]) return j * N + i; for (let r = 1; r < 6; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < N && v < N && !g[v * N + u]) return v * N + u } return -1 }
export function findPath(g: Uint8Array, a: [number, number], b: [number, number]): [number, number][] {
  const s = open(g, a[0], a[1]), t = open(g, b[0], b[1]); if (s < 0 || t < 0) return []
  const cost = new Float32Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N), tx = t % N, tz = (t / N) | 0
  const heap: [number, number][] = [[0, s]]; cost[s] = 0
  const push = (e: [number, number]) => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p } }
  const pop = () => { const h = heap[0], l = heap.pop()!; if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; const c = i * 2 + 1; if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (c + 1 < heap.length && heap[c + 1][0] < heap[m][0]) m = c + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m } } return h }
  while (heap.length) {
    const n = pop()[1]; if (n === t) break; if (done[n]) continue; done[n] = 1
    const x = n % N, z = (n / N) | 0
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { if (!dx && !dz) continue; const u = x + dx, v = z + dz; if (u < 0 || v < 0 || u >= N || v >= N) continue; const m = v * N + u; if (g[m] || (dx && dz && (g[z * N + u] || g[v * N + x]))) continue; const c = cost[n] + (dx && dz ? 1.414 : 1); if (c < cost[m]) { cost[m] = c; from[m] = n; push([c + Math.hypot(u - tx, v - tz), m]) } }
  }
  if (from[t] < 0 && s !== t) return []
  const out: [number, number][] = [b]; for (let n = from[t]; n >= 0 && n !== s; n = from[n]) out.unshift([mid(n % N), mid((n / N) | 0)]); return out
}
