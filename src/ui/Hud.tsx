import { useEffect, useRef, useState } from 'react'
import { DAYS, MONTHS, calYear, stageName, years } from '../game/sim'
import { busy, placeDeco, save, storeDeco, useGame } from '../game/store'
import { activeSpots, suggest } from '../game/spots'
import { live } from '../game/live'
import { decoValid, decorating } from '../world/Scenery'
import { homeSpace } from '../world/space'
import { Icon, money } from './bits'
import { DrillPanel } from './Duty'
import { fussy } from '../game/household'
import { babySound } from '../game/voice'
import { getIn, getOut } from '../game/store'
import { vehicleType } from '../config/transport'
export const NEEDS = [['hunger', 'food', 'Food', '#ff8a3d'], ['energy', 'energy', 'Energy', '#e0a800'], ['hygiene', 'hygiene', 'Clean', '#2f9fe0'], ['fun', 'fun', 'Fun', '#e0558f'], ['stress', 'calm', 'Calm', '#7a62e0'], ['health', 'health', 'Health', '#e2493a']] as const
export function act() { const s = useGame.getState(), l = s.life; if (!l || busy() || !s.near) return; if (s.near.id.startsWith('npc:')) return useGame.setState({ modal: { t: 'talk', id: s.near.id.slice(4) } }); activeSpots(l).find(x => x.id === s.near!.id)?.run(l) }
export function useControls() {
  useEffect(() => {
    const typing = (e: Event) => (e.target as HTMLElement)?.tagName === 'INPUT'
    const down = (e: KeyboardEvent) => { if (typing(e) || !useGame.getState().life) return; const k = e.key.toLowerCase(); if (k.startsWith('arrow') || k === ' ') e.preventDefault(); live.keys.add(k); if (e.repeat) return; const s = useGame.getState(); if (k === 'escape') useGame.setState({ modal: null }); if (busy()) return; if (k === 'e' || k === ' ') act(); if (k === 'p') useGame.setState({ modal: { t: 'phone' } }); if (k === 'b') useGame.setState({ modal: { t: 'bag' } }); if (k === 'm') useGame.setState({ modal: { t: 'phone', app: 'map' } }); if (k === 'c') useGame.setState({ cam: s.cam === 'iso' ? 'third' : 'iso' }) }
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
const Round = ({ n, label, onClick, big }: { n: string; label: string; onClick: () => void; big?: boolean }) => <button aria-label={label} title={label} onClick={onClick} className={`grid place-items-center rounded-full bg-white text-blue shadow-[0_4px_0_#0d1f4a55] active:translate-y-[2px] ${big ? 'w-14 h-14' : 'w-12 h-12'}`}><Icon n={n} s={big ? 28 : 23} /></button>
const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches
function Speedo() { const [v, set] = useState(0); useEffect(() => { const t = setInterval(() => set(Math.round(Math.abs(live.speed) * 3.6)), 150); return () => clearInterval(t) }, []); return <div className="bg-white rounded-[18px] px-4 py-1.5 text-center"><b className="head text-[26px] tabular-nums">{v}</b> <span className="text-[14px]">km/h</span></div> }
export function Hud({ stick }: { stick: ReturnType<typeof usePointer>['stick'] }) {
  const s = useGame(), l = s.life!, tip = suggest(l), h = Math.floor(l.minute / 60), mm = String(Math.floor(l.minute % 60 / 5) * 5).padStart(2, '0'), [arrange, setArrange] = useState(false)
  const open = (m: any) => useGame.setState({ modal: m }), y = years(l.me.ageM)
  const kmh = s.car ? <div className={`absolute left-3 ${coarse ? 'bottom-[168px]' : 'bottom-4'}`}><Speedo /></div> : null
  const cry = fussy(l), atHome = ['home', 'own', 'lot'].includes(l.scene); useEffect(() => { if (!cry || !atHome) return; babySound('cry'); const t = setInterval(() => { if (!busy()) babySound('cry') }, 14000); return () => clearInterval(t) }, [cry?.id, atHome])
  useEffect(() => { decorating.on = arrange }, [arrange]); useEffect(() => { setArrange(false) }, [l.scene])
  return <div className="absolute inset-0 z-10 pointer-events-none [&_button]:pointer-events-auto p-2.5 pt-[calc(10px+env(safe-area-inset-top))] pb-[calc(12px+env(safe-area-inset-bottom))]">
    <div className="flex justify-between items-start gap-2">
      <button onClick={() => open({ t: 'phone', app: 'health' })} className="text-left bg-white/95 rounded-[18px] p-2 pr-3 w-[178px] shadow-[0_4px_0_#0d1f4a33]" aria-label="Your wellbeing">
        <div className="flex items-center gap-2"><span className="head w-10 h-10 grid place-items-center rounded-full bg-kaya font-extrabold text-[20px] pt-0.5 shrink-0">{y}</span><span className="leading-tight min-w-0"><b className="head block text-[17px] truncate">{l.me.given}</b><span className="text-[13px] text-mute">{y < 2 ? `${l.me.ageM} months` : stageName(y)}</span></span></div>
        <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 mt-2">{NEEDS.map(([k, ic, n, c]) => { const v = k === 'stress' ? 100 - l.needs.stress : l.needs[k]; return <span key={k} className="flex items-center gap-1" title={`${n} ${Math.round(v)}`} style={{ color: v < 25 ? '#c9291a' : c }}><Icon n={ic} s={15} /><span className="flex-1 h-[7px] rounded-full bg-[#d5e2ef] overflow-hidden"><span className="block h-full rounded-full" style={{ width: v + '%', background: 'currentColor' }} /></span></span> })}</div>
      </button>
      <div className="flex flex-col items-end gap-2">
        <div className="bg-blue text-white rounded-[18px] px-3 py-1.5 text-right shadow-[0_4px_0_#0d1f4a33]"><div className="head font-bold text-[20px] tabular-nums pt-1">{h % 12 || 12}:{mm} {h < 12 ? 'am' : 'pm'}</div><div className="text-[13px] leading-tight">{DAYS[l.day % 7]}, {MONTHS[l.month % 12]} {calYear(l)}</div><div className="head font-bold text-kaya text-[18px] tabular-nums pt-0.5">{money(Math.floor(l.cash * 100) / 100)}</div></div>
        <div className="flex bg-white/95 rounded-full p-1 text-blue">{([[0, 'pause', 'Pause time'], [1, 'play', 'Normal speed'], [4, 'fast', 'Fast time']] as const).map(([v, n, t]) => <button key={v} aria-label={t} aria-pressed={s.speed === v} onClick={() => useGame.setState({ speed: v })} className={`w-10 h-10 grid place-items-center rounded-full ${s.speed === v ? 'bg-kaya' : ''}`}><Icon n={n} s={18} /></button>)}</div>
      </div>
    </div>
    {l.drill ? <DrillPanel /> : tip && !s.deco && <button onClick={() => tip.nav && useGame.setState({ nav: tip.nav })} className="mt-2 max-w-[250px] text-left bg-[#fff6d2] rounded-[14px] px-3 py-1.5 text-[14px] leading-snug font-bold">{tip.text}</button>}
    <div className="absolute left-1/2 -translate-x-1/2 top-[38%] flex flex-col items-center gap-2 w-[88%] max-w-sm" aria-live="polite">{s.toasts.map(t => <div key={t.id} className="pop bg-ink text-white rounded-full px-4 py-2 text-[15px] font-bold text-center">{t.text}</div>)}</div>
    {s.deco ? <div className="absolute bottom-4 inset-x-3 flex flex-wrap justify-center gap-2"><p className="w-full text-center"><span className="bg-white rounded-full px-3 py-1 text-[14px] font-bold">Tap the floor to move it</span></p><button className="btn pale" onClick={() => useGame.setState({ deco: { ...s.deco!, rot: (s.deco!.rot + 1) % 4 } })}>Turn</button><button className="btn blue" onClick={storeDeco}>{s.deco.from ? 'Put away' : 'Cancel'}</button><button className="btn" disabled={!decoValid(s.deco, homeSpace(l)!)} onClick={placeDeco}>Place here</button></div> : <>
      <div className="absolute right-3 bottom-[calc(14px+env(safe-area-inset-bottom))] flex flex-col items-end gap-3">
        {s.car && !l.drill && <button className="btn pale sm" onClick={() => open({ t: 'drive' })}>Drive somewhere else</button>}<div className="flex gap-2.5">{!l.drill && (s.car ? <Round n="x" label="Park" onClick={getOut} /> : l.vehicles.some(v => l.licence[vehicleType(v.type).cls] || l.mode === 'sandbox') && ['town', 'lot', 'city'].includes(l.scene) && <Round n="car" label="Get in your vehicle" onClick={() => getIn(l.vehicles.find(v => l.licence[vehicleType(v.type).cls] || l.mode === 'sandbox')!.type)} />)}<Round n="cam" label="Switch camera" onClick={() => useGame.setState({ cam: s.cam === 'iso' ? 'third' : 'iso' })} /><Round n="bag" label="Open bag" onClick={() => open({ t: 'bag' })} /><Round n="phone" label="Open phone" big onClick={() => open({ t: 'phone' })} /></div>
        {!!homeSpace(l)?.placed.length && <button className="btn pale sm" aria-pressed={arrange} onClick={() => setArrange(!arrange)}>{arrange ? 'Tap a piece to move it' : 'Rearrange'}</button>}
        {s.near ? <button className="btn max-w-[230px] min-h-[54px] !text-[18px]" onClick={act}>{s.near.label}{!coarse && <span className="ml-2 opacity-60 text-[14px]">E</span>}</button> : <div className="h-[54px]" />}
      </div>
      {!l.drill && kmh}{!coarse && !s.car && <p className="absolute left-3 bottom-3 bg-white/90 rounded-full px-3 py-1 text-[13px] font-bold">WASD to walk, drag to look, E to use</p>}
      {coarse && !stick && <div className="absolute left-7 bottom-10 w-[104px] h-[104px] rounded-full border-4 border-white/60 grid place-items-center"><div className="w-11 h-11 rounded-full bg-white/60" /></div>}
      {stick && <div className="absolute w-[104px] h-[104px] rounded-full border-4 border-white/80 bg-white/15" style={{ left: stick.x - 52, top: stick.y - 52 }}><div className="absolute w-12 h-12 rounded-full bg-white" style={{ left: 24 + stick.dx * 40, top: 24 + stick.dy * 40 }} /></div>}
    </>}
  </div>
}
