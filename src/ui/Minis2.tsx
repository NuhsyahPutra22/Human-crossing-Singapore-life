/** Phase 3 mini-games: signal lamps, drill commands, find the wrong line, and shortest route. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { finishMini, useGame, type Mini } from '../game/store'
import { COMMANDS } from '../config/service'
import { pick, shuffle } from '../game/rng'
import { sfx } from '../game/audio'
import { hush, speak } from '../game/voice'
import { Icon } from './bits'
const R = Math.random
const LAMPS = ['#ff6b57', '#ffd23f', '#3f8efc', '#4cc38a']
export function Sequence({ m }: { m: Mini }) {
  const [round, setRound] = useState(0), [on, setOn] = useState(-1), [mine, setMine] = useState<number[]>([]), [watch, setWatch] = useState(true), good = useRef(0), code = useMemo(() => { const a: number[] = []; for (let i = 0; i < 3 + round; i++) a.push(pick(R, [0, 1, 2, 3].filter(x => x !== a[i - 1]))); return a }, [round])
  useEffect(() => { setWatch(true); setMine([]); const ts = code.flatMap((c, i) => [setTimeout(() => { setOn(c); sfx('tap') }, 700 + i * 640), setTimeout(() => setOn(-1), 700 + i * 640 + 400)]); ts.push(setTimeout(() => setWatch(false), 700 + code.length * 640)); return () => ts.forEach(clearTimeout) }, [code])
  const done = (ok: boolean) => { if (ok) good.current++; sfx(ok ? 'good' : 'bad'); setWatch(true); setTimeout(() => round + 1 >= m.rounds! ? finishMini(good.current / m.rounds!) : setRound(round + 1), 600) }
  const tap = (i: number) => { const a = [...mine, i]; setMine(a); sfx('tap'); if (code[a.length - 1] !== i) return done(false); if (a.length === code.length) done(true) }
  return <><p className="font-bold">Message {round + 1} of {m.rounds}. {watch ? 'Watch…' : `Your turn: ${mine.length} of ${code.length}`}</p><div className="grid grid-cols-2 gap-3">{LAMPS.map((c, i) => <button key={c} aria-label={`Lamp ${i + 1}`} disabled={watch} onClick={() => tap(i)} className="h-28 rounded-3xl !opacity-100" style={{ background: c, filter: on === i ? 'brightness(1.15)' : watch ? 'brightness(.5)' : undefined, transform: on === i ? 'scale(1.05)' : undefined }} />)}</div></>
}
export function Command({ m }: { m: Mini }) {
  const [i, setI] = useState(-1), [left, setLeft] = useState(100), [got, setGot] = useState<number | null>(null), good = useRef(0), list = useMemo(() => { const a = shuffle(R, COMMANDS.map((_, k) => k)); while (a.length < m.rounds!) a.push(pick(R, a.filter(x => x !== a[a.length - 1]))); return a }, [m]), who = useGame.getState().life!.people.find(p => p.job === 'instructor')
  const say = (k: number) => speak(COMMANDS[k][0], { id: who?.id ?? 'sgt', age: 38, sex: who?.sex ?? 'male', malay: true, firm: true })
  useEffect(() => { if (i < 0) return; say(list[i]); setLeft(100); setGot(null); const t = setInterval(() => setLeft(v => v - 1.6), 100); return () => clearInterval(t) }, [i]); useEffect(() => () => hush(), [])
  const answer = (k: number) => { if (got !== null) return; setGot(k); const ok = k === list[i]; if (ok) good.current++; sfx(ok ? 'good' : 'bad'); setTimeout(() => i + 1 >= list.length ? finishMini(good.current / list.length) : setI(i + 1), 650) }
  useEffect(() => { if (i >= 0 && left <= 0) answer(-1) }, [left <= 0])
  if (i < 0) return <><p>Drill commands are given in Malay. Tap one to hear it, then start.</p>{COMMANDS.map((c, k) => <button key={c[0]} className="row" onClick={() => say(k)}><b className="head text-[18px] flex-1">{c[0]}</b><span>{c[1]}</span></button>)}<button className="btn" onClick={() => setI(0)}>I am ready</button></>
  return <><div className="h-2.5 rounded-full bg-[#d5e2ef] overflow-hidden"><div className="h-full bg-coral" style={{ width: Math.max(0, left) + '%' }} /></div><button className="head text-[34px] font-extrabold bg-kaya rounded-2xl py-5" onClick={() => say(list[i])} aria-label="Hear it again">{COMMANDS[list[i]][0]}</button><div className="grid grid-cols-2 gap-2">{COMMANDS.map((c, k) => <button key={c[1]} className="btn pale !min-h-[62px]" style={got !== null ? { background: k === list[i] ? '#bdeccf' : k === got ? '#ffd0c8' : undefined } : undefined} onClick={() => answer(k)}>{c[1]}</button>)}</div></>
}
export function Spot({ m }: { m: Mini }) {
  const [i, setI] = useState(0), [got, setGot] = useState<number | null>(null), good = useRef(0), q = m.spots![i]
  return <><p className="font-bold">Screen {i + 1} of {m.spots!.length}</p><p className="head text-[22px] font-bold">{q.ask}</p><div className="flex flex-col gap-2">{q.rows.map((r, k) => <button key={r} disabled={got !== null} onClick={() => { setGot(k); if (k === q.bad) good.current++; sfx(k === q.bad ? 'good' : 'bad') }} className={`row !opacity-100 text-[15px] ${q.mono ? 'font-mono' : 'font-bold'}`} style={{ overflowWrap: 'anywhere', background: got === null ? undefined : k === q.bad ? '#bdeccf' : k === got ? '#ffd0c8' : undefined }}>{r}</button>)}</div><p className="min-h-[48px]">{got !== null && q.why}</p><button className="btn blue" disabled={got === null} onClick={() => { if (i + 1 >= m.spots!.length) finishMini(good.current / m.spots!.length); else { setI(i + 1); setGot(null) } }}>{i + 1 < m.spots!.length ? 'Next' : 'Finish'}</button></>
}
const N = 6
function board() {
  for (;;) {
    const wall = new Set<number>(); while (wall.size < 11) { const c = Math.floor(R() * N * N); if (c !== N * (N - 1) && c !== N - 1) wall.add(c) }
    const dist = new Map([[N * (N - 1), 0]]), q = [N * (N - 1)]; while (q.length) { const c = q.shift()!; for (const d of near(c)) if (!wall.has(d) && !dist.has(d)) { dist.set(d, dist.get(c)! + 1); q.push(d) } }
    const best = dist.get(N - 1); if (best && best >= 10) return { wall, best }
  }
}
const near = (c: number) => [c % N > 0 ? c - 1 : -1, c % N < N - 1 ? c + 1 : -1, c - N, c + N].filter(x => x >= 0 && x < N * N)
export function Route({ m }: { m: Mini }) {
  const [i, setI] = useState(0), b = useMemo(board, [i]), [path, setPath] = useState([N * (N - 1)]), pts = useRef(0), end = path[path.length - 1]
  const tap = (c: number) => { const at = path.indexOf(c); if (at >= 0) return setPath(path.slice(0, at + 1)); if (b.wall.has(c) || !near(end).includes(c)) return sfx('bad'); const p = [...path, c]; setPath(p); sfx('tap'); if (c === N - 1) { pts.current += Math.max(0.3, 1 - (p.length - 1 - b.best) * 0.15); sfx('good'); setTimeout(() => { if (i + 1 >= m.rounds!) finishMini(pts.current / m.rounds!); else { setI(i + 1); setPath([N * (N - 1)]) } }, 500) } }
  return <><p className="font-bold">Trip {i + 1} of {m.rounds}. Shortest is {b.best} squares, you have used {path.length - 1}.</p><div className="grid grid-cols-6 gap-1 bg-[#d5e2ef] p-1 rounded-2xl">{Array.from({ length: N * N }, (_, c) => { const w = b.wall.has(c), on = path.includes(c), goal = c === N - 1, st = c === N * (N - 1); return <button key={c} aria-label={`Square ${c % N + 1}, ${Math.floor(c / N) + 1}${w ? ', blocked' : goal ? ', flag' : ''}`} onClick={() => tap(c)} className="aspect-square rounded-lg grid place-items-center" style={{ background: w ? '#667' : goal ? '#ff6b57' : st ? '#ffd23f' : on ? '#3f8efc' : near(end).includes(c) ? '#eaf4ff' : '#fff' }}>{goal && <Icon n="flag" />}</button> })}</div><p className="text-[14px]">Tap a square you have used to go back to it.</p></>
}
