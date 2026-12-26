import { useEffect, useState } from 'react'
import { BRANCHES, FIT_TEXT, type BranchId } from '../config/service'
import { mustServeFirst, postings, rankName, vocation } from '../game/service'
import { Ballot, Keys } from './Housing'
import { AdoptCard, BirthCard, EnrolCard, KidBirthday, WeddingCard } from './Family'
import { FAMILY_EVENTS } from '../config/family'
import { NARRATOR, hush, speak, voice } from '../game/voice'
import { LIFE_EVENTS, JOBS } from '../config/content'
import { POLICY, type CourseId } from '../config/policy'
import { calYear, courseOffer, fullName, netWorth, years } from '../game/sim'
import { heirsOf } from '../game/family'
import { chooseFamilyEvent, answerRecall, chooseEvent, goHome, reportForEnlistment, takePosting, continueAs, joinCourse, nextCard, startExam, toTitle, useGame } from '../game/store'
import { money } from './bits'
const BITS = Array.from({ length: 26 }, (_, i) => ({ left: (i * 37) % 100 + '%', animationDelay: -(i * 0.31) + 's', background: ['#ff6b57', '#ffd23f', '#1d3f94', '#4cc38a', '#f29ac0'][i % 5] }))
const QN: Record<string, string> = { sec: 'Secondary certificate', ite: 'Institute of Skills', poly: 'Polytechnic diploma', jc: 'Junior college', uni: 'University degree', cert: 'Professional certificate' }
export const qualNames = (q: string[]) => q.map(x => QN[x]).join(', ')
export function Courses() {
  const l = useGame(s => s.life!)
  return <>{(Object.keys(POLICY.education.courses) as CourseId[]).map(id => { const c = POLICY.education.courses[id], o = courseOffer(l, id); if (l.school.quals.includes(c.grants as any)) return null; return <button key={id} className="row" disabled={!o.ok} onClick={() => joinCourse(id)}><span className="flex-1"><b className="head block text-[18px]">{c.name}</b><span className="text-[14px]">{c.years} year{c.years > 1 ? 's' : ''}, {o.scholarship ? 'full scholarship' : o.fee ? `${money(o.fee)} after bursary` : 'fully covered'}{!o.ok && (o.open ? `. Needs ${o.need} points, or age 25` : l.school.stage !== 'none' ? '. Finish your current course first' : mustServeFirst(l) ? '. Opens after your service' : `. Needs ${c.needs.map(n => QN[n].toLowerCase()).join(' or ')}`)}</span></span>{o.ok && <b className="head text-blue">Enrol</b>}</button> })}</>
}
function Final() {
  const l = useGame(s => s.life!), heirs = heirsOf(l), y = years(l.me.ageM), avg = Math.round(l.happinessSum / Math.max(1, l.happinessN)), kids = l.people.filter(p => p.line === 'family' && ['niece', 'nephew'].includes(p.rel)).length
  const best = l.people.filter(p => p.bond > 50).length
  const rows: [string, string][] = [['Education', qualNames(l.school.quals) || 'Learned from life'], ['Work', l.job ? JOBS.find(j => j.id === l.job!.id)!.name : l.retired ? 'Happily retired' : 'Community member'], ...(l.ns.phase === 'done' ? [['Service', `${rankName(l)}, ${vocation(l)?.name.toLowerCase() ?? 'general duties'}`] as [string, string]] : []), ['Businesses', l.biz.map(b => b.name).join(', ') || 'None'], ['Homes owned', l.homes.filter(h => !h.rented).map(h => h.name).join(', ') || 'The family flat'], ['Lifetime earnings', money(l.lifetimeEarnings)], ['Final net worth', money(netWorth(l))], ['Close bonds', String(best)], ['Married', l.people.find(p => ['wife', 'husband'].includes(p.rel))?.given ?? 'Stayed single'], ['Children', l.people.filter(p => ['son', 'daughter'].includes(p.rel)).map(p => p.given).join(', ') || 'None'], ['Grandchildren', String(l.people.filter(p => ['grandson', 'granddaughter'].includes(p.rel)).length)], ['Nieces and nephews', String(kids)], ['Community spirit', `${Math.round(l.community)} good deeds`], ['Average happiness', `${avg} out of 100`]]
  return <><p className="text-[17px]">{l.queue[0].text}</p><p className="head text-[22px] font-bold text-blue">{calYear(l) - y} to {calYear(l)}</p><dl className="grid grid-cols-1 gap-0">{rows.map(([a, b]) => <div key={a} className="flex justify-between gap-4 py-1.5 border-b border-sky"><dt className="text-mute">{a}</dt><dd className="font-bold text-right">{b}</dd></div>)}</dl>
    <details><summary className="font-bold py-2 cursor-pointer">Moments to remember</summary><ul className="text-[15px] flex flex-col gap-1">{l.log.slice(-40).map((g, i) => <li key={i}><b>{years(g.ageM)}</b> {g.text}</li>)}</ul></details>
    <h3 className="text-[20px] font-bold">Carry the family on as</h3>{heirs.slice(0, 5).map(h => <button key={h.id} className="row" onClick={() => continueAs(h.id)}><span className="flex-1"><b className="head text-[18px]">{fullName(l, h)}</b><span className="block text-[14px]">Your {h.rel}, age {years(h.ageM)}</span></span><b className="head text-blue">Continue</b></button>)}{!heirs.length && <p>No relatives are left to continue this family. You can start a new life from the title screen.</p>}<button className="btn blue" onClick={toTitle}>Back to the title screen</button></>
}
export function Card() {
  const l = useGame(s => s.life!), q = l.queue[0], [res, setRes] = useState<string | null>(null), happy = ['birthday', 'stage', 'graduate', 'job', 'ord', 'wedding', 'birth', 'adopt', 'kidbday'].includes(q.kind)
  const ev = q.kind === 'event' ? LIFE_EVENTS.find(e => e.id === q.data)   : null, fam = q.kind === 'family' ? FAMILY_EVENTS.find(e => e.id === q.data!.split('|')[0]) : null
  useEffect(() => { if (voice.cards) speak(res ?? `${q.title}. ${q.text}`, NARRATOR); return hush }, [q.title, q.text, res])
  return <div className="absolute inset-0 z-30 grid place-items-center p-4 bg-[#0d1f4a]/45 overflow-hidden">{happy && BITS.map((b, i) => <i key={i} className="bit" style={b} />)}
    <section role="dialog" aria-label={q.title} key={q.title} className="pop scroll relative w-full max-w-[420px] max-h-[92%] bg-white rounded-[26px] flex flex-col"><h2 className="text-[29px] font-extrabold px-5 pt-6 pb-4 bg-kaya">{q.title}</h2><div className="p-5 flex flex-col gap-3">
      {q.kind === 'final' ? <Final /> : (ev || fam) ? (res ? <><p className="text-[18px]">{res}</p><button className="btn" onClick={() => { setRes(null); nextCard() }}>Carry on</button></> : <><p className="text-[18px]">{q.text}</p>{(ev ?? fam)!.choices.map((c, i) => <button key={i} className="btn pale !text-left" onClick={() => setRes(ev ? chooseEvent(i) : chooseFamilyEvent(i))}>{c.text}</button>)}</>)
        : <><p className="text-[18px] leading-snug">{q.text}</p>{q.kind === 'psle' || q.kind === 'secexam' ? <button className="btn" onClick={() => startExam(q.kind as 'psle')}>Sit the paper</button> : q.kind === 'wedding' ? <WeddingCard /> : q.kind === 'birth' ? <BirthCard l={l} /> : q.kind === 'adopt' ? <AdoptCard l={l} /> : q.kind === 'enrol' ? <EnrolCard /> : q.kind === 'kidbday' ? <KidBirthday l={l} /> : q.kind === 'ballot' ? <Ballot /> : q.kind === 'keys' ? <Keys /> : q.kind === 'enlist' ? <>{(Object.keys(BRANCHES) as BranchId[]).map(b => <button key={b} className="row" onClick={() => reportForEnlistment(b)}><i className="w-3 self-stretch rounded-full" style={{ background: BRANCHES[b].color }} /><span className="flex-1"><b className="head block text-[18px]">{BRANCHES[b].name}</b><span className="text-[14px]">{BRANCHES[b].note}</span></span><b className="head text-blue">Join</b></button>)}</>
          : q.kind === 'vocation' ? <>{postings(l).map(v => { const ok = v.fits.includes(l.ns.fit ?? 'B'); return <button key={v.id} className="row" disabled={!ok} onClick={() => takePosting(v.id)}><span className="flex-1"><b className="head block text-[18px]">{v.name}</b><span className="text-[14px]">{ok ? v.note : `Your medical result is ${l.ns.fit}: ${FIT_TEXT[l.ns.fit ?? 'B']}`}</span></span>{ok && <b className="head text-blue">Take it</b>}</button> })}</>
          : q.kind === 'ict' ? <><button className="btn" onClick={() => answerRecall(true)}>Report to camp</button><button className="btn blue" onClick={() => answerRecall(false)}>Ask to defer</button></>
          : q.kind === 'ord' ? <button className="btn" onClick={() => { nextCard(); goHome() }}>Throw your cap and go home</button>
          : q.kind === 'pathway' || q.kind === 'graduate' ? <><Courses /><button className="btn blue" onClick={nextCard}>{q.kind === 'pathway' ? 'Work or take a break first' : 'Maybe later'}</button></> : <button className="btn" onClick={nextCard}>{q.kind === 'loss' ? 'Remember them' : 'Carry on'}</button>}</>}
    </div></section></div>
}
