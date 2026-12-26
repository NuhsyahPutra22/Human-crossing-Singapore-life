/** The full list of guided tasks, chapter by chapter. */
import { GUIDE, GUIDE_STARS } from '../config/guide'
import { currentTask, stateOf } from '../game/guide'
import { mut, useGame } from '../game/store'
import { Icon } from './bits'
import { howTo } from './Hud'
export function Tasks() {
  const l = useGame(s => s.life!), now = currentTask(l), off = l.guide.off
  return <><p>Live one whole life, then pass it on to your family. These tasks teach you how, and each one pays {GUIDE_STARS} stars.</p>
    {now && <div className="rounded-2xl bg-kaya p-3"><span className="text-[14px] font-bold">Do this now</span><b className="head block text-[22px] leading-tight">{now.text}</b><p className="text-[15px] mt-1">{howTo(now.how)}</p>{now.nav && <p className="text-[15px]">The yellow beam shows you where.</p>}{now.app && <button className="btn sm mt-2" onClick={() => useGame.setState({ modal: { t: "phone", app: now.app } })}>Open it</button>}</div>}
    {GUIDE.map(c => { const done = c.steps.filter(s => stateOf(l, s) === 'done').length, here = now?.chapter.id === c.id; return <details key={c.id} open={here}><summary className="head font-bold text-[19px] py-2 cursor-pointer">{c.name}<span className="font-normal text-[15px] text-mute"> {done} of {c.steps.length}</span></summary><ol className="flex flex-col gap-1.5">{c.steps.map(s => { const st = stateOf(l, s); return <li key={s.id} className="row !py-2" style={{ background: st === 'done' ? '#d7f3e2' : st === 'now' ? '#ffd23f' : undefined }}><span className="grid place-items-center w-7 h-7 rounded-full shrink-0" style={{ background: st === 'done' ? '#1d8a5a' : '#fff', color: '#fff' }}>{st === 'done' && <Icon n="tick" s={18} />}</span><span className="flex-1 font-bold">{s.text}{st === 'passed' && <span className="block text-[14px] font-normal">You have outgrown this one</span>}{st === 'later' && l.me.ageM < s.from && <span className="block text-[14px] font-normal">From {s.from < 12 ? `${s.from} months` : `age ${s.from / 12}`}</span>}</span></li> })}</ol></details> })}
    <button className="row font-bold" onClick={() => mut(x => { x.guide.off = !x.guide.off })}>Guided tasks: {off ? 'off' : 'on'}</button></>
}
