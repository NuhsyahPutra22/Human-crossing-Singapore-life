import { useEffect, useRef, useState } from 'react'
import { DAYS, MONTHS, calYear, stageName, years } from '../game/sim'
import { busy, placeDeco, save, storeDeco, useGame } from '../game/store'
import { activeSpots, suggest, type Tip } from '../game/spots'
import { live } from '../game/live'
import { decoValid, decorating } from '../world/Scenery'
import { homeSpace } from '../world/space'
import { Icon, money } from './bits'
import { DrillPanel } from './Duty'
import { fussy } from '../game/household'
import { babySound } from '../game/voice'
import { getIn, getOut } from '../game/store'
import { vehicleType } from '../config/transport'
import { FUN } from '../config/fun'
import { level } from '../game/fun'
import { startMusic } from '../game/audio'
import { Face } from './Family'
import { Star } from './Fun'
import { NetHud } from './Kakis'
export const NEEDS = [['hunger', 'food', 'Food', '#ff8a3d'], ['energy', 'energy', 'Energy', '#e0a800'], ['hygiene', 'hygiene', 'Clean', '#2f9fe0'], ['fun', 'fun', 'Fun', '#e0558f'], ['stress', 'calm', 'Calm', '#7a62e0'], ['health', 'health', 'Health', '#e2493a']] as const
export function act() { const s = useGame.getState(), l = s.life; if (!l || busy() || !s.near) return; if (s.near.id.startsWith('npc:')) return useGame.setState({ modal: { t: 'talk', id: s.near.id.slice(4) } }); activeSpots(l).find(x => x.id === s.near!.id)?.run(l) }
export function useControls() {
  useEffect(() => { startMusic(() => { const m = useGame.getState().life?.minute ?? 600; return m > 19 * 60 || m < 6 * 60 }) }, [])
  useEffect(() => {
    const typing = (e: Event) => (e.target as HTMLElement)?.tagName === 'INPUT'
    const down = (e: KeyboardEvent) => { if (typing(e) || !useGame.getState().life) return; const k = e.key.toLowerCase(); if ((k.startsWith('arrow') || k === ' ') && !busy()) e.preventDefault(); live.keys.add(k); if (e.repeat) return; const s = useGame.getState(); if (k === 'escape') useGame.setState({ modal: null }); if (busy()) return; if (k === ' ') live.jump = true; if (k === 'e' || k === 'enter') act(); if (k === 'p') useGame.setState({ modal: { t: 'phone' } }); if (k === 'b') useGame.setState({ modal: { t: 'bag' } }); if (k === 'm') useGame.setState({ modal: { t: 'phone', app: 'map' } }); if (k === 'c') useGame.setState({ cam: s.cam === 'iso' ? 'third' : 'iso' }) }
    const up = (e: KeyboardEvent) => live.keys.delete(e.key.toLowerCase()), clear = () => { live.keys.clear(); live.joy = { x: 0, y: 0 } }, hide = () => { if (document.hidden) void save() }
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', clear); document.addEventListener('visibilitychange', hide); const t = setInterval(() => void save(), 20000)
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', clear); document.removeEventListener('visibilitychange', hide); clearInterval(t) }
  }, [])
}
/** Left thumb moves, right thumb turns the camera, pinch or wheel zooms. */
export function usePointer() {
  const ps = useRef(new Map<number, { x: number; y: number; ox: number; oy: number; stick: boolean }>()), [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null), gap = useRef(0)
  const end = (e: React.PointerEvent) => { const p = ps.current.get(e.pointerId); ps.current.delete(e.pointerId); gap.current = 0; if (p?.stick) { live.joy = { x: 0, y: 0 }; setStick(null) } }
  return { stick, handlers: {
    onPointerDown: (e: React.PointerEvent) => { if (useGame.getState().deco) return; const el = e.currentTarget.getBoundingClientRect(), x = e.clientX - el.left, y = e.clientY - el.top, isStick = e.pointerType !== 'mouse' && x < el.width * 0.5 && y > el.height * 0.35 && ![...ps.current.values()].some(p => p.stick); ps.current.set(e.pointerId, { x, y, ox: x, oy: y, stick: isStick }); e.currentTarget.setPointerCapture?.(e.pointerId); if (isStick) setStick({ x, y, dx: 0, dy: 0 }) },
    onPointerMove: (e: React.PointerEvent) => { const p = ps.current.get(e.pointerId); if (!p) return; const el = e.currentTarget.getBoundingClientRect(), x = e.clientX - el.left, y = e.clientY - el.top
      if (p.stick) { let dx = (x - p.ox) / 52, dy = (y - p.oy) / 52; const n = Math.hypot(dx, dy); if (n > 1) { dx /= n; dy /= n } live.joy = { x: dx, y: dy }; setStick({ x: p.ox, y: p.oy, dx, dy }) }
      else { const look = [...ps.current.values()].filter(q => !q.stick); if (look.length > 1) { p.x = x; p.y = y; const g = Math.hypot(look[0].x - look[1].x, look[0].y - look[1].y); if (gap.current) live.zoom = Math.max(3, Math.min(16, live.zoom * gap.current / g)); gap.current = g; return } live.yaw -= (x - p.x) * 0.0062; live.pitch = Math.max(0.12, Math.min(1.25, live.pitch + (y - p.y) * 0.005)) } p.x = x; p.y = y },
    onPointerUp: end, onPointerCancel: end, onWheel: (e: React.WheelEvent) => { live.zoom = Math.max(3, Math.min(16, live.zoom * (1 + e.deltaY * 0.001))) },
  } }
}
const Round = ({ n, label, onClick, c = '#fff', ink = '#1d3f94', lip = '#b9cfe4', s = 50, i = 24 }: { n: string; label: string; onClick: () => void; c?: string; ink?: string; lip?: string; s?: number; i?: number }) => <button aria-label={label} title={label} onClick={onClick} className="grid place-items-center rounded-full border-[3px] border-white active:translate-y-[3px] transition-transform" style={{ width: s, height: s, background: c, color: ink, boxShadow: `0 4px 0 ${lip}` }}><Icon n={n} s={i} /></button>
const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches
function Speedo() { const [v, set] = useState(0); useEffect(() => { const t = setInterval(() => set(Math.round(Math.abs(live.speed) * 3.6)), 150); return () => clearInterval(t) }, []); return <div className="bg-white rounded-[18px] px-4 py-1.5 text-center"><b className="head text-[26px] tabular-nums">{v}</b> <span className="text-[14px]">km/h</span></div> }
/** One need as a filling bubble. It wobbles when it wants attention. */
function Bubble({ v, icon, name, color }: { v: number; icon: string; name: string; color: string }) { const low = v < 28; return <span className={`relative w-8 h-8 rounded-full overflow-hidden grid place-items-center border-[2.500px] border-white ${low ? 'wobble' : ''}`} title={`${name} ${Math.round(v)}`} style={{ background: low ? '#ffd9d2' : '#e3edf6' }}><i className="absolute inset-x-0 bottom-0" style={{ height: v + '%', background: low ? '#e2493a' : color }} /><span className="relative" style={{ color: v > 52 ? '#fff' : '#14294f' }}><Icon n={icon} s={16} /></span></span> }
/** Fills in the right words for a touch screen or a keyboard. */
export const howTo = (t: string) => { const u = t.replace('{walk}', coarse ? 'Drag the circle at the bottom left' : 'Use W A S D or the arrow keys').replace('{use}', coarse ? 'tap the red button with words on it' : 'press E'); return u[0].toUpperCase() + u.slice(1) }
/** The yellow card: a guided task with how to do it, or a short tip. Tapping it opens the right app, or the full task list. */
function TipCard({ tip }: { tip: Tip }) {
  const k = tip.task, tap = () => useGame.setState(k ? { modal: { t: 'phone', app: k.app ?? 'tasks' } } : tip.nav ? { nav: tip.nav } : { modal: { t: 'phone', app: 'tasks' } })
  return <button key={k?.step.id ?? 'tip'} onClick={tap} className={`tag mt-2 block max-w-[min(78%,340px)] text-left bg-kaya rounded-[16px] rounded-tl-[4px] px-3 py-2 leading-snug ${k ? 'pop' : ''}`}>
    <span className="block text-[13px] font-bold">{k ? `${k.chapter.name}, task ${k.at} of ${k.chapter.steps.length}` : tip.idle ? 'Idea' : 'Do this now'}</span>
    <b className="head block text-[18px] leading-tight">{tip.text}</b>{k && <span className="block text-[14px] mt-0.5">{howTo(k.how)}</span>}</button>
}
export function Hud({ stick }: { stick: ReturnType<typeof usePointer>['stick'] }) {
  const s = useGame(), l = s.life!, tip = suggest(l), h = Math.floor(l.minute / 60), mm = String(Math.floor(l.minute % 60 / 5) * 5).padStart(2, '0'), [arrange, setArrange] = useState(false)
  const open = (m: any) => useGame.setState({ modal: m }), y = years(l.me.ageM), F = l.fun, done = F.quests.filter(q => q.done).length, ring = (F.earned % FUN.perLevel) / FUN.perLevel, wheels = l.vehicles.find(v => l.licence[vehicleType(v.type).cls] || l.mode === 'sandbox')
  const cry = fussy(l), atHome = ['home', 'own', 'lot'].includes(l.scene); useEffect(() => { if (!cry || !atHome) return; babySound('cry'); const t = setInterval(() => { if (!busy()) babySound('cry') }, 14000); return () => clearInterval(t) }, [cry?.id, atHome])
  useEffect(() => { decorating.on = arrange }, [arrange]); useEffect(() => { setArrange(false) }, [l.scene])
  const next = ({ 0: [1, 'play', 'Time is paused. Tap to play'], 1: [4, 'play', 'Normal speed. Tap to go faster'], 4: [0, 'fast', 'Fast. Tap to pause'] } as Record<number, [0 | 1 | 4, string, string]>)[s.speed]
  return <div className="absolute inset-0 z-10 pointer-events-none [&_button]:pointer-events-auto p-2.5 pt-[calc(10px+env(safe-area-inset-top))] pb-[calc(12px+env(safe-area-inset-bottom))]">
    {s.flash > 0 && <div key={s.flash} className="fade absolute inset-0 bg-white" />}
    <div className="flex justify-between items-start gap-2">
      <button onClick={() => open({ t: 'phone', app: 'health' })} className="flex items-start text-left min-w-0" aria-label={`${l.me.given}, age ${y}. Open wellbeing`}>
        <span className="relative shrink-0 w-[74px] h-[74px] z-10"><svg className="absolute inset-0 -rotate-90" viewBox="0 0 74 74" aria-hidden="true"><circle cx="37" cy="37" r="33" fill="#fff" stroke="#fff" strokeWidth="8" /><circle cx="37" cy="37" r="33" fill="none" stroke="#ffd23f" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${Math.max(2, ring * 207)} 207`} /><title>{`Level ${level(l)}`}</title></svg><span className="absolute inset-[8px] rounded-full overflow-hidden"><Face p={l.me} s={58} /></span><b className="head absolute -bottom-1 left-1/2 -translate-x-1/2 bg-coral text-white rounded-full px-2 text-[14px] leading-[21px] border-2 border-white">{y < 2 ? `${l.me.ageM}m` : y}</b></span>
        <span className="-ml-4 pl-5 pr-3 mt-1.5 rounded-r-full bg-white/95 h-8 flex items-center gap-1.5 min-w-0 max-w-[150px]"><b className="head text-[17px] truncate pt-0.5">{l.me.given}</b></span>
      </button>
      <div className="flex flex-col items-end gap-1.5 shrink-0">
        <div className="flex items-center gap-1.5"><div className="flex items-center gap-1.5 rounded-full bg-blue text-white pl-2 pr-3 h-10 shrink-0 whitespace-nowrap"><span className="text-kaya"><Icon n={l.weather === 'rain' ? 'rain' : h >= 19 || h < 6 ? 'moon' : 'sun'} s={22} /></span><span className="leading-none"><b className="head block text-[17px] tabular-nums pt-0.5">{h % 12 || 12}:{mm} {h < 12 ? 'am' : 'pm'}</b><span className="text-[12px]">{DAYS[l.day % 7]}, {MONTHS[l.month % 12]} {calYear(l)}</span></span></div><button aria-label={next[2]} title={next[2]} onClick={() => useGame.setState({ speed: next[0] })} className="w-11 h-10 grid place-items-center rounded-full text-ink" style={{ background: s.speed === 0 ? '#ff6b57' : s.speed === 4 ? '#ffd23f' : '#fff' }}><Icon n={s.speed === 0 ? 'pause' : next[1]} s={18} /></button></div>
        <div className="flex gap-1.5"><button onClick={() => open({ t: 'phone', app: 'bank' })} className="head font-bold text-[17px] tabular-nums rounded-full bg-[#1d8a5a] text-white h-9 px-3 pt-0.5" aria-label="Open Purse">{l.cash >= 1e6 ? `$${(l.cash / 1e6).toFixed(2)}m` : money(Math.floor(l.cash))}</button><button onClick={() => open({ t: 'phone', app: 'stars' })} className="head font-bold text-[17px] tabular-nums rounded-full bg-white h-9 pl-1.5 pr-3 flex items-center gap-1" aria-label={`${F.stars} stars. Open Star Shop`}><Star s={24} /><span key={F.stars} className="pop pt-0.5">{F.stars}</span></button></div>
      </div>
    </div>
    <div className="flex items-center justify-between gap-2 mt-2"><div className="flex gap-1" aria-hidden="true">{NEEDS.map(([k, ic, n, c]) => <Bubble key={k} v={k === 'stress' ? 100 - l.needs.stress : l.needs[k]} icon={ic} name={n} color={c} />)}</div>
      {!l.drill && !s.deco && <button onClick={() => open({ t: 'phone', app: 'today' })} aria-label={`Missions: ${done} of 3 done`} className="flex items-center rounded-full bg-white/95 h-9 px-2.5 shrink-0">{[0, 1, 2].map(i => <Star key={i} s={22} dim={i >= done} />)}</button>}</div>
    {l.drill ? <DrillPanel /> : !s.deco && tip && <TipCard tip={tip} />}{!l.drill && !s.deco && <NetHud />}
    <div className="absolute left-1/2 -translate-x-1/2 top-[33%] flex flex-col items-center gap-2 w-[88%] max-w-sm" aria-live="polite">{s.toasts.map(t => { const star = /star|Level|Mission|achievement|Bucket/i.test(t.text); return <div key={t.id} className="pop rounded-[20px] px-4 py-2 text-[16px] font-bold text-center flex items-center gap-2 border-[3px] border-white" style={{ background: star ? '#ffd23f' : '#14294f', color: star ? '#14294f' : '#fff' }}>{star && <Star s={24} />}{t.text}</div> })}</div>
    {s.deco ? <div className="absolute bottom-4 inset-x-3 flex flex-wrap justify-center gap-2"><p className="w-full text-center"><span className="bg-white rounded-full px-3 py-1 text-[14px] font-bold">Tap the floor to move it</span></p><button className="btn pale" onClick={() => useGame.setState({ deco: { ...s.deco!, rot: (s.deco!.rot + 1) % 4 } })}>Turn</button><button className="btn blue" onClick={storeDeco}>{s.deco.from ? 'Put away' : 'Cancel'}</button><button className="btn" disabled={!decoValid(s.deco, homeSpace(l)!)} onClick={placeDeco}>Place here</button></div> : <>
      <div className="absolute right-3 bottom-[calc(14px+env(safe-area-inset-bottom))] flex flex-col items-end gap-3">
        <div className="flex flex-col items-center gap-3 min-w-[66px] [@media(max-height:480px)]:flex-row">
          {!l.drill && (s.car ? <Round n="x" label="Park" onClick={getOut} /> : wheels && ['town', 'lot', 'city', 'orchard'].includes(l.scene) && <Round n="car" label="Get in your vehicle" onClick={() => getIn(wheels.type)} />)}
          <Round n="cam" label="Switch camera" onClick={() => useGame.setState({ cam: s.cam === 'iso' ? 'third' : 'iso' })} /><Round n="bag" label="Open bag" onClick={() => open({ t: 'bag' })} /><Round n="phone" label="Open phone" s={62} i={31} c="#ff6b57" ink="#fff" lip="#c9432f" onClick={() => open({ t: 'phone' })} />
        </div>
        {s.car && !l.drill && <button className="btn pale sm" onClick={() => open({ t: 'drive' })}>Drive somewhere else</button>}
        {!!homeSpace(l)?.placed.length && <button className="btn pale sm" aria-pressed={arrange} onClick={() => setArrange(!arrange)}>{arrange ? 'Tap a piece to move it' : 'Rearrange'}</button>}
        <div className="flex items-end gap-2.5">{s.near && <button className="btn max-w-[172px] min-h-[62px] !rounded-[20px] !text-[18px] !px-4 border-[3px] border-white pop" onClick={act}>{s.near.label}{!coarse && <span className="ml-2 opacity-60 text-[14px]">E</span>}</button>}{!s.car && l.me.ageM >= 13 ? <button aria-label="Jump" title="Jump" onPointerDown={() => { live.jump = true }} onKeyDown={e => { if (e.key === 'Enter') live.jump = true }} className="grid place-items-center w-[66px] h-[66px] rounded-full bg-[#2a9fd8] text-white border-[3px] border-white active:translate-y-[4px] shadow-[0_5px_0_#1b6f9b]"><Icon n="jump" s={32} /></button> : <div className="h-[62px]" />}</div>
      </div>
      {s.car && !l.drill && <div className={`absolute left-3 ${coarse ? 'bottom-[168px]' : 'bottom-4'}`}><Speedo /></div>}{!coarse && !s.car && <p className="absolute left-3 bottom-3 bg-white/90 rounded-full px-3 py-1 text-[13px] font-bold">WASD to walk, Space to jump, E to use, drag to look</p>}
      {coarse && !stick && <div className="absolute left-7 bottom-10 w-[104px] h-[104px] rounded-full border-4 border-white/70 bg-white/10 grid place-items-center"><div className="w-12 h-12 rounded-full bg-white/70" /></div>}
      {stick && <div className="absolute w-[104px] h-[104px] rounded-full border-4 border-white/80 bg-white/15" style={{ left: stick.x - 52, top: stick.y - 52 }}><div className="absolute w-12 h-12 rounded-full bg-kaya border-[3px] border-white" style={{ left: 24 + stick.dx * 40, top: 24 + stick.dy * 40 }} /></div>}
    </>}
  </div>
}
