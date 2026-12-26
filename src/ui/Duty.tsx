/** On Duty: the in-game National Service app, plus the compass and timer shown during outdoor training. */
import { useEffect, useState } from 'react'
import { BRANCHES, FIT_TEXT, PROGRAMME, SERVICE } from '../config/service'
import { DAYS, isStudent, years } from '../game/sim'
import { campDay, isLiable, rankName, vocation } from '../game/service'
import { applyVolunteer, campLeave, endDrill, startMini, useGame } from '../game/store'
import { CAMP } from '../world/camp'
import { STOPS, TRACK } from '../world/city'
import { live } from '../game/live'
import { Bar, Icon, money } from './bits'
const Stat = ({ a, b }: { a: string; b: string }) => <div className="flex justify-between gap-3 py-1.5 border-b border-sky"><span className="text-mute">{a}</span><b className="text-right">{b}</b></div>
export function Duty() {
  const l = useGame(s => s.life!), s = l.ns, y = years(l.me.ageM), B = BRANCHES[s.branch], v = vocation(l), R = SERVICE.recall, on = s.phase === 'serving'
  const head = { none: isLiable(l) ? 'Service begins at 18' : 'No service obligation', letter: s.fit ? 'Waiting for enlistment' : 'Medical check due', serving: `${rankName(l)}, ${B.name}`, done: s.volunteer ? 'Volunteer service completed' : 'Operationally ready', exempt: 'Exempt' }[s.phase]
  return <><div className="rounded-2xl p-3 text-white" style={{ background: on || s.phase === 'done' ? B.color : '#1d3f94' }}><b className="head text-[23px]">{head}</b><p>{on ? `${v?.name ?? 'Basic training'}. ${s.left} of ${s.total} months left.` : s.phase === 'none' ? (isLiable(l) ? 'Your medical letter comes at 17 and a half. ITE, poly and JC students finish their course first.' : `As a ${l.me.sex === 'female' ? 'woman' : 'foreigner'} you are not required to serve. You may volunteer from 18.`) : s.fit ? `Medical result ${s.fit}: ${FIT_TEXT[s.fit]}.` : s.phase === 'letter' ? 'Visit Rintis Polyclinic for your check.' : ''}</p>{on && <div className="mt-2"><Bar v={(1 - s.left / s.total) * 100} c="#ffd23f" h={10} /></div>}</div>
    {on && <><div><Stat a="Training score" b={String(Math.round(s.score))} /><Stat a="Monthly allowance" b={money(SERVICE.allowance[s.rank])} /><Stat a="Leave left" b={`${s.leave} days`} /><Stat a="Condition" b={s.hurt ? `Light duty, ${s.hurt} months` : 'Fit for training'} /></div>
      <h3 className="text-[19px] font-bold">This week</h3><div className="flex flex-col gap-1">{DAYS.map((d, i) => <div key={d} className="flex gap-3 rounded-xl px-3 py-1.5" style={{ background: l.day % 7 === i ? '#ffd23f' : '#eef6fd' }}><b className="w-10">{d}</b><span>{i > 4 ? 'Home' : (v && i !== 2 ? `${v.name} training` : PROGRAMME[v ? 0 : i].name) + (i === 0 ? ', book in' : i === 4 ? ', then book out' : '')}</span></div>)}</div>
      <button className="btn" disabled={!campDay(l) || s.leave < 1 || s.trained} onClick={campLeave}>Take today as leave</button></>}
    {s.phase === 'done' && !s.volunteer && isLiable(l) && <div><Stat a="Finished as" b={`${rankName(l)}, ${v?.name ?? 'general duties'}`} /><Stat a="Reservist cycles" b={`${s.cycles} of ${R.cycles}`} /><Stat a="Next call-up" b={s.cycles >= R.cycles || y >= R.untilAge ? 'None, all done' : `Around age ${Math.max(y, years(s.nextIct))}`} /></div>}
    {(s.phase === 'done' || on) && y < R.untilAge && <button className="btn blue" disabled={s.fitTestAge === y || s.hurt > 0} onClick={() => startMini({ kind: 'timing', title: 'Annual fitness test', hint: 'Push-ups, sit-ups, then the run', ctx: 'fittest', rounds: 7, cta: 'Go' })}>{s.fitTestAge === y ? 'Fitness test done this year' : 'Take the yearly fitness test'}</button>}
    {!isLiable(l) && (s.phase === 'none') && <button className="btn" disabled={y < 18 || y > 45 || isStudent(l)} onClick={applyVolunteer}>{y < 18 ? 'Volunteer from age 18' : y > 45 ? 'Volunteering closes at 45' : isStudent(l) ? 'Finish your course first' : `Volunteer for ${SERVICE.volunteerMonths} months`}</button>}
    <p className="text-[13px] text-mute">A fictional service with invented places and simplified rules. It is not official guidance.</p></>
}
export function DrillPanel() {
  const d = useGame(s => s.life!.drill)!, [, tick] = useState(0); useEffect(() => { const t = setInterval(() => tick(v => v + 1), 120); return () => clearInterval(t) }, [])
  const drive = d.kind === 'drive', stop = drive && STOPS.includes(d.targets[d.done]), t = CAMP[d.targets[d.done]] ?? TRACK[d.targets[d.done]], dx = t[0] - live.x, dz = t[1] - live.z, deg = (x: number, z: number) => (Math.round(Math.atan2(x, -z) * 180 / Math.PI) + 360) % 360, me = deg(Math.sin(live.ry), Math.cos(live.ry)), to = deg(dx, dz), f = (n: number) => String(n).padStart(3, '0') + '°', off = Math.abs(((to - me + 540) % 360) - 180)
  return <div className="absolute top-[182px] left-1/2 -translate-x-1/2 bg-white rounded-[20px] px-4 py-2.5 flex items-center gap-4 shadow-[0_4px_0_#0d1f4a33] whitespace-nowrap">
    {d.kind === 'nav' && <svg width="62" height="62" viewBox="-32 -32 64 64" aria-hidden="true"><circle r="30" fill="#d9ecfb" stroke="#1d3f94" strokeWidth="3" /><g transform={`rotate(${-me})`}><path d="M0 -25 L6 0 L-6 0z" fill="#ff6b57" /><path d="M0 25 L6 0 L-6 0z" fill="#fff" /><text y="-14" textAnchor="middle" fontSize="9" fontWeight="800" fill="#14294f">N</text></g><path d="M0 -31 L5 -22 L-5 -22z" fill="#14294f" /></svg>}
    <div className="leading-tight">{d.kind === 'nav' ? <><b className="head text-[20px] block">Go {f(to)}, {Math.round(Math.hypot(dx, dz))} m</b><span style={{ color: off < 12 ? '#176b47' : undefined }}>Facing {f(me)}{off < 12 ? ', on course' : ''}</span></> : <b className="head text-[26px] tabular-nums">{drive ? `${Math.round(Math.abs(live.speed) * 3.6)} km/h` : `${live.drillT.toFixed(1)} s`}</b>}<span className="block text-[14px] text-mute">{stop ? <b className="text-[#c9291a]">Stop fully here, </b> : null}{d.kind === 'nav' ? 'Post ' : stop ? '' : 'Checkpoint '}{d.done + 1} of {d.targets.length}{drive ? `, ${d.bumps ?? 0} bump${d.bumps === 1 ? '' : 's'}` : ''}</span></div>
    <button aria-label="Stop this training" className="w-11 h-11 grid place-items-center" onClick={() => endDrill(0.2)}><Icon n="x" /></button></div>
}
