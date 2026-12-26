/** National Service rules: who serves, how a term unfolds, and what follows. Pure functions over Life. */
import { newFun, rollDay } from './fun'
import { checkGuide, newGuide } from './guide'
import { BRANCHES, FIT_TEXT, PROGRAMME, SERVICE, VOCATIONS, type Fit } from '../config/service'
import { INTERESTS } from '../config/family'
import { newLove } from './love'
import { newEcon, newLicence } from './wealth'
import type { Life, Service } from './types'
import { makePerson } from './family'
import { blocked, book, isWeekend, say, years } from './sim'
import { clamp, pick, range, type Rand } from './rng'
export const newService = (): Service => ({ phase: 'none', fit: null, branch: 'army', voc: null, left: 0, total: 0, rank: 0, score: 50, trained: false, off: false, leave: 0, hurt: 0, volunteer: false, cycles: 0, nextIct: 0, ict: false, fitTestAge: -1, best: 0, held: null })
/** Brings a life saved by an older version up to date. */
export function upgrade(l: Life): Life {
  const n = structuredClone(l)
  n.status ??= 'citizen'; n.cover ??= { health: false, life: false }; n.card ??= null; n.loan ??= null; n.budget ??= 0; n.drill ??= null; n.homes ??= []; n.homeId ??= 'family'; n.at ??= ''; n.level ??= 0; n.bto ??= null; n.btoTries ??= 0; n.biz ??= []; n.econ ??= newEcon(); n.invest ??= {}; n.vehicles ??= []; n.licence ??= newLicence(); n.pass ??= false; n.love ??= newLove(); n.wedding ??= null; n.pregnancy ??= null; n.trying ??= false; n.adoption ??= null; n.familyLeave ??= 0; n.helper ??= false; n.meals ??= 'mix'; n.chores ??= {}; n.along ??= true; n.support ??= 0; n.selves ??= {}; n.dated ??= []; n.will ??= null; n.payFrom ??= 65; n.downsize ??= null; n.bucket ??= []; n.album ??= []; n.trip ??= null; n.feats ??= []; n.heirlooms ??= n.heirloom ? [{ id: 'mug', from: n.ancestors[n.ancestors.length - 1]?.name ?? 'the family' }] : []; n.fun ??= newFun(); n.goods ??= {}; n.bought ??= {}; n.marketRep ??= 0; n.marketDay ??= -1; n.visited ??= []; n.door ??= null; rollDay(n); if (n.scene === 'trip' && !n.trip) { n.scene = 'home'; n.pos = [1.5, 1.5] }
  for (const p of [n.me, ...n.people]) if (!p.interests) { const h = p.id.charCodeAt(0) + p.id.length * 7; p.interests = [INTERESTS[h % 8], INTERESTS[(h + 3) % 8]]; p.likes = p.sex === 'male' ? 'women' : 'men' }
  if (!n.ns) { n.ns = newService(); if (years(n.me.ageM) >= 21) n.ns.phase = isLiable(n) ? 'done' : 'none'; if (n.ns.phase === 'done') n.ns.cycles = SERVICE.recall.cycles }
  if (['own', 'lot'].includes(n.scene) && !n.homes.some(h => h.id === n.at)) { n.scene = 'home'; n.pos = [1.5, 1.5]; n.level = 0 }
  n.queue = n.queue.filter(q => q.title !== 'National Service'); n.guide ??= newGuide(); checkGuide(n, true); return n
}
export const isLiable = (l: Life) => l.me.sex === SERVICE.liableSex && SERVICE.liableStatus.includes(l.status)
export const mustServeFirst = (l: Life) => l.ns.phase === 'serving' || (isLiable(l) && l.ns.phase !== 'done' && l.ns.phase !== 'exempt' && l.me.ageM >= SERVICE.enlistAgeM)
export const rankName = (l: Life) => BRANCHES[l.ns.branch].ranks[l.ns.rank]
export const vocation = (l: Life) => VOCATIONS.find(v => v.id === l.ns.voc)
export const campDay = (l: Life) => l.ns.ict || (l.ns.phase === 'serving' && !isWeekend(l) && !l.ns.off)
export const inBasic = (l: Life) => l.ns.phase === 'serving' && !l.ns.voc
export function todaysTraining(l: Life): { id: string; name: string } {
  if (l.ns.hurt > 0) return { id: 'aid', name: 'Light duty: first aid class' }
  const p = PROGRAMME[l.day % 7 % 5], v = vocation(l); if (!v) return p
  return l.day % 7 === 2 ? PROGRAMME[0] : { id: v.mini, name: v.name + ' training' }
}
export function assess(l: Life, test: number): Fit {
  const s = l.skills.fitness * 0.5 + l.needs.health * 0.4 + test * 30, f: Fit = l.needs.health < 32 ? 'E' : s >= 68 ? 'A' : s >= 50 ? 'B' : 'C'; l.ns.fit = f
  say(l, `Service medical: ${FIT_TEXT[f]}`); return f
}
const exempt = (l: Life) => { l.ns.phase = 'exempt'; l.queue.push({ kind: 'notice', title: 'Exempt from service', text: 'The medical board has exempted you from National Service on health grounds. Look after yourself, and carry on with your plans.' }) }
export function volunteer(l: Life) { l.ns.volunteer = true; l.ns.phase = 'letter'; if (!l.ns.fit) assess(l, 0.6); if (l.ns.fit === 'E') { l.ns.phase = 'none'; l.ns.volunteer = false; l.queue.push({ kind: 'notice', title: 'Not this time', text: 'The medical team asks you to recover your health before you volunteer. You can apply again.' }); return } callUp(l) }
function callUp(l: Life) { l.queue.push({ kind: 'enlist', title: l.ns.volunteer ? 'Volunteer intake' : 'Enlistment day', text: `${l.ns.volunteer ? 'You have been accepted as a volunteer' : 'Your enlistment notice has arrived'}. You are ${FIT_TEXT[l.ns.fit!]}, and will serve ${l.ns.volunteer ? SERVICE.volunteerMonths : SERVICE.termMonths} months. Your family is coming along to the jetty. Which branch would you like?` }) }
export function enlist(l: Life, r: Rand) {
  const s = l.ns; Object.assign(s, { phase: 'serving', voc: null, rank: 0, score: 50, trained: false, off: false, hurt: 0, leave: SERVICE.annualLeave, held: l.job }); s.total = s.left = s.volunteer ? SERVICE.volunteerMonths : SERVICE.termMonths; l.job = null; l.delivery = null
  l.day += (7 - (l.day % 7)) % 7; l.minute = 8 * 60
  for (const sex of (s.volunteer ? ['female', 'male', 'female', 'male'] : ['male', 'male', 'male', 'male']) as ('male' | 'female')[]) { const p = makePerson(r, 'mixed', 'friend', l.me.ageM + range(r, -5, 14), sex, { bond: 22, job: 'bunkmate', unit: true }); p.look.top = BRANCHES[s.branch].color; p.look.bottom = '#3b4434'; l.people.push(p) }
  l.people = l.people.filter(p => p.job !== 'instructor'); const i = makePerson(r, 'mixed', 'neighbour', 38 * 12, r() < 0.3 ? 'female' : 'male', { bond: 15, job: 'instructor' }); i.look.top = '#2c3a2a'; i.look.bottom = '#2c3a2a'; l.people.push(i)
  say(l, `${s.volunteer ? 'Volunteered with' : 'Enlisted in'} the ${BRANCHES[s.branch].name}`)
  l.queue.push({ kind: 'notice', title: 'Welcome to Pulau Rintis', text: `This island is home on weekdays. Report to the training board each day, eat at the cookhouse and sleep in your bunk. You go home for weekends, and the On Duty app has your leave and timetable.` })
}
export const postings = (l: Life) => VOCATIONS.filter(v => v.branch === l.ns.branch)
export function post(l: Life, id: string) { l.ns.voc = id; l.ns.rank = Math.max(1, l.ns.rank); say(l, `Posted as ${vocation(l)!.name.toLowerCase()}`) }
/** Records a finished training day. */
export function trainingDone(l: Life, score: number, kind: string, r: Rand) {
  const s = l.ns, N = l.needs, hard = kind === 'course' || kind === 'nav', v = vocation(l); s.trained = true; s.score = clamp(s.score + (score - 0.35) * 18); s.best = Math.max(s.best, Math.round(score * 100))
  const tired = N.energy < 35
  N.energy = clamp(N.energy - (hard ? 28 : 18)); N.hunger = clamp(N.hunger - 20); N.hygiene = clamp(N.hygiene - (hard ? 40 : 15)); N.stress = clamp(N.stress + 5)
  l.skills.fitness = clamp(l.skills.fitness + (hard ? 3 : 1)); if (kind === 'aid' || kind === 'team') l.skills.social = clamp(l.skills.social + 1.5); if (v) l.skills[v.skill] = clamp(l.skills[v.skill] + 1.5)
  l.people.forEach(p => { if (p.unit) p.bond = clamp(p.bond + 4) }); l.minute = Math.max(l.minute, 16 * 60 + 30)
  if (s.ict) { s.cycles++; book(l, 'Reservist make-up pay', SERVICE.recall.makeUpPay); say(l, `Completed reservist training ${s.cycles} of ${SERVICE.recall.cycles}`) }
  else if (kind === 'course' && s.hurt === 0 && r() < (tired ? 0.35 : l.skills.fitness < 15 ? 0.12 : 0.03)) { s.hurt = 3; N.health = clamp(N.health - 12); l.queue.push({ kind: 'notice', title: 'Twisted ankle', text: 'You landed badly on the last obstacle. The medic wraps it up and puts you on light duty. Visit the medical centre to heal faster.' }) }
}
export function finishTerm(l: Life, r: Rand) {
  const s = l.ns; s.phase = 'done'; s.left = 0; s.hurt = 0; s.off = false; s.nextIct = l.me.ageM + SERVICE.recall.everyMonths; if (s.volunteer) s.cycles = SERVICE.recall.cycles
  if (!s.volunteer) book(l, 'Service completion award', SERVICE.completionAward)
  if (s.held) { l.job = { ...s.held, workedToday: false, partTime: false }; s.held = null }
  for (const p of l.people) if (p.unit) { p.job = pick(r, ['engineer', 'chef', 'designer', 'nurse', 'technician', 'student']); p.look.top = pick(r, ['#ff6b57', '#ffd23f', '#3f8efc', '#8a6df0']) }
  l.queue.push({ kind: 'ord', title: s.volunteer ? 'Service complete' : 'Operationally ready!', text: `The parade square roars and caps fly. You finish as ${rankName(l)}, ${vocation(l)?.name.toLowerCase() ?? 'general duties'}, ${(n => n ? `with ${n} close friend${n > 1 ? 's' : ''} from your bunk` : 'and your bunkmates promise to keep in touch')(l.people.filter(p => p.unit && p.bond > 45).length)}.${l.job ? ' Your old job has kept your place.' : ''}` })
  say(l, `Completed service as ${rankName(l)}`)
}
/** Called once for each month that passes with ageing on. */
export function serviceMonth(l: Life, r: Rand, auto: boolean) {
  const s = l.ns, R = SERVICE.recall
  if (isLiable(l) && s.phase === 'none' && l.me.ageM >= SERVICE.letterAgeM) { s.phase = 'letter'; l.queue.push({ kind: 'notice', title: 'A letter from the service office', text: `You are due for National Service at 18. Please go for your medical check at Rintis Polyclinic. If you are at ITE, poly or JC, you will finish your course first.` }) }
  if (s.phase === 'letter' && !s.volunteer && l.me.ageM >= SERVICE.enlistAgeM && !blocked(l)) {
    const studying = ['ite', 'poly', 'jc', 'secondary'].includes(l.school.stage)
    if (!studying || l.me.ageM >= SERVICE.latestAgeM) { if (!s.fit) assess(l, 0.6); if (s.fit === 'E') exempt(l); else callUp(l) }
  }
  if (s.phase === 'serving') {
    if (s.hurt > 0) s.hurt--
    s.left = Math.max(0, s.left - 1); if (auto) { s.score = clamp(s.score + (62 - s.score) * 0.12); l.skills.fitness = clamp(l.skills.fitness + 0.8) }
    const gone = s.total - s.left, lead = s.score >= 72
    const rank = gone >= s.total * 0.75 && lead && s.score >= 85 ? 4 : gone >= s.total * 0.6 && lead ? 3 : gone >= s.total * 0.45 && s.score >= 50 ? 2 : s.voc ? 1 : 0
    if (rank > s.rank && s.voc) { s.rank = rank; if (rank > 1) { l.queue.push({ kind: 'job', title: `Promoted to ${rankName(l)}`, text: `Your allowance rises to $${SERVICE.allowance[rank].toLocaleString()} a month.` }); say(l, `Promoted to ${rankName(l)}`) } }
    if (!s.voc && gone >= Math.min(SERVICE.basicMonths, s.total / 2) && !l.queue.some(q => q.kind === 'vocation')) l.queue.push({ kind: 'vocation', title: 'Basic training complete', text: `You march the last stretch as the sun comes up. Your training score is ${Math.round(s.score)}. These postings are open in the ${BRANCHES[s.branch].name}.` })
    else if (s.left === 0) finishTerm(l, r)
  }
  if (s.phase === 'done' && !s.volunteer && isLiable(l) && s.cycles < R.cycles && years(l.me.ageM) < R.untilAge && l.me.ageM >= s.nextIct && !s.ict) { s.nextIct = l.me.ageM + R.everyMonths; if (auto) { s.cycles++; book(l, 'Reservist make-up pay', R.makeUpPay) } else l.queue.push({ kind: 'ict', title: 'Reservist call-up', text: `Your unit is meeting on Pulau Rintis for in-camp training ${s.cycles + 1} of ${R.cycles}. It takes a day of play, and your employer gives you the time off.` }) }
}
