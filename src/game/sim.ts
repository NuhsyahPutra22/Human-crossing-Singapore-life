/** The life simulation. Pure functions over a Life object: no rendering, no timers, fully testable. */
import { FINANCE } from '../config/finance'
import { SERVICE } from '../config/service'
import { mustServeFirst, newService, serviceMonth } from './service'
import { bizMonth, bizValue } from './company'
import { econMonth, holdings, newEcon, newLicence, phase, transitCost, vehicleMonth, vehicleValue } from './wealth'
import { newLove, loveMonth, partner } from './love'
import { careDecay, familyEvent, familyMonth, freshSelf, householdCosts, householdDay, partnerPay } from './household'
import { equity, homeJoy, propertyMonth } from './property'
import { HOUSING } from '../config/housing'
import { POLICY, type CourseId } from '../config/policy'
import { HEIRLOOMS, LEGACY } from '../config/legacy'
import { newFun, rollDay } from './fun'
import { newGuide } from './guide'
import { checkBucket, checkFeats, epitaph, heirloomToLeave, passDown, settle } from './legacy'
import { EVENTS, GOODS, JOBS, LIFE_EVENTS, type Diet, type Job, type Qual } from '../config/content'
import type { Background, Culture, Life, Look, Milestone, Mode, Person, Sex, Status } from './types'
import { BACKGROUNDS, buildFamily, classmates, displayName, heirsOf, makePerson, neighbours, randomLook, relationTo } from './family'
import { clamp, pick, range, type Rand } from './rng'

export const years = (m: number) => Math.floor(m / 12)
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const isWeekend = (l: Life) => l.day % 7 >= 5
export const calYear = (l: Life) => l.year0 + Math.floor(l.month / 12)
export const stageName = (y: number) => y < 1 ? 'Infant' : y < 4 ? 'Toddler' : y < 7 ? 'Preschooler' : y < 13 ? 'Child' : y < 18 ? 'Teenager' : y < 26 ? 'Young adult' : y < 41 ? 'Adult' : y < 61 ? 'Midlife' : y < 76 ? 'Senior' : 'Elder'
export const fullName = (l: Life, p: Person = l.me) => displayName(p.given, l.surname, l.culture, p.sex)
export const isStudent = (l: Life) => l.school.stage !== 'none'
export const happiness = (l: Life) => clamp(l.needs.fun * 0.4 + (100 - l.needs.stress) * 0.3 + l.needs.health * 0.3)
export const eventNow = (l: Life) => { const span = Math.max(1, l.agePace); const away = (m: number) => (m - (l.month % 12) + 12) % 12; return EVENTS.filter(e => away(e.month) < Math.min(span, 3)).sort((a, b) => away(a.month) - away(b.month))[0] ?? null }
export const canGoOut = (l: Life) => l.me.ageM >= 12
export const say = (l: Life, text: string) => { l.log.push({ ageM: l.me.ageM, text }); if (l.log.length > 160) l.log.splice(0, 20) }
export const book = (l: Life, text: string, amt: number) => { l.cash += amt; l.ledger.unshift({ m: l.month, text, amt: Math.round(amt * 100) / 100 }); l.ledger.length = Math.min(l.ledger.length, 80) }
const BLOCKING: Milestone['kind'][] = ['psle', 'secexam', 'pathway', 'graduate', 'final', 'enlist', 'vocation', 'ord', 'ballot', 'keys', 'wedding', 'birth', 'adopt', 'enrol']
export const blocked = (l: Life) => l.queue.some(q => BLOCKING.includes(q.kind))

export interface NewLife { mode: Mode; background: Background; culture: Culture; diet: Diet; sex: Sex; given: string; surname: string; look?: Look; status?: Status }
export function newLife(o: NewLife, r: Rand, seed = 1): Life {
  const me = makePerson(r, o.culture, 'self', 0, o.sex, { given: o.given, line: 'family', bond: 100 })
  me.look = o.look ?? randomLook(r, o.culture, o.sex)
  const people = [...buildFamily(r, o.culture, o.background, me), ...neighbours(r)]
  const B = BACKGROUNDS[o.background]
  const l: Life = {
    v: 1, seed, mode: o.mode, name: o.given, background: o.background, culture: o.culture, diet: o.diet, surname: o.surname, me, people,
    needs: { hunger: 80, energy: 90, hygiene: 90, fun: 80, stress: 5, health: 95 }, skills: { knowledge: 0, fitness: 5, social: 5, creativity: 5, cooking: 0 },
    school: { stage: 'none', monthsLeft: 0, avg: 60, attended: 0, missed: 0, cca: null, psle: null, sec: null, quals: [], attendedToday: false, homework: false, best: 0 },
    job: null, retired: false, cash: o.mode === 'sandbox' ? 1e6 : 0, savings: 0, studyLoan: 0, cpf: { oa: 0, sa: 0, ma: 0, ra: 0 },
    house: { savings: B.savings, income: 0, expenses: B.expenses }, ytdIncome: 0, lifetimeEarnings: 0, lastIncome: 0, lastExpenses: 0,
    ledger: [], bag: { toy: 1 }, placed: [], year0: 2026, month: Math.floor(r() * 12), day: Math.floor(r() * 5), minute: 9 * 60, agePace: 3, ageAfterBirthday: 0,
    queue: [], log: [], seen: [], community: 0, happinessSum: 0, happinessN: 0, generation: 1, ancestors: [], heirloom: null, delivery: null, weather: 'clear', joinedEvent: false, biz: [], econ: newEcon(), invest: {}, vehicles: [], licence: newLicence(), pass: false, love: newLove(), wedding: null, pregnancy: null, trying: false, adoption: null, familyLeave: 0, helper: false, meals: 'mix', chores: {}, along: true, support: 0, selves: {}, dated: [], homes: [], homeId: 'family', at: '', level: 0, bto: null, btoTries: 0, status: o.status ?? 'citizen', ns: newService(), drill: null, cover: { health: false, life: false }, card: null, loan: null, budget: 0, scene: 'ward', pos: [0, 2.4],
    will: null, payFrom: POLICY.cpf.payoutAge, downsize: null, bucket: [], album: [], trip: null, feats: [], heirlooms: [], fun: newFun(), guide: newGuide(), goods: {}, bought: {}, marketRep: 0, marketDay: -1, visited: [], door: null,
  }
  l.house.income = householdIncome(l); rollDay(l)
  l.queue.push({ kind: 'notice', title: `Welcome, ${fullName(l)}`, text: `Born ${MONTHS[l.month % 12]} ${calYear(l)}, ${(2.6 + r() * 1.2).toFixed(1)} kg. ${people.some(p => p.rel === 'father') ? 'Mum and Dad are' : 'Mum is'} waiting to hold you. The yellow card at the top left always shows your next task, and the yellow beam shows where to go.` })
  say(l, 'Born in the estate polyclinic’s maternity ward')
  return l
}
export const householdIncome = (l: Life) => l.people.filter(p => p.alive && p.wage && ['mother', 'father'].includes(p.rel) && p.ageM < 65 * 12).reduce((s, p) => s + p.wage!, 0)

// ---------- money ----------
export function cpfFor(gross: number, age: number) {
  const C = POLICY.cpf, b = C.bands.find(x => age <= x.upTo)!, base = Math.min(gross, C.wageCeiling)
  const employee = Math.floor(base * b.employee), total = Math.round(base * (b.employee + b.employer)), employer = total - employee
  return { employee, employer, total, oa: total * b.split[0], sa: total * b.split[1], ma: total * b.split[2] }
}
export function incomeTax(annual: number) {
  let left = Math.max(0, annual - POLICY.tax.earnedRelief), prev = 0, tax = 0
  for (const [to, rate] of POLICY.tax.brackets) { const slice = Math.min(left, to - prev); if (slice <= 0) break; tax += slice * rate; left -= slice; prev = to }
  return Math.round(tax)
}
export const netWorth = (l: Life) => liquidWorth(l) + holdings(l) + l.biz.reduce((s, b) => s + bizValue(b), 0) + l.vehicles.reduce((s, v) => s + vehicleValue(l, v) - v.loan, 0) + l.homes.reduce((s, h) => s + equity(h), 0)
export const liquidWorth = (l: Life) => l.cash + l.savings + l.cpf.oa + l.cpf.sa + l.cpf.ma + l.cpf.ra - l.studyLoan - (l.card?.owed ?? 0) - (l.loan?.owed ?? 0) + l.placed.reduce((s, p) => s + (GOODS.find(g => g.id === p.item)?.price ?? 0) * 0.4, 0)
export function salary(l: Life, j = l.job) {
  if (!j) return 0
  const d = JOBS.find(x => x.id === j.id)!, q = l.school.quals.includes('uni') ? 1.18 : l.school.quals.some(x => x === 'poly' || x === 'cert') ? 1.08 : 1
  return Math.round(d.pay * (1 + 0.3 * j.rank) * q * (j.partTime ? 0.35 : 1))
}
export function monthlyCosts(l: Life) {
  if (years(l.me.ageM) < 21 || l.mode === 'sandbox') return 0
  const c = POLICY.livingCosts, soft = l.mode === 'cozy' ? 0.6 : 1
  if (l.homeId !== 'family') return Math.round((c.ownHome + c.phone + transitCost(l)) * soft)
  return Math.round(((l.people.some(p => p.alive && ['mother', 'father', 'grandmother', 'grandfather'].includes(p.rel)) ? c.sharedHome : c.soleOccupier) + c.phone + transitCost(l)) * soft)
}
function settleMonth(l: Life, payFactor: number) {
  const age = years(l.me.ageM), before = l.cash
  let income = 0
  l.house.income = householdIncome(l)
  if (l.house.income || l.house.savings > 0) l.house.savings = Math.max(0, l.house.savings + (l.house.income ? l.house.income * 0.84 - l.house.expenses : 0))
  if (age >= 7 && age < 21 && !l.job && l.ns.phase !== 'serving' && l.people.some(p => p.alive && ['mother', 'father', 'grandmother', 'grandfather'].includes(p.rel))) { const p = BACKGROUNDS[l.background].pocket * (age >= 13 ? 1.8 : 1); book(l, 'Pocket money', p) }
  if (l.ns.phase === 'serving') { const a = SERVICE.allowance[l.ns.rank]; book(l, 'Service allowance', a); income += a; l.lifetimeEarnings += a }
  if (l.job) {
    const gross = Math.round(salary(l) * payFactor), c = cpfFor(gross, age)
    book(l, payFactor < 1 ? 'Salary (unpaid leave taken)' : 'Salary after CPF', gross - c.employee)
    l.cpf.oa += c.oa; l.cpf.ma += c.ma; if (age >= POLICY.cpf.retirementAccountAge) l.cpf.ra += c.sa; else l.cpf.sa += c.sa
    l.ytdIncome += gross; l.lifetimeEarnings += gross; income += gross; l.job.months++
    if (l.month % 12 === 11) { const bonus = Math.round(salary(l) * (l.job.perf / 100)); if (bonus > 0) { book(l, 'Year-end bonus', bonus); l.ytdIncome += bonus; l.lifetimeEarnings += bonus } }
  }
  const I = POLICY.cpf.interest
  l.cpf.oa *= 1 + I.oa / 12; l.cpf.sa *= 1 + I.sa / 12; l.cpf.ma *= 1 + I.ma / 12; l.cpf.ra *= 1 + I.ra / 12
  l.savings *= 1 + POLICY.savingsInterest / 12
  if (age >= POLICY.cpf.retirementAccountAge && !l.seen.includes('ra')) {
    l.seen.push('ra'); l.cpf.ra += l.cpf.sa; l.cpf.sa = 0
    const move = Math.min(l.cpf.oa, Math.max(0, POLICY.cpf.retirementSum - l.cpf.ra)); l.cpf.oa -= move; l.cpf.ra += move
    if (l.cpf.ra > 1) l.queue.push({ kind: 'notice', title: 'Retirement Account created', text: `At ${POLICY.cpf.retirementAccountAge}, your Special Account and part of your Ordinary Account became a Retirement Account of $${Math.round(l.cpf.ra).toLocaleString()}. Payouts start at ${l.payFrom}. You can change that in the Legacy app.` })
  }
  if (age >= l.payFrom && l.cpf.ra > 1) { const left = Math.max(1, POLICY.cpf.payoutMonths - (l.me.ageM - l.payFrom * 12)), pay = Math.min(l.cpf.ra, Math.max(300, l.cpf.ra / left)); l.cpf.ra -= pay; book(l, 'Retirement payout', pay); income += pay }
  const pp = partnerPay(l), hc = householdCosts(l); if (pp) book(l, 'Household pay from family', pp); if (hc) book(l, 'Home, meals and childcare', -hc)
  const costs = monthlyCosts(l); if (costs) book(l, 'Home, phone and transport', -costs)
  if (l.studyLoan > 0) { l.studyLoan *= 1 + POLICY.studyLoan.interest / 12; if (l.job && !l.job.partTime) { const pay = Math.min(l.studyLoan, POLICY.studyLoan.monthlyRepayment); l.studyLoan -= pay; book(l, 'Study loan repayment', -pay) } }
  if (age >= 18 && l.mode !== 'sandbox') {
    if (l.cover.health) book(l, FINANCE.health.name, -FINANCE.health.premium(age)); if (l.cover.life) { if (age >= FINANCE.life.untilAge) l.cover.life = false; else book(l, FINANCE.life.name, -FINANCE.life.premium(age)) }
    if (l.loan) { l.loan.owed *= 1 + FINANCE.loan.yearlyRate / 12; const pay = Math.min(l.loan.owed, l.loan.monthly); l.loan.owed -= pay; book(l, 'Personal loan repayment', -pay); if (l.loan.owed < 0.5) { l.loan = null; say(l, 'Paid off a personal loan') } }
    if (l.card && l.card.owed > 0) { const C = l.card, due = C.full ? C.owed : Math.max(Math.min(50, C.owed), C.owed * FINANCE.card.minPayment), pay = Math.min(due, Math.max(0, l.cash)); C.owed -= pay; if (pay) book(l, 'Credit card payment', -pay); if (C.owed > 1) C.owed *= 1 + FINANCE.card.yearlyRate / 12; else C.owed = 0 }
  }
  if (l.month % 12 === 11) { const t = incomeTax(l.ytdIncome); if (t > 0) book(l, 'Income tax for the year', -t); l.ytdIncome = 0 }
  if (l.mode === 'sandbox') l.cash = Math.max(l.cash, 1e6)
  if (l.cash < 0) {
    const s = Math.min(l.savings, -l.cash); if (s > 0) { l.savings -= s; book(l, 'Moved from savings', s) }
    const h = Math.min(l.house.savings, Math.max(0, -l.cash)); if (h > 0) { l.house.savings -= h; book(l, 'Help from family', h) }
    if (l.cash < 0) { book(l, 'Community support grant', -l.cash); l.needs.stress = clamp(l.needs.stress + 6) }
  }
  l.lastIncome = income; l.lastExpenses = Math.max(0, income - (l.cash - before))
}

// ---------- school ----------
export function recordLesson(l: Life, score: number) { const s = l.school; s.avg = clamp(s.avg * 0.78 + score * 100 * 0.22); s.attended++; s.attendedToday = true; l.skills.knowledge = clamp(l.skills.knowledge + 0.6 + score * 1.4); s.homework = true }
export function sitPaper(l: Life, kind: 'psle' | 'secexam', quiz: number) {
  const mark = clamp(l.school.avg * 0.6 + quiz * 40)
  if (kind === 'psle') {
    const al = Math.round(clamp(4 + (100 - mark) * 0.36, 4, 32)); l.school.psle = al; l.school.stage = 'secondary'; l.school.avg = clamp(l.school.avg * 0.7 + 18)
    const course = al <= 20 ? 'G3' : al <= 25 ? 'G2' : 'G1'
    say(l, `PSLE score ${al}, entered secondary school`)
    l.queue.push({ kind: 'notice', title: `PSLE score: ${al}`, text: `4 is the best possible, 32 the lowest. You start secondary school taking most subjects at ${course} level, and you can move up as you go. New classmates are waiting.` })
  } else {
    l.school.sec = Math.round(mark); l.school.best = Math.max(l.school.best, l.school.sec); l.school.quals.push('sec'); l.school.stage = 'none'
    say(l, `Secondary certificate with ${l.school.sec} points`)
    l.queue.push({ kind: 'pathway', title: `You scored ${l.school.sec} out of 100`, text: 'Every route here can lead to a good life, and you can come back to study at any age.' })
  }
}
export function courseOffer(l: Life, id: CourseId) {
  const c = POLICY.education.courses[id], ref = id === 'uni' ? l.school.best : (l.school.sec ?? 0)
  const open = c.needs.some(q => l.school.quals.includes(q as Qual)) && !l.school.quals.includes(c.grants as Qual) && l.school.stage === 'none' && !mustServeFirst(l)
  const ok = open && (ref >= c.minScore || years(l.me.ageM) >= 25)
  const aid = ref >= POLICY.education.scholarshipScore ? 1 : POLICY.education.bursary[l.background]
  return { ok, open, fee: Math.round(c.fee * c.years * (1 - aid)), aid, scholarship: aid === 1, need: c.minScore }
}
export function enrol(l: Life, id: CourseId) {
  const o = courseOffer(l, id); if (!o.ok) return false
  let due = o.fee
  if (years(l.me.ageM) < 21) { const h = Math.min(due, l.house.savings * 0.6); l.house.savings -= h; due -= h }
  const own = Math.min(Math.max(0, l.cash), due); if (own > 0) book(l, 'Course fees', -own); due -= own
  if (due > 0) l.studyLoan += due
  const c = POLICY.education.courses[id]
  l.school.stage = id; l.school.monthsLeft = c.years * 12; l.school.avg = clamp(l.school.avg * 0.6 + 26); if (l.job) l.job.partTime = true
  say(l, `Started: ${c.name}${o.scholarship ? ' on a scholarship' : ''}`); return true
}

// ---------- work ----------
export function jobCheck(l: Life, j: Job): string | null {
  const y = years(l.me.ageM)
  if (y < j.minAge) return `From age ${j.minAge}`
  if (mustServeFirst(l)) return l.ns.phase === 'serving' ? 'After service' : 'After National Service'
  if (j.anyOf.length && !j.anyOf.some(q => l.school.quals.includes(q))) return 'Needs ' + (j.anyOf.includes('sec') ? 'secondary cert' : j.anyOf.map(q => ({ sec: '', ite: 'ITE', poly: 'diploma', jc: 'JC', uni: 'degree', cert: 'certificate' })[q]).join(' or '))
  if (j.service && isStudent(l)) return 'Full-time only'
  if (l.job?.id === j.id) return 'Your current job'
  return null
}
export function hire(l: Life, id: string) { const part = isStudent(l); l.job = { id, rank: 0, perf: 55, workedToday: false, partTime: part, months: 0, off: false, leave: FINANCE.annualLeave }; l.retired = false; say(l, `Hired as ${JOBS.find(j => j.id === id)!.name.toLowerCase()}${part ? ' (part-time)' : ''}`) }
export function finishShift(l: Life, score: number) {
  const j = l.job!; j.workedToday = true; j.perf = clamp(j.perf + (score - 0.45) * 26)
  l.needs.stress = clamp(l.needs.stress + 9); l.needs.energy = clamp(l.needs.energy - 22); l.needs.hunger = clamp(l.needs.hunger - 15)
  const d = JOBS.find(x => x.id === j.id)!
  if (j.perf >= 85 && j.months >= 12 * (j.rank + 1) && j.rank < 3) { j.rank++; j.perf = 60; say(l, `Promoted to ${d.ranks[j.rank]}`); l.queue.push({ kind: 'job', title: `Promoted to ${d.ranks[j.rank]}`, text: `Your monthly pay is now $${salary(l).toLocaleString()} before CPF.` }) }
}

// ---------- time ----------
const mortality = (y: number, from: number, end: number) => y < from ? 0 : y >= end ? 1 : ((y - from) / (end - from)) ** 2 * 0.06
export function advanceMonth(l: Life, r: Rand, o: { ageing: boolean; payFactor: number; auto: boolean }) {
  l.month++
  econMonth(l, r)
  settleMonth(l, o.payFactor)
  bizMonth(l, r, o.auto); vehicleMonth(l, r)
  propertyMonth(l, r, o.auto)
  l.happinessSum += happiness(l); l.happinessN++
  for (const p of l.people) p.bond = clamp(p.bond - (p.line === 'family' ? 0.15 : 0.35), p.line === 'family' ? 25 : 5)
  if (o.auto) { const s = l.school; if (isStudent(l)) { s.avg = clamp(s.avg + (56 + l.skills.knowledge * 0.28 - s.avg) * 0.06); l.skills.knowledge = clamp(l.skills.knowledge + 0.25) } if (l.job) l.job.perf = clamp(l.job.perf + (62 - l.job.perf) * 0.1) }
  if (!o.ageing) return
  const me = l.me; me.ageM++
  if (l.job && l.job.months % 12 === 0) l.job.leave = FINANCE.annualLeave
  if (l.job && !l.job.partTime && l.mode !== 'cozy' && l.mode !== 'sandbox' && l.job.months > 12 && r() < FINANCE.retrenchChance * phase(l).layoffs) { const out = salary(l) * FINANCE.severanceMonths; book(l, 'Retrenchment payment', out); l.job = null; say(l, 'Retrenched'); l.queue.push({ kind: 'notice', title: 'Your role was cut', text: `The company is restructuring and has let your team go. You receive $${out.toLocaleString()}. It is not a judgement on you, and Job Kaki has openings today.` }) }
  for (const p of l.people) if (p.alive) p.ageM++
  const y = years(me.ageM), birthday = me.ageM % 12 === 0, E = POLICY.education
  if (l.school.monthsLeft > 0 && --l.school.monthsLeft === 0) {
    const id = l.school.stage as CourseId, c = E.courses[id]; l.school.quals.push(c.grants as Qual); l.school.best = Math.max(l.school.best, Math.round(l.school.avg)); l.school.stage = 'none'; if (l.job) l.job.partTime = false
    say(l, `Graduated: ${c.name}`)
    l.queue.push({ kind: 'graduate', title: 'Graduation day', text: `${c.name}, completed with an average of ${Math.round(l.school.avg)}. Your family is in the front row, crying a little.`, data: id })
  }
  if (birthday) {
    const was = stageName(y - 1), now = stageName(y)
    if (y === E.preschoolAge) { l.school.stage = 'preschool'; l.people.push(...classmates(r, me.ageM)) }
    if (y === E.primaryAge) { l.school.stage = 'primary'; l.school.avg = 62 }
    if (y === E.secondaryAge && l.school.psle === null) l.queue.push({ kind: 'psle', title: 'PSLE', text: 'Six years of primary school come down to this. Your class average counts for 60%, today’s paper for 40%.' })
    if (y === E.secondaryEndAge && l.school.sec === null) l.queue.push({ kind: 'secexam', title: 'Secondary certificate exam', text: 'Your school average counts for 60%, today’s paper for 40%. The result shapes your next options, not your whole life.' })
    if (was !== now) { l.queue.push({ kind: 'stage', title: `You are now a${/^[AEIOU]/.test(now) ? 'n' : ''} ${now.toLowerCase()}`, text: STAGE_TEXT[now] ?? '' , data: String(y) }); say(l, `Became a${/^[AEIOU]/.test(now) ? 'n' : ''} ${now.toLowerCase()}`) }
    else if (!o.auto || y % 10 === 0) l.queue.push({ kind: 'birthday', title: `Happy ${ordinal(y)} birthday`, text: birthdayLine(l), data: String(y) })
    if (y === LEGACY.retireFrom && !l.will) l.queue.push({ kind: 'notice', title: 'A good time to plan', text: 'The Legacy app is on your phone. Plan your retirement, write a will and choose who carries the family story on.' })
    if (y > 75 && l.mode !== 'cozy') l.skills.fitness = clamp(l.skills.fitness - 1)
  }
  serviceMonth(l, r, o.auto)
  loveMonth(l, r, o.auto); familyMonth(l, r, o.auto)
  // relatives and neighbours live their own lives
  for (const p of [...l.people]) {
    if (!p.alive) continue
    const a = years(p.ageM)
    if (p.line === 'family' && ['brother', 'sister', 'son', 'daughter', 'niece', 'nephew', 'cousin'].includes(p.rel)) {
      if (p.ageM === 23 * 12 && !p.job) { p.job = pick(r, ['engineer', 'nurse', 'designer', 'chef', 'technician', 'teacher']); p.wage = 3200 }
      if (a >= 27 && a < 38 && l.people.filter(k => k.parent === p.id).length < 2 && r() < 0.012) {
        const s: Sex = r() < 0.5 ? 'female' : 'male', kid = makePerson(r, l.culture, 'niece', 0, s, { line: 'family', parent: p.id, bond: 45 }); kid.rel = relationTo(me, kid, l.people); l.people.push(kid)
        l.queue.push({ kind: 'notice', title: `A new baby: ${kid.given}`, text: `${p.given} has had a baby. You have a new ${kid.rel}.` }); say(l, `${kid.given} was born, your ${kid.rel}`)
      }
    }
    if (r() < mortality(a, 74, 104)) {
      p.alive = false
      if (p.line === 'family') { l.queue.push({ kind: 'loss', title: `Goodbye, ${p.given}`, text: `Your ${p.rel} passed away peacefully at ${a}. Neighbours fill the void deck to share stories and sit with you.` }); if (l.love.partner === p.id) { l.love = { ...newLove(), looking: l.love.looking }; l.trying = false } say(l, `Said goodbye to ${p.given}, your ${p.rel}`); { const w = passDown(l, p); if (w > 0) { book(l, `Inherited from ${p.given}`, w); l.queue.push({ kind: 'notice', title: `${p.given} left you something`, text: `Your share of what ${p.given} had kept safe for the family is $${w.toLocaleString()}.` }) } } l.needs.fun = clamp(l.needs.fun - 25); settleHousehold(l) }
      else { l.people = l.people.filter(x => x !== p); if (p.rel === 'neighbour') l.people.push(makePerson(r, 'mixed', 'neighbour', range(r, 26, 45) * 12, r() < 0.5 ? 'female' : 'male', { job: p.job, bond: 15 })) }
    }
  }
  const L = POLICY.lifespan, soft = l.mode === 'cozy' ? 4 : 0
  if (r() < mortality(y, L.riskFrom + soft + (l.needs.health - 60) / 20, L.certainBy)) l.queue = [{ kind: 'final', title: 'A life well lived', text: `${fullName(l)} passed away peacefully at ${y}, with family close by.` }]
}
const STAGE_TEXT: Record<string, string> = {
  Toddler: 'You can walk! Ask to go outside and a grown-up will come along.', Preschooler: 'Preschool starts on weekdays at the foot of Block 216.', Child: 'Primary school starts. Lessons run on weekday mornings until 2 pm. Join a CCA at the notice board.',
  Teenager: 'Secondary school, new classmates, bigger pocket money. From 15 you can work part-time.', 'Young adult': 'You are free to study, work, rest or do a bit of everything.', Adult: 'Build the life you like. There is no single right order to it.',
  Midlife: 'Your Retirement Account forms at 55. Check the Bank app now and then.', Senior: 'Retirement payouts begin at 65. Work, garden, volunteer or fish all day.', Elder: 'You move a little slower. The estate knows your name, and the bench by the pond is yours.',
}
export const ordinal = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
function birthdayLine(l: Life) { const kin = l.people.filter(p => p.alive && p.line === 'family').sort((a, b) => b.bond - a.bond)[0]; return kin ? `${kin.given}, your ${kin.rel}, brought your favourite cake to the void deck.` : 'The neighbours surprised you with a cake at the hawker centre.' }
function settleHousehold(l: Life) {
  if (l.people.some(p => p.alive && ['mother', 'father', 'grandmother', 'grandfather'].includes(p.rel)) || l.house.savings <= 0) return
  const share = l.house.savings / (1 + l.people.filter(p => p.alive && ['brother', 'sister'].includes(p.rel)).length)
  l.house.savings = 0; book(l, 'Inheritance', share); l.queue.push({ kind: 'notice', title: 'Family estate settled', text: `The household savings were shared equally. Your part is $${Math.round(share).toLocaleString()}, and the flat stays with you.` })
}
export function endDay(l: Life, r: Rand) {
  const weekday = !isWeekend(l), s = l.school, kid = ['preschool', 'primary', 'secondary'].includes(s.stage)
  if (weekday && isStudent(l) && !s.attendedToday) { s.missed++; s.avg = clamp(s.avg - (kid ? 4 : 3)) }
  const due = l.job && (l.job.partTime ? !weekday : weekday), missed = due && !l.job!.workedToday && !l.job!.off && !l.ns.ict
  if (missed) l.job!.perf = clamp(l.job!.perf - (l.mode === 'cozy' ? 5 : 11))
  if (l.job && l.job.perf <= 3 && l.mode !== 'cozy') { l.queue.push({ kind: 'job', title: 'You were let go', text: 'Too many missed shifts. The Jobs app has other openings, and people here believe in fresh starts.' }); say(l, 'Lost a job'); l.job = null }
  if (l.ns.phase === 'serving' && weekday && !l.ns.trained && !l.ns.off) l.ns.score = clamp(l.ns.score - 8)
  if (l.ns.ict) l.ns.ict = false
  l.dated = []; householdDay(l); for (const b of l.biz) b.worked = false; if (l.vehicles.length) l.needs.energy = clamp(l.needs.energy + 6)
  const n = Math.max(1, l.agePace)
  for (let i = 0; i < n; i++) { advanceMonth(l, r, { ageing: l.agePace > 0, payFactor: missed ? 0.5 : 1, auto: false }); if (blocked(l)) break }
  checkFeats(l); checkBucket(l); if (l.trip) l.trip = null
  l.day++; rollDay(l); l.minute = 7 * 60; s.attendedToday = false; s.homework = false; if (l.job) { l.job.workedToday = false; l.job.off = false } l.ns.trained = false; l.ns.off = false; l.drill = null
  l.delivery = null; l.joinedEvent = false; l.weather = r() < 0.24 ? 'rain' : 'clear'
  const N = l.needs; N.energy = 100; N.hunger = clamp(N.hunger - 18, 20); N.hygiene = clamp(N.hygiene - 12); N.stress = clamp(N.stress - 18); N.health = clamp(N.health + (N.hunger > 30 ? 3 : -2) + l.skills.fitness * 0.02, 25)
  N.fun = clamp(N.fun + homeJoy(l)); if (l.homes.some(h => h.id === l.homeId && h.condition < 35)) N.stress = clamp(N.stress + 6)
  if (l.me.ageM < 84) { N.hunger = 85; N.hygiene = 85 }
  if (!blocked(l) && l.scene !== 'ward') { hospital(l, r); if (!familyEvent(l, r)) maybeEvent(l, r) }
}
function hospital(l: Life, r: Rand) {
  const y = years(l.me.ageM), H = FINANCE.hospital; if (y < 18 || l.mode === 'sandbox' || r() > H.chance * (1 + (100 - l.needs.health) / 40) * (y > 60 ? 1.8 : 1) * (l.mode === 'cozy' ? 0.5 : 1)) return
  const bill = Math.round(range(r, ...H.bill)), cover = l.cover.health ? Math.round(bill * FINANCE.health.covers) : 0, ma = Math.min(l.cpf.ma, bill - cover); l.cpf.ma -= ma; const own = bill - cover - ma; if (own > 0) book(l, 'Hospital bill', -own)
  l.needs.health = clamp(l.needs.health - 10, 25); say(l, 'Recovered from a hospital stay'); l.queue.push({ kind: 'notice', title: 'A short hospital stay', text: `A bad fever kept you in for two nights. You are on the mend. The bill was $${bill.toLocaleString()}: ${cover ? `insurance paid $${cover.toLocaleString()}, ` : ''}MediSave paid $${Math.round(ma).toLocaleString()}, and you paid $${Math.round(own).toLocaleString()}.` })
}
function maybeEvent(l: Life, r: Rand) {
  const y = years(l.me.ageM); if (r() > 0.45) return
  const opts = LIFE_EVENTS.filter(e => y >= e.from && y <= e.to && !l.seen.includes(e.id) && (!e.needs || (e.needs === 'job' ? l.job : isStudent(l))))
  if (!opts.length) return
  const e = pick(r, opts); l.seen.push(e.id); l.queue.push({ kind: 'event', title: e.title, text: e.text, data: e.id })
}
/** Skips routine months but always stops at the next decision or birthday target. */
export function skipTo(l: Life, targetM: number, r: Rand) {
  let guard = 0
  while (l.me.ageM < targetM && guard++ < 1300) { advanceMonth(l, r, { ageing: true, payFactor: 1, auto: true }); if (blocked(l)) break }
  if (l.queue.length > 7) l.queue = l.queue.filter(q => q.kind !== 'birthday')
  checkFeats(l); checkBucket(l); l.trip = null; l.day = (l.day + 1) % 7000; rollDay(l); l.minute = 7 * 60; l.school.attendedToday = false; if (l.job) { l.job.workedToday = false; l.job.off = false } l.ns.trained = false; l.ns.off = false; l.ns.ict = false; l.drill = null; l.delivery = null
  Object.assign(l.needs, { hunger: 75, energy: 95, hygiene: 85, fun: Math.max(55, l.needs.fun), stress: Math.min(40, l.needs.stress) })
}
export function decayNeeds(l: Life, minutes: number) {
  const k = (l.mode === 'cozy' ? 0.55 : l.mode === 'sandbox' ? 0.25 : 1) * minutes, N = l.needs, old = l.me.ageM > 75 * 12 ? 1.2 : 1
  N.hunger = clamp(N.hunger - 0.095 * k); N.energy = clamp(N.energy - 0.075 * k * old); N.hygiene = clamp(N.hygiene - 0.05 * k); N.fun = clamp(N.fun - 0.05 * k)
  if (N.hunger < 12 || N.energy < 6) N.health = clamp(N.health - 0.02 * k, 20)
  careDecay(l, minutes); if (l.pregnancy?.who === l.me.id) N.energy = clamp(N.energy - 0.02 * k)
  if (N.hygiene < 15) N.fun = clamp(N.fun - 0.03 * k)
}
export function applyFx(l: Life, fx: Record<string, number | undefined>) {
  for (const [k, v] of Object.entries(fx)) {
    if (v === undefined) continue
    if (k === 'cash') { if (v < 0 && years(l.me.ageM) < 18) continue; book(l, v > 0 ? 'Life event' : 'Life event cost', v) }
    else if (k === 'family') l.people.forEach(p => { if (p.line === 'family') p.bond = clamp(p.bond + v) })
    else if (k === 'community') l.community = Math.max(0, l.community + v)
    else if (k === 'grade') l.school.avg = clamp(l.school.avg + v)
    else if (k in l.needs) (l.needs as any)[k] = clamp((l.needs as any)[k] + v)
    else if (k in l.skills) (l.skills as any)[k] = clamp((l.skills as any)[k] + v)
  }
}

// ---------- legacy ----------
export function succeed(l: Life, heirId: string, r: Rand): Life {
  checkFeats(l); const heir = l.people.find(p => p.id === heirId)!, E0 = settle(l, heirId), keepsake = heirloomToLeave(l), n: Life = structuredClone(l), y = years(l.me.ageM), estate = E0.money, home0 = l.homes.filter(h => !h.rented)
  n.ancestors.push({ name: fullName(l), born: calYear(l) - y, died: calYear(l), ageY: y, id: l.me.id, look: l.me.look, sex: l.me.sex, line: epitaph(l), heirloom: keepsake?.name, worth: Math.max(0, Math.round(netWorth(l) + (l.cover.life ? FINANCE.life.payout : 0))), homes: l.homes.filter(h => !h.rented).map(h => h.name), biz: l.biz.filter(b => !b.closed).map(b => b.name), job: l.job ? JOBS.find(j => j.id === l.job!.id)!.name : l.retired ? 'Retired' : 'Community member', quals: l.school.quals, happiness: Math.round(l.happinessSum / Math.max(1, l.happinessN)), community: Math.round(l.community), earned: Math.round(l.lifetimeEarnings) })
  const me = n.people.find(p => p.id === heir.id)!, hy = years(me.ageM)
  n.people = n.people.filter(p => p.id !== heir.id && (p.line === 'family' || p.rel === 'neighbour'))
  n.people.push({ ...n.me, alive: false, bond: 100 }); n.people = n.people.filter(p => p.alive || p.rel !== 'relative')
  for (const g of E0.gifts) { const p = n.people.find(x => x.id === g.id); if (p) p.wealth = (p.wealth ?? 0) + g.value }
  n.me = { ...me, rel: 'self', bond: 100 }; n.name = me.given; n.generation++
  for (const p of n.people) if (p.line === 'family') { p.rel = relationTo(n.me, p, n.people); p.bond = clamp(Math.max(p.bond, 45) + (E0.leftOut.includes(p.id) ? LEGACY.leftOut : E0.gifts.some(g => g.id === p.id && g.value > 500) ? LEGACY.remembered : 0)) }
  if (hy >= 4) n.people.push(...classmates(r, me.ageM))
  const E = POLICY.education, quals: Qual[] = hy >= 17 ? ['sec'] : []; if (hy >= 22 && r() < 0.6) quals.push('poly')
  n.school = { stage: hy < E.preschoolAge ? 'none' : hy < E.primaryAge ? 'preschool' : hy < E.secondaryAge ? 'primary' : hy < E.secondaryEndAge ? 'secondary' : 'none', monthsLeft: 0, avg: 62, attended: 0, missed: 0, cca: null, psle: hy >= 13 ? 16 : null, sec: hy >= 17 ? 64 : null, quals, attendedToday: false, homework: false, best: 64 }
  n.ns = newService(); if (hy >= 21) { n.ns.phase = me.sex === 'male' && n.status !== 'foreign' ? 'done' : 'none'; n.ns.nextIct = me.ageM + 24; if (hy >= 30) n.ns.cycles = 3 }
  for (const p of n.people) delete p.unit
  if (HOUSING.loanClearedOnDeath) for (const h of n.homes) { h.loan = 0; h.monthly = 0 }
  n.homes = n.homes.filter(h => E0.homes.includes(h.id)); n.biz = n.biz.filter(b => E0.biz.includes(b.id)); if (!l.will?.biz || !l.will.heir) for (const b of n.biz) { const Q = LEGACY.noSuccessor; b.rating = clamp(b.rating - Q.rating, 1, 5); b.buzz = clamp(b.buzz - Q.buzz); for (const s of b.staff) s.mood = clamp(s.mood - Q.mood) }
  { const all = holdings(l), k = all > 0 ? E0.investments / all : 0; for (const [id, h] of Object.entries(n.invest)) { h.units *= k; h.cost *= k; if (h.units * (n.econ.price[id] ?? 0) < 0.01) delete n.invest[id] } }
 n.bto = null; n.btoTries = 0; if (!n.homes.some(h => h.id === n.homeId)) n.homeId = 'family'; n.level = 0; n.at = ''
  n.cover = { health: false, life: false }; n.card = null; n.loan = null; n.drill = null
  const self = freshSelf(n, n.me, r); n.love = self.love; n.licence = self.licence; for (const p of n.people) p.hh = p.alive && !!p.hh && (!!heir.hh || p.ageM < 252); n.wedding = null; n.pregnancy = null; n.trying = false; n.adoption = null; n.familyLeave = 0; n.helper = false; n.chores = {}; n.dated = []; n.support = 0; delete n.selves[heir.id]; delete n.selves[l.me.id]
  n.job = null; n.retired = false; n.studyLoan = 0; n.savings = estate; n.cash = Math.min(500, estate); n.savings -= n.cash; n.wedding = null; n.will = null; n.payFrom = POLICY.cpf.payoutAge; n.downsize = null; n.bucket = []; n.trip = null; if (n.me.wealth) { n.savings += Math.round(n.me.wealth); n.me.wealth = 0 } if (keepsake) n.heirlooms.push({ id: keepsake.id, from: l.me.given }); n.fun = { ...n.fun, count: {}, day: -1, news: [] }
  n.cpf = { oa: 0, sa: 0, ma: 0, ra: 0 }; if (hy >= 25) { n.job = self.job; n.cpf.oa = (hy - 24) * 2600; n.cpf.sa = (hy - 24) * 900; n.cpf.ma = (hy - 24) * 1000 }
  Object.assign(n, { ytdIncome: 0, lifetimeEarnings: 0, community: 0, happinessSum: 0, happinessN: 0, ledger: [], seen: [], log: [], queue: [], delivery: null, scene: 'home', pos: [0, 1.5], heirloom: keepsake?.name ?? l.heirloom ?? 'Jade-green enamel mug' })
  if (heir.kid) { n.school = { ...n.school, ...self.school } }
  n.needs = { hunger: 80, energy: 90, hygiene: 90, fun: 70, stress: 15, health: 92 }; n.skills = { knowledge: Math.min(60, hy * 2), fitness: 25, social: 25, creativity: 20, cooking: 10 }; for (const x of n.heirlooms) { const h = HEIRLOOMS.find(q => q.id === x.id); if (h?.skill) n.skills[h.skill] = clamp(n.skills[h.skill] + (h.plus ?? 0)) }
  n.ledger.push({ m: n.month, text: `Inherited from ${l.me.given}`, amt: Math.round(estate) })
  say(n, `Took over the family story from ${l.me.given}`)
  rollDay(n); checkFeats(n)
  n.queue.push({ kind: 'notice', title: `You are now ${me.given}`, text: `Generation ${n.generation}, age ${hy}. ${estate + E0.investments > 0 ? `Your share is $${(estate + E0.investments).toLocaleString()}` : 'There was no money left to share'}, and the family flat is always open to you. ${n.homes.length ? `You take over ${n.homes.map(h => h.name).join(' and ')}, free of any mortgage. ` : ''}${n.biz.length ? `${n.biz.map(b => b.name).join(' and ')} ${n.biz.length > 1 ? 'are' : 'is'} yours to run${l.will?.heir ? '' : ', though it wobbled with nobody named to take over'}. ` : ''}${E0.leftOut.length ? `${E0.leftOut.map(id => l.people.find(p => p.id === id)?.given).join(' and ')} felt left out, so be kind. ` : ''}${keepsake ? `On the shelf: ${l.me.given}’s ${keepsake.name.toLowerCase()}.` : ''}` })
  return n
}
export { heirsOf }
