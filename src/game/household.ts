/** Children, parenting, chores and switching between household members. Pure functions over Life. */
import { BABY, CHORES, DREAMS, FAMILY_EVENTS, HOUSEHOLD as H, SCHOOL_PICKS, TALENTS } from '../config/family'
import { FINANCE } from '../config/finance'
import { JOBS, type Qual } from '../config/content'
import type { Kid, Life, Person } from './types'
import { applyFx, book, salary, say, years } from './sim'
import { makePerson, relationTo, randomLook } from './family'
import { newLove, partner } from './love'
import { newLicence } from './wealth'
import { newService } from './service'
import { payOut } from './property'
import { clamp, pick, range, type Rand } from './rng'
export const household = (l: Life) => l.people.filter(p => p.alive && p.hh)
export const myKids = (l: Life) => l.people.filter(p => p.kid && ['son', 'daughter'].includes(p.rel))
export const babies = (l: Life) => household(l).filter(p => p.kid && p.ageM < 36)
export const newKid = (r: Rand): Kid => ({ grade: 58 + r() * 14, joy: 72, talent: pick(r, TALENTS), fund: 0, school: '', care: { food: 80, clean: 85, rest: 80, cuddle: 80 }, jabs: 0 })
export function addChild(l: Life, r: Rand, o: { given: string; sex: 'female' | 'male'; ageM?: number; adopted?: boolean }) {
  const p = partner(l), k = makePerson(r, l.culture, 'son', o.ageM ?? 0, o.sex, { given: o.given, line: 'family', parent: l.me.id, hh: true, bond: o.adopted ? 45 : 70, kid: { ...newKid(r), adopted: o.adopted } })
  if (!o.adopted) k.look = { ...randomLook(r, l.culture, o.sex, p && r() < 0.5 ? p.look.skin : l.me.look.skin), hair: p && r() < 0.5 ? p.look.hair : l.me.look.hair }
  if (o.adopted) k.kid!.jabs = BABY.vaccines.filter(v => v <= k.ageM).length; k.rel = relationTo(l.me, k, l.people); l.people.push(k); return k
}
// ---------- having children ----------
export function tryBlock(l: Life): string | null { const p = partner(l); if (!p || l.love.stage !== 'married') return 'For married couples in this game. You can also adopt on your own'; if (l.pregnancy) return 'A baby is already on the way'; const mum = [l.me, p].find(x => x.sex === 'female'), dad = [l.me, p].some(x => x.sex === 'male'); if (!mum || !dad) return 'Adoption is open to you'; if (years(mum.ageM) >= BABY.tryMaxAge) return 'Adoption is open to you'; if (l.love.trust < 40 || l.love.tension > 55) return `${p.given} would like things to feel steadier first`; return null }
export function adoptBlock(l: Life): string | null { const inc = (l.job ? salary(l) : 0) + (partner(l)?.hh ? partner(l)!.wage ?? 0 : 0); if (l.adoption !== null) return 'Your application is in progress'; if (years(l.me.ageM) < BABY.adoption.minAge) return `From age ${BABY.adoption.minAge}`; if (years(l.me.ageM) > 60) return 'Applications close at 60'; if (l.mode !== 'sandbox' && inc < BABY.adoption.minIncome && l.savings < 40000) return `Needs a household income of $${BABY.adoption.minIncome.toLocaleString()}`; return null }
export const isParentToBe = (l: Life) => l.pregnancy?.who === l.me.id
export function birth(l: Life, r: Rand, names: { given: string; sex: 'female' | 'male' }[]) {
  const mine = isParentToBe(l); payOut(l, 'Hospital delivery', Math.max(0, BABY.birthCost - Math.min(l.cpf.ma, 1800))); l.cpf.ma = Math.max(0, l.cpf.ma - 1800); for (const n of names) { addChild(l, r, n); say(l, `${n.given} was born`) }
  l.pregnancy = null; l.trying = false; l.familyLeave += mine ? BABY.leaveDays.birthParent : BABY.leaveDays.otherParent; l.needs.fun = 100; if (mine) l.needs.energy = 40; l.love.trust = clamp(l.love.trust + 6)
}
export function finishAdoption(l: Life, r: Rand, c: { given: string; sex: 'female' | 'male'; ageM: number }) { payOut(l, 'Adoption fees', BABY.adoption.cost); addChild(l, r, { ...c, adopted: true }); l.adoption = null; l.familyLeave += BABY.leaveDays.adoption; l.needs.fun = 100; say(l, `Welcomed ${c.given} into the family`) }
// ---------- caring ----------
export function careFor(l: Life, id: string, what: 'food' | 'clean' | 'rest' | 'cuddle', score: number) { const k = l.people.find(p => p.id === id)!, c = k.kid!.care; c[what] = clamp(c[what] + 45 + score * 55); k.bond = clamp(k.bond + 2 + score * 3); l.needs.energy = clamp(l.needs.energy - 5); l.needs.fun = clamp(l.needs.fun + 3); k.kid!.joy = clamp(k.kid!.joy + 2) }
export const fussy = (l: Life) => babies(l).find(b => Math.min(...Object.values(b.kid!.care)) < 32)
export const jabDue = (l: Life) => babies(l).find(b => BABY.vaccines[b.kid!.jabs] !== undefined && b.ageM >= BABY.vaccines[b.kid!.jabs])
export function careDecay(l: Life, min: number) { if (l.helper) return; const help = partner(l)?.hh ? 0.6 : 1; for (const b of babies(l)) { const c = b.kid!.care; c.food = clamp(c.food - 0.13 * min * help); c.clean = clamp(c.clean - 0.1 * min * help); c.rest = clamp(c.rest - 0.09 * min * help); c.cuddle = clamp(c.cuddle - 0.07 * min * help) } }
/** Shared running costs of everyone living with you, and what the other earners bring in. */
export function householdCosts(l: Life) { const soft = l.mode === 'cozy' ? 0.6 : l.mode === 'sandbox' ? 0 : 1, hh = household(l); if (!hh.length) return 0; let c = H.meals[l.meals].cost * (1 + hh.length * 0.45); for (const p of hh) c += p.ageM < 36 ? H.cost.baby : p.ageM < 84 ? H.cost.child + H.cost.preschool : p.ageM < 252 ? H.cost.child : p.wage ? 0 : H.cost.adult; if (l.helper) c += H.helper; return Math.round(c * soft) }
export const partnerPay = (l: Life) => Math.round(household(l).filter(p => p.wage && p.ageM >= 252 && p.ageM < 780).reduce((s, p) => s + p.wage! * (p.spouse === l.me.id || l.me.spouse === p.id || ['mother', 'father'].includes(p.rel) ? H.partnerShare : 0.2), 0))
export function choreLoad(l: Life) { const by: Record<string, number> = {}; for (const c of CHORES) { const id = l.chores[c.id]; if (id && (id === l.me.id || household(l).some(p => p.id === id))) by[id] = (by[id] ?? 0) + (c.id === 'cook' ? H.meals[l.meals].work : 1) } return by }
export const choresDone = (l: Life) => CHORES.filter(c => { const id = l.chores[c.id]; return id === l.me.id || household(l).some(p => p.id === id) }).length
/** End-of-day effects of chores, meals and baby care. */
export function householdDay(l: Life) {
  const hh = household(l); if (!hh.length) return; const load = choreLoad(l), M = H.meals[l.meals], undone = CHORES.length - choresDone(l), N = l.needs
  N.health = clamp(N.health + M.health); N.stress = clamp(N.stress + undone * 2.5 + (load[l.me.id] ?? 0) * 1.2); N.hygiene = clamp(N.hygiene - undone * 3); if (load[l.me.id]) N.energy = clamp(N.energy - load[l.me.id] * 4)
  const p = partner(l); if (p?.hh) { const gap = (load[p.id] ?? 0) - (load[l.me.id] ?? 0); l.love.tension = clamp(l.love.tension + (gap > 1 ? 4 : undone > 1 ? 3 : -2)); if (gap <= 1) l.love.trust = clamp(l.love.trust + 0.6) }
  for (const k of hh) if (k.kid && load[k.id] > (k.ageM < 156 ? 1 : 2)) { k.kid.joy = clamp(k.kid.joy - 4); k.bond = clamp(k.bond - 1) }
  if (!l.helper) for (const b of babies(l)) { const low = Math.min(...Object.values(b.kid!.care)); if (low < 20) { b.bond = clamp(b.bond - 4, 20); N.stress = clamp(N.stress + 8) } }
  for (const b of babies(l)) for (const k of ['food', 'clean', 'rest', 'cuddle'] as const) b.kid!.care[k] = Math.max(b.kid!.care[k], 55)
}
export function familyMonth(l: Life, r: Rand, auto: boolean) {
  const adult = years(l.me.ageM) >= 18
  if (l.trying && !l.pregnancy && !tryBlock(l) && r() < BABY.monthlyChance) { const p = partner(l)!, who = l.me.sex === 'female' ? l.me : p; l.pregnancy = { who: who.id, months: 0, checks: 0, due: false }; l.queue.push({ kind: 'notice', title: 'You are having a baby', text: `Two lines! ${who.id === l.me.id ? 'You are' : `${who.given} is`} pregnant. Go for check-ups together at the polyclinic, and start arguing about names.` }); say(l, 'Expecting a baby') }
  else if (l.pregnancy) { const g = l.pregnancy; g.months++; if (BABY.checkups.includes(g.months)) { if (auto) g.checks++; else g.due = true } if (g.months >= BABY.months && !l.queue.some(q => q.kind === 'birth')) l.queue.push({ kind: 'birth', title: 'The baby is coming', text: 'The bag is by the door and the taxi is downstairs. A few hours later, a tiny voice fills the ward.', data: r() < BABY.twins ? 'twins' : 'one' }) }
  if (l.adoption !== null && --l.adoption <= 0 && !l.queue.some(q => q.kind === 'adopt')) { l.adoption = 0; l.queue.push({ kind: 'adopt', title: 'A child is waiting to meet you', text: 'The agency calls. Three children need a family, and you are approved.', data: String(Math.floor(r() * 1e9)) }) }
  for (const k of l.people) { if (!k.alive || !k.kid || k.kid.left || k.parent !== l.me.id && k.parent !== partner(l)?.id) continue; const y = years(k.ageM), d = k.kid, bday = k.ageM % 12 === 0
    if (auto) while (BABY.vaccines[d.jabs] !== undefined && k.ageM >= BABY.vaccines[d.jabs]) d.jabs++
    d.joy = clamp(d.joy + (70 - d.joy) * 0.04); if (y >= 7 && y < 22) d.grade = clamp(d.grade + ((k.bond - 50) * 0.01 + (d.joy - 60) * 0.008 + (r() - 0.5) * 1.6)); d.fund *= 1 + 0.02 / 12
    if (k.hh && k.ageM === 84 && adult) l.queue.push({ kind: 'enrol', title: `${k.given} starts Primary 1`, text: 'School registration is open. Which kind of school suits your child?', data: k.id })
    if (bday && k.hh && adult && !auto && [1, 3, 6, 10, 13, 16, 18].includes(y)) l.queue.push({ kind: 'kidbday', title: `${k.given} turns ${y}`, text: `${k.given} has been awake since six, waiting.`, data: k.id })
    if (bday && y === 13) say(l, `${k.given} finished primary school`)
    if (k.ageM === 21 * 12) { const uni = d.grade > 62; if (d.fund > 0) { say(l, `${k.given}’s education fund paid for ${uni ? 'university' : 'a course'}`); d.fund = 0 } k.job = uni || d.joy > 55 ? DREAMS[d.talent] : 'technician'; k.wage = Math.round(2300 + d.grade * 26); l.queue.push({ kind: 'notice', title: `${k.given} is all grown up`, text: `${k.given} is 21 and has started work as a ${k.job}. ${d.joy > 60 ? 'They followed what they love, and they say it was you who let them.' : 'It is a start, and they are finding their way.'}` }); say(l, `${k.given} became a ${k.job}`) }
    if (k.hh && y >= H.moveOutAge && r() < 0.12) { k.hh = false; l.queue.push({ kind: 'notice', title: `${k.given} moves out`, text: `Boxes in the lift, a spare key on the hook, and a quiet flat. ${k.given} promises to come back for Sunday dinner.` }); say(l, `${k.given} moved into their own place`) } }
  if (l.support > 0 && adult) { const old = l.people.filter(p => p.alive && !p.hh && ['mother', 'father', 'grandmother', 'grandfather'].includes(p.rel)); if (old.length) { book(l, 'Support for parents', -l.support); for (const p of old) p.bond = clamp(p.bond + l.support / 300) } }
}
export const fill = (l: Life, t: string, kid?: Person) => t.replaceAll('{p}', partner(l)?.given ?? 'Your partner').replaceAll('{k}', kid?.given ?? 'Your child').replaceAll('{t}', kid?.kid?.talent ?? 'music').replaceAll('{d}', DREAMS[kid?.kid?.talent ?? 'singing'])
export function familyEvent(l: Life, r: Rand): boolean {
  if (years(l.me.ageM) < 18) return false; const p = partner(l), pool: { e: typeof FAMILY_EVENTS[number]; k?: Person }[] = []
  for (const e of FAMILY_EVENTS) { if (e.who === 'partner') { if (p && l.love.stage !== 'separated' && (p.hh || l.love.stage === 'dating') && !l.seen.slice(-9).includes('f:' + e.id)) pool.push({ e }) } else for (const k of household(l)) { if (!k.kid) continue; const y = years(k.ageM), fits = e.who === 'baby' ? y < 2 : e.who === 'kid' ? y >= 4 && y < 13 : y >= 13 && y < 19; if (fits && !l.seen.includes(`f:${e.id}:${k.id}`)) pool.push({ e, k }) } }
  if (!pool.length || r() > 0.55) return false; const { e, k } = pick(r, pool); l.seen.push(k ? `f:${e.id}:${k.id}` : 'f:' + e.id); l.queue.push({ kind: 'family', title: fill(l, e.title, k), text: fill(l, e.text, k), data: `${e.id}|${k?.id ?? ''}` }); return true
}
export function chooseFamily(l: Life, data: string, i: number): string { const [id, kid] = data.split('|'), c = FAMILY_EVENTS.find(e => e.id === id)!.choices[i], k = l.people.find(p => p.id === kid), fx = { ...c.fx }, L = l.love; for (const [n, key] of [['trust', 'trust'], ['tension', 'tension'], ['comm', 'comm']] as const) if (fx[n]) { L[key] = clamp(L[key] + fx[n]); delete fx[n] } if (k?.kid) { k.bond = clamp(k.bond + (fx.kbond ?? 0)); k.kid.grade = clamp(k.kid.grade + (fx.kgrade ?? 0)); k.kid.joy = clamp(k.kid.joy + (fx.kjoy ?? 0)) } delete fx.kbond; delete fx.kgrade; delete fx.kjoy; applyFx(l, fx); return fill(l, c.result, k) }
export function enrolKid(l: Life, id: string, pickId: string) { const k = l.people.find(p => p.id === id)!, s = SCHOOL_PICKS.find(x => x.id === pickId)!; k.kid!.school = s.name; k.kid!.grade = clamp(k.kid!.grade + s.grade); k.kid!.joy = clamp(k.kid!.joy + s.joy); say(l, `${k.given} started at a${/^[AEIOU]/.test(s.name) ? 'n' : ''} ${s.name.toLowerCase()}`) }
export function outing(l: Life, cost: number, bond: number, name: string) { payOut(l, name, cost); for (const p of l.people) if (p.alive && (p.hh || p.line === 'family' && ['mother', 'father'].includes(p.rel))) { p.bond = clamp(p.bond + bond); if (p.kid) { p.kid.joy = clamp(p.kid.joy + bond) } } l.needs.fun = clamp(l.needs.fun + 12 + bond); l.needs.stress = clamp(l.needs.stress - bond); l.love.tension = clamp(l.love.tension - bond); if (partner(l)) l.love.last = l.month; say(l, `${name} with the family`) }
// ---------- switching between household members ----------
const SELF = ['needs', 'skills', 'school', 'job', 'retired', 'cpf', 'ytdIncome', 'lifetimeEarnings', 'ns', 'cover', 'studyLoan', 'card', 'loan', 'community', 'happinessSum', 'happinessN', 'log', 'seen', 'love', 'familyLeave', 'licence', 'delivery', 'drill', 'status', 'will', 'payFrom', 'bucket'] as const
/** Builds a believable personal record for a relative the player has never controlled. */
export function freshSelf(l: Life, p: Person, r: Rand): Record<string, any> {
  const y = years(p.ageM), grade = p.kid?.grade ?? 62, quals: Qual[] = y >= 17 ? ['sec'] : []; if (y >= 21 && (p.kid ? grade > 50 : r() < 0.7)) quals.push('poly'); if (y >= 24 && grade > 66) quals.push('uni'); const love = newLove(), sp = l.people.concat(l.me).find(x => x.alive && x.id !== p.id && (x.spouse === p.id || p.spouse === x.id)); if (sp) Object.assign(love, { partner: sp.id, stage: 'married', trust: 65, comm: 55, tension: 15, since: l.month - 12, last: l.month })
  const own = JOBS.find(j => j.name.toLowerCase().includes(p.job ?? '-') && y >= j.minAge), ns = newService(); if (y >= 21 && p.sex === 'male' && l.status !== 'foreign') { ns.phase = 'done'; ns.nextIct = p.ageM + 24; ns.cycles = y > 30 ? 4 : 0 }
  return { needs: { hunger: 75, energy: 85, hygiene: 85, fun: 70, stress: 15, health: 92 }, skills: { knowledge: clamp(y * 1.8 + (grade - 60) * 0.5), fitness: 25, social: 25, creativity: 20, cooking: y > 18 ? 20 : 0 }, school: { stage: y < 4 ? 'none' : y < 7 ? 'preschool' : y < 13 ? 'primary' : y < 17 ? 'secondary' : 'none', monthsLeft: 0, avg: grade, attended: 0, missed: 0, cca: null, psle: y >= 13 ? Math.round(clamp(34 - grade * 0.3, 4, 32)) : null, sec: y >= 17 ? Math.round(grade) : null, quals, attendedToday: false, homework: false, best: Math.round(grade) },
    job: own ? { id: own.id, rank: Math.min(3, Math.floor(Math.max(0, y - 25) / 7)), perf: 60, workedToday: false, partTime: false, months: 24, off: false, leave: FINANCE.annualLeave } : null, retired: y > 66, cpf: { oa: Math.max(0, y - 23) * 2400, sa: y < 55 ? Math.max(0, y - 23) * 850 : 0, ma: Math.max(0, y - 23) * 950, ra: y >= 55 ? 60000 : 0 }, ytdIncome: 0, lifetimeEarnings: 0, ns, cover: { health: false, life: false }, studyLoan: 0, card: null, loan: null, community: 0, happinessSum: 0, happinessN: 0, log: [], seen: y >= 55 ? ['ra'] : [], love, familyLeave: 0, licence: { ...newLicence(), theory: y > 24, car: y > 26 }, delivery: null, drill: null, status: l.status, will: null, payFrom: 65, bucket: [] }
}
export const canSwitch = (l: Life, p?: Person) => (!l.wedding && !l.pregnancy && l.adoption === null || (!!p && (p.spouse === l.me.id || l.me.spouse === p.id))) && l.ns.phase !== 'serving' && !l.ns.ict && !l.drill && !l.delivery
export function switchTo(l: Life, id: string, r: Rand) {
  const p = l.people.find(x => x.id === id)!, old = l.me, box: any = l; l.selves[old.id] = { ...Object.fromEntries(SELF.map(k => [k, box[k]])), at: l.month }
  if (l.job) { old.job = JOBS.find(j => j.id === l.job!.id)!.name.toLowerCase(); old.wage = l.job.partTime ? 0 : salary(l) } else { old.job = undefined; old.wage = 0 }
  if (!old.kid && years(old.ageM) < 21) old.kid = { ...newKid(r), grade: l.school.avg, care: { food: 80, clean: 80, rest: 80, cuddle: 80 } }
  const saved = l.selves[id], fresh = freshSelf(l, p, r); let next = saved ?? fresh
  if (saved) { const m = l.month - saved.at; next = { ...saved }; if (p.ageM < 17 * 12 || saved.school.stage !== fresh.school.stage && p.ageM < 18 * 12) next.school = { ...fresh.school, cca: saved.school.cca }; else if (p.ageM >= 204 && saved.school.sec === null) next.school = fresh.school; else if (saved.school.monthsLeft > 0) next.school = { ...saved.school, monthsLeft: Math.max(1, saved.school.monthsLeft - m) }; if (saved.job && !saved.job.partTime) { next.cpf = { ...saved.cpf, oa: saved.cpf.oa + m * 480, ma: saved.cpf.ma + m * 170 }; next.job = { ...saved.job, months: saved.job.months + m, workedToday: false } } next.needs = fresh.needs; next.delivery = null; next.drill = null; next.love = { ...saved.love } }
  delete next.at; delete l.selves[id]; Object.assign(l, next); if (l.love.partner && !l.people.some(x => x.id === l.love.partner && x.alive) && l.love.partner !== old.id) l.love = newLove()
  if (l.love.partner === old.id && l.love.stage === 'none') l.love.stage = 'married'
  p.bond = 100; l.people = l.people.filter(x => x.id !== id).concat({ ...old, hh: true, line: 'family', bond: 70 }); l.me = { ...p, rel: 'self' }; for (const q of l.people) if (q.line === 'family') q.rel = relationTo(l.me, q, l.people)
  l.trying = false; for (const [c, w] of Object.entries(l.chores)) if (w !== l.me.id && !l.people.some(q => q.id === w)) delete l.chores[c]; say(l, 'Took the lead in the family story'); l.name = l.me.given
}
