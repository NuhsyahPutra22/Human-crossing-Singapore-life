/** Small helpers for randomness. Pass a seeded generator in tests for repeatable lives. */
export type Rand = () => number
export function seeded(seed: number): Rand {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export const pick = <T,>(r: Rand, a: readonly T[]): T => a[Math.floor(r() * a.length)]
export const range = (r: Rand, lo: number, hi: number) => lo + r() * (hi - lo)
export const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v))
export const uid = (r: Rand) => Math.floor(r() * 1e9).toString(36)
export function shuffle<T>(r: Rand, a: readonly T[]): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
