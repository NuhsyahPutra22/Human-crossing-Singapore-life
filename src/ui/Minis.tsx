import { useEffect, useMemo, useRef, useState } from 'react'
import { finishMini, useGame, type Mini } from '../game/store'
import { FOODS } from '../config/content'
import { pick, shuffle } from '../game/rng'
import { sfx } from '../game/audio'
import { Icon } from './bits'
import { Vows } from './Family'
import { Command, Route, Sequence, Spot } from './Minis2'
const R = Math.random
function Quiz({ m }: { m: Mini }) {
  const [i, setI] = useState(0), [ok, setOk] = useState(0), [got, setGot] = useState<string | null>(null), qs = m.questions!, q = qs[i]
  const next = () => { const s = ok; if (i + 1 >= qs.length) finishMini(s / qs.length); else { setI(i + 1); setGot(null) } }
  return <><div className="flex gap-1.5" aria-label={`Question ${i + 1} of ${qs.length}`}>{qs.map((_, k) => <span key={k} className={`h-2 flex-1 rounded-full ${k < i ? 'bg-blue' : k === i ? 'bg-coral' : 'bg-[#d5e2ef]'}`} />)}</div><p className="head text-[24px] font-bold min-h-[78px] grid items-center">{q.q}</p>
    <div className="flex flex-col gap-2">{q.options.map(o => <button key={i + o} disabled={!!got} onClick={() => { setGot(o); const r = o === q.answer; if (r) setOk(ok + 1); sfx(r ? 'good' : 'bad') }} className="row font-bold text-[17px] !opacity-100" style={got ? { background: o === q.answer ? '#bdeccf' : o === got ? '#ffd0c8' : undefined } : undefined}>{o}</button>)}</div>
    <button className="btn blue" disabled={!got} onClick={next}>{i + 1 < qs.length ? 'Next' : 'Finish'}</button></>
}
function Timing({ m }: { m: Mini }) {
  const n = m.rounds!, [i, setI] = useState(0), [hits, setHits] = useState<boolean[]>([]), bar = useRef<HTMLDivElement>(null), x = useRef(0), hold = useRef(false), zone = useMemo(() => ({ at: 15 + R() * 55, w: Math.max(13, 24 - i * 1.7) }), [i])
  useEffect(() => { let f = 0, t0 = performance.now(); const go = (t: number) => { if (!hold.current) { const p = ((t - t0) / (1500 - i * 80)) % 2; x.current = (p > 1 ? 2 - p : p) * 100; if (bar.current) bar.current.style.left = x.current + '%' } f = requestAnimationFrame(go) }; f = requestAnimationFrame(go); return () => cancelAnimationFrame(f) }, [i])
  const tap = () => { if (hold.current) return; hold.current = true; const r = x.current >= zone.at - 1.5 && x.current <= zone.at + zone.w + 1.5, h = [...hits, r]; setHits(h); sfx(r ? 'good' : 'bad'); setTimeout(() => { hold.current = false; if (h.length >= n) finishMini(h.filter(Boolean).length / n); else setI(i + 1) }, 480) }
  return <><div className="flex justify-center gap-2 py-1">{Array.from({ length: n }, (_, k) => <span key={k} className="w-5 h-5 rounded-full" style={{ background: hits[k] === undefined ? '#d5e2ef' : hits[k] ? '#1d8a5a' : '#ff6b57' }} />)}</div>
    <div className="relative h-16 rounded-2xl bg-sky my-3"><div className="absolute inset-y-0 rounded-xl bg-[#4cc38a]" style={{ left: zone.at + '%', width: zone.w + '%' }} /><div ref={bar} className="absolute -inset-y-2 w-2.5 -ml-1 rounded-full bg-ink" /></div><button autoFocus className="btn !min-h-[76px] !text-[26px]" onPointerDown={tap} onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'e') { e.preventDefault(); if (!e.repeat) tap() } }}>{m.cta}</button></>
}
const SHAPES = [['#ff6b57', 'M12 3l9 17H3z'], ['#1d3f94', 'M4 4h16v16H4z'], ['#e0a800', 'M12 2l3 7 7 .6-5.4 4.6L18.300 22 12 18l-6.300 4 1.700-7.800L2 9.600 9 9z'], ['#1d8a5a', 'M12 2a10 10 0 1 0 .01 0z'], ['#c13fa6', 'M12 21S3 15 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 15 12 21 12 21z'], ['#0f8f98', 'M12 2l9 5.500v9L12 22l-9-5.500v-9z']]
function Memory({ m }: { m: Mini }) {
  const n = m.rounds!, cards = useMemo(() => shuffle(R, [...Array(n).keys(), ...Array(n).keys()]), [n]), [up, setUp] = useState<number[]>([]), [done, setDone] = useState<number[]>([]), [moves, setMoves] = useState(0)
  const flip = (i: number) => { if (up.length === 2 || up.includes(i) || done.includes(cards[i])) return; const u = [...up, i]; setUp(u); sfx('tap'); if (u.length === 2) { const mv = moves + 1; setMoves(mv); const hit = cards[u[0]] === cards[u[1]]; setTimeout(() => { setUp([]); if (hit) { const d = [...done, cards[i]]; setDone(d); sfx('good'); if (d.length === n) setTimeout(() => finishMini(Math.min(1, n * 1.7 / mv)), 350) } }, hit ? 250 : 750) } }
  return <div className="grid grid-cols-4 gap-2.5">{cards.map((c, i) => { const on = up.includes(i) || done.includes(c); return <button key={i} aria-label={on ? `Shape ${c + 1}` : 'Hidden card'} onClick={() => flip(i)} className="aspect-square rounded-2xl grid place-items-center" style={{ background: on ? '#eef6fd' : '#1d3f94' }}>{on ? <svg viewBox="0 0 24 24" className="w-3/5"><path d={SHAPES[c][1]} fill={SHAPES[c][0]} /></svg> : <span className="w-6 h-6 rounded-full bg-kaya" />}</button> })}</div>
}
function Order({ m }: { m: Mini }) {
  const list = useMemo(() => ((m.orders ?? shuffle(R, FOODS.filter(f => f.parts.length > 2))) as { name: string; parts: string[] }[]).slice(0, m.rounds), [m]), [i, setI] = useState(0), [got, setGot] = useState<string[]>([]), [left, setLeft] = useState(100), pts = useRef(0), f = list[i]
  const tray = useMemo(() => { const extra = shuffle(R, [...new Set((m.orders ?? FOODS).flatMap(x => x.parts))].filter(p => !f.parts.includes(p))).slice(0, 9 - f.parts.length); return shuffle(R, [...f.parts, ...extra]) }, [f]), slip = useRef(0)
  const next = (p: number) => { pts.current += p; slip.current = 0; if (i + 1 >= list.length) finishMini(pts.current / list.length); else { setI(i + 1); setGot([]); setLeft(100) } }, nx = useRef(next); nx.current = next
  useEffect(() => { const t = setInterval(() => setLeft(v => v - 0.6), 100); return () => clearInterval(t) }, []); useEffect(() => { if (left <= 0) { sfx('bad'); nx.current(0.2) } }, [left <= 0])
  return <><div className="flex justify-between font-bold"><span>Order {i + 1} of {list.length}</span><span>{left > 40 ? 'Happy to wait' : 'Getting impatient'}</span></div><div className="h-2.5 rounded-full bg-[#d5e2ef] overflow-hidden"><div className="h-full bg-coral" style={{ width: left + '%' }} /></div><p className="head text-[26px] font-bold">{f.name}{m.orders ? '' : ', please!'}</p>
    <div className="flex flex-wrap gap-1.5 min-h-[72px] content-start">{f.parts.map(p => <span key={p} className="rounded-full px-3 py-1 font-bold h-fit" style={{ background: got.includes(p) ? '#bdeccf' : '#eef6fd' }}>{p}</span>)}</div>
    <div className="grid grid-cols-3 gap-2">{tray.map(p => <button key={p} disabled={got.includes(p)} className="btn pale !px-1 !min-h-[58px] !text-[15px]" onClick={() => { if (!f.parts.includes(p)) { slip.current++; setLeft(v => v - 12); return sfx('bad') } const g = [...got, p]; setGot(g); sfx('tap'); if (g.length === f.parts.length) { sfx('coin'); setTimeout(() => next(Math.max(0.4, 1 - slip.current * 0.2)), 200) } }}>{p}</button>)}</div></>
}
const COINS = [10, 5, 2, 1, 0.5, 0.2, 0.1]
function Change({ m }: { m: Mini }) {
  const make = () => { const cost = Math.round((1.5 + R() * 15) * 10) / 10, paid = pick(R, [5, 10, 20, 50].filter(x => x > cost).slice(0, 2)); return { cost, paid } }
  const [i, setI] = useState(0), [q, setQ] = useState(make), [give, setGive] = useState<number[]>([]), pts = useRef(0), slip = useRef(0), sum = Math.round(give.reduce((a, b) => a + b, 0) * 10) / 10, due = Math.round((q.paid - q.cost) * 10) / 10
  const ok = () => { if (sum !== due) { slip.current++; return sfx('bad') } sfx('coin'); pts.current += Math.max(0.4, 1 - slip.current * 0.3); slip.current = 0; if (i + 1 >= m.rounds!) finishMini(pts.current / m.rounds!); else { setI(i + 1); setQ(make()); setGive([]) } }
  return <><p className="font-bold">Customer {i + 1} of {m.rounds}</p><div className="grid grid-cols-2 gap-2 head"><div className="bg-sky rounded-2xl p-3"><span className="text-[15px]">Total</span><b className="block text-[30px]">${q.cost.toFixed(2)}</b></div><div className="bg-kaya rounded-2xl p-3"><span className="text-[15px]">They pay</span><b className="block text-[30px]">${q.paid.toFixed(2)}</b></div></div>
    <p className="head text-[20px] font-bold">Change in your hand: ${sum.toFixed(2)}{slip.current > 0 && sum !== due && <span className="text-[#c9291a] text-[16px]"> (not quite)</span>}</p><div className="grid grid-cols-4 gap-2">{COINS.map(c => <button key={c} className="btn pale !px-1" onClick={() => { setGive([...give, c]); sfx('tap') }}>{c >= 1 ? '$' + c : Math.round(c * 100) + '¢'}</button>)}<button className="btn blue !px-1" onClick={() => setGive(give.slice(0, -1))}>Undo</button></div><button className="btn" onClick={ok}>Give change</button></>
}
export function MiniGame() {
  const m = useGame(s => s.mini)!
  return <div className="absolute inset-0 z-40 bg-blue/90 grid place-items-center p-3"><section role="dialog" aria-label={m.title} className="pop scroll w-full max-w-[430px] max-h-full bg-white rounded-[26px] p-5 flex flex-col gap-3"><div className="flex items-start"><div className="flex-1"><h2 className="text-[26px] font-extrabold">{m.title}</h2><p className="text-mute">{m.hint}</p></div>{!m.exam && <button aria-label="Leave" className="w-11 h-11 grid place-items-center -mr-2 -mt-1" onClick={() => useGame.setState({ mini: null })}><Icon n="x" /></button>}</div>{m.kind === 'quiz' ? <Quiz m={m} /> : m.kind === 'timing' ? <Timing m={m} /> : m.kind === 'memory' ? <Memory m={m} /> : m.kind === 'order' ? <Order m={m} /> : m.kind === 'sequence' ? <Sequence m={m} /> : m.kind === 'command' ? <Command m={m} /> : m.kind === 'spot' ? <Spot m={m} /> : m.kind === 'route' ? <Route m={m} /> : m.kind === 'vows' ? <Vows /> : <Change m={m} />}</section></div>
}
