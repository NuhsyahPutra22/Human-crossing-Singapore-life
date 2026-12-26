let ctx: AudioContext | null = null
export const audio = { on: true }
type S = 'boing' | 'star' | 'gold' | 'jump' | 'snap' | 'tap' | 'good' | 'bad' | 'coin' | 'party' | 'door'
const SEQ: Record<S, [number, number][]> = { boing: [[180, 0.05], [320, 0.06], [560, 0.12]], star: [[1175, 0.05], [1568, 0.12]], gold: [[784, 0.07], [988, 0.07], [1175, 0.07], [1568, 0.2]], jump: [[360, 0.04], [500, 0.06]], snap: [[1900, 0.02], [900, 0.03]], tap: [[520, 0.05]], good: [[523, 0.08], [659, 0.08], [784, 0.14]], bad: [[260, 0.12], [196, 0.18]], coin: [[988, 0.06], [1319, 0.16]], party: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.3]], door: [[330, 0.07], [440, 0.1]] }
export function sfx(s: S) {
  if (!audio.on) return
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); let t = ctx.currentTime; for (const [f, d] of SEQ[s]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.08); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + 0.1); t += d } } catch { /* sound is optional */ }
}

/** A soft marimba loop, composed on the fly so there is no music file to download. */
const SCALE = [0, 2, 4, 7, 9], CHORDS = [[0, 4, 7], [9, 0, 4], [5, 9, 0], [7, 11, 2]]
let timer: ReturnType<typeof setInterval> | null = null, step = 0, due = 0, line = 2
export const music = { on: true }
function note(f: number, t: number, len: number, vol: number, type: OscillatorType) { const o = ctx!.createOscillator(), g = ctx!.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + len + 0.03) }
const hz = (n: number) => 261.63 * 2 ** (n / 12)
export function startMusic(night: () => boolean) {
  if (timer) return
  timer = setInterval(() => {
    if (!audio.on || !music.on || document.hidden || !ctx || ctx.state !== 'running') return
    if (due < ctx.currentTime) due = ctx.currentTime + 0.06
    while (due < ctx.currentTime + 0.35) {
      const slow = night(), bar = Math.floor(step / 8) % 4, beat = step % 8, C = CHORDS[bar]
      if (beat === 0) note(hz(C[0] - 24), due, 1.1, 0.05, 'sine'); if (beat === 3 || beat === 6) note(hz(C[1 + (beat === 6 ? 1 : 0)] - 12), due, 0.35, 0.02, 'triangle')
      if (Math.random() < (slow ? 0.32 : 0.56)) { line = Math.max(0, Math.min(9, line + Math.round(Math.random() * 4 - 2))); note(hz(SCALE[line % 5] + 12 * Math.floor(line / 5)), due, slow ? 0.7 : 0.4, 0.028, 'sine') }
      due += slow ? 0.3 : 0.21; step++
    }
  }, 120)
}
