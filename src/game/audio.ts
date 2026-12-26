let ctx: AudioContext | null = null
export const audio = { on: true }
type S = 'tap' | 'good' | 'bad' | 'coin' | 'party' | 'door'
const SEQ: Record<S, [number, number][]> = { tap: [[520, 0.05]], good: [[523, 0.08], [659, 0.08], [784, 0.14]], bad: [[260, 0.12], [196, 0.18]], coin: [[988, 0.06], [1319, 0.16]], party: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.3]], door: [[330, 0.07], [440, 0.1]] }
export function sfx(s: S) {
  if (!audio.on) return
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); let t = ctx.currentTime; for (const [f, d] of SEQ[s]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.08); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + 0.1); t += d } } catch { /* sound is optional */ }
}
