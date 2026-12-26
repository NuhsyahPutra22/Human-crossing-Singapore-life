/**
 * Character voices. Uses the device's own speech engine when it has one; otherwise a built-in
 * murmur, synthesised here, so every character still has a voice on phones without speech.
 */
export type VoiceMode = 'words' | 'murmur' | 'off'
export interface Speaker { id: string; age: number; sex: 'female' | 'male'; malay?: boolean; firm?: boolean }
const KEY = 'hc-voice'
export const voice: { mode: VoiceMode; cards: boolean } = { mode: 'words', cards: true }
try { Object.assign(voice, JSON.parse(localStorage.getItem(KEY) ?? '{}')) } catch { /* settings are optional */ }
export function setVoice(p: Partial<typeof voice>) { Object.assign(voice, p); if (voice.mode === 'off') hush(); try { localStorage.setItem(KEY, JSON.stringify(voice)) } catch { /* fine */ } }
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
let broken = !synth, ctx: AudioContext | null = null, live: OscillatorNode[] = [], turn = 0
export const canSpeakWords = () => !broken && !!synth && synth.getVoices().length > 0
synth?.getVoices()
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }
export const NARRATOR: Speaker = { id: 'narrator', age: 45, sex: 'female' }
export function hush() { turn++; try { synth?.cancel() } catch { /* fine */ } live.forEach(o => { try { o.stop() } catch { /* ended */ } }); live = [] }
function choose(who: Speaker): SpeechSynthesisVoice | undefined {
  const all = synth!.getVoices(), by = (p: string) => all.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(p))
  const pool = who.malay ? [...by('ms'), ...by('id')] : [by('en-sg'), [...by('en-gb'), ...by('en-au'), ...by('en-in')], by('en')].flat()
  if (!pool.length) return undefined
  const f = /female|woman|samantha|karen|moira|tessa|serena|libby|sonia|natasha|luna|veena|zira|hazel|susan|google uk english female/i, m = /\bmale|\bman\b|daniel|rishi|wayne|ryan|william|oliver|george|david|fred/i
  const fit = pool.filter(v => who.sex === 'female' ? f.test(v.name) : m.test(v.name) && !/female/i.test(v.name)), list = fit.length ? fit : pool
  return list[hash(who.id) % Math.min(3, list.length)]
}
const pitchOf = (w: Speaker) => { const j = (hash(w.id) % 21 - 10) / 100, base = w.age < 4 ? 1.9 : w.age < 13 ? 1.6 : w.age < 18 ? 1.2 : w.age > 68 ? 0.88 : 1; return Math.max(0.3, Math.min(2, (w.sex === 'male' && w.age >= 14 ? base * 0.8 : base * 1.08) + j)) }
export function speak(text: string, who: Speaker) {
  if (voice.mode === 'off' || !text) return; hush(); const mine = turn
  const clean = text.replace(/\$([\d,]+(\.\d+)?)/g, '$1 dollars').replace(/[“”]/g, '')
  if (voice.mode === 'words' && canSpeakWords() && who.age >= 2) {
    try {
      const u = new SpeechSynthesisUtterance(clean), v = choose(who); if (v) { u.voice = v; u.lang = v.lang } else u.lang = 'en-GB'
      u.pitch = pitchOf(who); u.rate = who.firm ? 1.08 : who.age > 68 ? 0.86 : who.age < 13 ? 1.04 : 0.97; let began = false
      u.onstart = () => { began = true }; u.onerror = e => { if (e.error !== 'interrupted' && e.error !== 'canceled' && !began && mine === turn) murmur(clean, who) }
      synth!.speak(u); setTimeout(() => { if (!began && mine === turn) { broken = true; try { synth!.cancel() } catch { /* fine */ } murmur(clean, who) } }, 1800); return
    } catch { broken = true }
  }
  murmur(clean, who)
}
const VOWEL: Record<string, [number, number]> = { a: [800, 1250], e: [500, 1850], i: [320, 2300], o: [480, 920], u: [350, 800] }
function audio() { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); return ctx }
function murmur(text: string, who: Speaker) {
  try {
    const c = audio(), parts = (text.toLowerCase().match(/[^aeiou\s]*[aeiou]+|[.,!?]/g) ?? ['a']).slice(0, 34), f0 = (who.sex === 'male' && who.age >= 14 ? 118 : 205) * (who.age < 13 ? 1.55 : 1) * (0.92 + (hash(who.id) % 17) / 100), q = text.trim().endsWith('?')
    let t = c.currentTime + 0.03; const step = who.firm ? 0.085 : who.age > 68 ? 0.125 : 0.1
    parts.forEach((p, i) => {
      if (/[.,!?]/.test(p)) { t += 0.13; return }
      const [a, b] = VOWEL[p[p.length - 1]] ?? VOWEL.a, o = c.createOscillator(), out = c.createGain(), k = who.age < 13 ? 1.2 : 1
      o.type = 'sawtooth'; const lift = 1 + Math.sin(i * 1.7) * 0.09 + (q && i > parts.length - 4 ? 0.22 : 0); o.frequency.setValueAtTime(f0 * lift * 1.05, t); o.frequency.linearRampToValueAtTime(f0 * lift * 0.96, t + step)
      out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.11, t + 0.018); out.gain.exponentialRampToValueAtTime(0.001, t + step * 1.05)
      for (const [f, g] of [[a * k, 1], [b * k, 0.5]]) { const bp = c.createBiquadFilter(), gn = c.createGain(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 7; gn.gain.value = g * 3; o.connect(bp).connect(gn).connect(out) }
      out.connect(c.destination); o.start(t); o.stop(t + step * 1.1); live.push(o); t += step
    })
  } catch { /* sound is optional */ }
}
/** Baby sounds: a cry that slides down, or a bubbling giggle. */
export function babySound(kind: 'cry' | 'giggle') {
  if (voice.mode === 'off') return
  try { const c = audio(); let t = c.currentTime + 0.02; for (let i = 0; i < (kind === 'cry' ? 3 : 5); i++) { const o = c.createOscillator(), g = c.createGain(), b = c.createBiquadFilter(), d = kind === 'cry' ? 0.5 : 0.1; o.type = 'sawtooth'; b.type = 'bandpass'; b.frequency.value = 1300; b.Q.value = 2; const f = kind === 'cry' ? 470 : 420 + i * 45; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(kind === 'cry' ? f * 1.15 : f * 1.35, t + d * 0.3); o.frequency.linearRampToValueAtTime(f * 0.8, t + d); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.14, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(b).connect(g).connect(c.destination); o.start(t); o.stop(t + d); t += d * (kind === 'cry' ? 1.2 : 1.3) } } catch { /* optional */ }
}
