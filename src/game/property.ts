/** Buying, renting, building and keeping homes. Pure functions over Life. */
import { BUILD_COST, CONTRACTORS, HOME_TYPES, HOUSING as R, homeType, type HomeType } from '../config/housing'
import type { Life, Property } from './types'
import { book, salary, say, years } from './sim'
import { costOf, joyOf, startPlan, type Plan } from './plan'
import { LEGACY } from '../config/legacy'
import { partner } from './love'
import { phase } from './wealth'
import { clamp, pick, range, seeded, uid, type Rand } from './rng'
export const factor = (l: Life) => R.modeCost[l.mode]
export const parentsAlive = (l: Life) => l.people.some(p => p.alive && ['mother', 'father'].includes(p.rel))
/** With living parents who agree to be co-applicants you count as a family; otherwise you apply as a single. */
export const asFamily = (l: Life) => parentsAlive(l) || ['engaged', 'married'].includes(l.love.stage) || l.people.some(p => p.alive && p.kid && p.hh)
export const owned = (l: Life) => l.homes.filter(h => !h.rented)
export const myHome = (l: Life) => l.homes.find(h => h.id === l.homeId) ?? null
/** Your pay, plus your spouse’s when you are married and living together. */
export const income = (l: Life) => (l.job && !l.job.partTime ? salary(l) : 0) + (l.love.stage === 'married' && partner(l)?.hh ? partner(l)!.wage ?? 0 : 0)
export const equity = (h: Property) => h.rented ? 0 : h.value - h.loan
const sandbox = (l: Life) => l.mode === 'sandbox'
/** Returns null when allowed, or the reason in plain words. */
export function canBuy(l: Life, t: HomeType, how: 'bto' | 'resale' | 'private' | 'rent'): string | null {
  if (sandbox(l)) return null
  const y = years(l.me.ageM), fam = asFamily(l), own = owned(l), inc = income(l)
  if (how === 'rent') { if (y < (t.id === 'room' ? R.age.room : R.age.adult)) return `From age ${t.id === 'room' ? R.age.room : R.age.adult}`; if (l.homes.some(h => h.rented)) return 'End your current lease first'; if (t.id === 'publicrent') { if (l.status === 'foreign') return 'For citizens and PRs'; if (inc > R.incomeCeiling.publicRent) return `For income up to $${R.incomeCeiling.publicRent.toLocaleString()} a month`; if (own.length) return 'For people who own no home' } else if (inc < t.rent * factor(l) * 1.4 && l.cash + l.savings < t.rent * factor(l) * 12) return 'Rent is too high for your income'; return null }
  if (y < R.age.adult) return `From age ${R.age.adult}`
  if (t.cls === 'hdb') {
    if (l.status === 'foreign') return 'Foreigners cannot buy HDB flats'
    if (own.some(h => homeType(h.type).cls === 'hdb')) return 'You can own one HDB flat at a time'
    if (l.bto && how === 'resale') return 'Cancel your BTO application first'
    if (own.length) return 'Sell your private home first'
    if (!fam && y < R.age.single) return `On your own, from age ${R.age.single}`
    if (how === 'bto') { if (l.status !== 'citizen') return 'New flats are for citizens'; if (!fam && !R.singleBto.includes(t.id)) return 'Singles can apply for 2-room flats'; const cap = fam ? R.incomeCeiling.family : R.incomeCeiling.single; if (inc > cap) return `Income ceiling is $${cap.toLocaleString()} a month` }
  } else {
    if (t.cls === 'landed' && l.status !== 'citizen') return 'Landed homes are for citizens'
    const flat = own.find(h => homeType(h.type).cls === 'hdb'); if (flat && flat.mop > 0) return `After your flat’s ${Math.ceil(flat.mop / 12)}-year occupation period`
  }
  return null
}
export function stampDuty(price: number) { let left = price, tax = 0; for (const [s, r] of R.stampDuty) { const x = Math.min(left, s); tax += x * r; left -= x; if (left <= 0) break } return Math.round(tax) }
export function grantFor(l: Life, t: HomeType, how: string) {
  if (t.cls !== 'hdb' || l.seen.includes('grant') || l.status === 'foreign') return 0
  const G = R.grants, k = asFamily(l) ? 'family' : 'single', inc = income(l), [top, cap] = G.enhanced[k]; let g = inc <= cap ? Math.ceil(top * (1 - inc / cap * 0.94) / 5000) * 5000 : 0
  if (how === 'resale') { if (inc <= R.incomeCeiling[k]) g += G.resale[k][t.id === '5room' || t.id === 'exec' ? 1 : 0]; if (parentsAlive(l)) g += G.nearParents[k] }
  return g
}
export interface Quote { price: number; grant: number; duty: number; loan: number; monthly: number; rate: number; years: number; cpf: number; cash: number; problem: string | null }
export function quote(l: Life, t: HomeType, price: number, how: string, share: number): Quote {
  const free = sandbox(l), hdb = t.cls === 'hdb', grant = Math.min(grantFor(l, t, how), price * 0.8), nth = Math.min(2, owned(l).length), duty = free ? 0 : stampDuty(price) + Math.round(price * R.extraDuty[l.status][nth])
  const y = years(l.me.ageM), term = Math.max(0, Math.min(R.loan.maxYears, R.loan.endAge - y)), rate = hdb ? R.loan.hdbRate : R.loan.bankRate, i = rate / 12, n = term * 12, af = n ? i / (1 - (1 + i) ** -n) : 0
  const debts = (l.loan?.monthly ?? 0) + l.homes.reduce((s, h) => s + h.monthly, 0), most = af ? Math.max(0, (hdb ? income(l) * R.loan.msr : income(l) * R.loan.tdsr) - (hdb ? 0 : debts)) / af : 0
  const net = price - grant, loan = free ? 0 : Math.round(Math.min(price * R.loan.ltv, net, most) * share), monthly = Math.ceil(loan * af), need = net - loan + duty, minCash = hdb || free ? 0 : price * R.loan.minCash
  const cpf = free ? 0 : Math.max(0, Math.min(l.cpf.oa, need - minCash)), cash = Math.round(need - cpf), have = l.cash + l.savings
  return { price, grant, duty, loan, monthly, rate, years: term, cpf: Math.round(cpf), cash: free ? 0 : cash, problem: !free && cash > have ? `You are $${Math.round(cash - have).toLocaleString()} short` : null }
}
const payOut = (l: Life, text: string, amt: number) => { if (amt <= 0) return; const s = Math.min(l.savings, Math.max(0, amt - Math.max(0, l.cash))); if (s > 0) { l.savings -= s; book(l, 'From savings', s) } book(l, text, -amt) }
export { payOut }
export function newProperty(typeId: string, name: string, value: number, plan: Plan, r: Rand): Property { return { id: uid(r), type: typeId, name, value, paid: value, loan: 0, monthly: 0, rate: 0, mop: 0, plan, placed: [], condition: 100, quality: 80, tenant: 0, rented: false, rentCost: 0, works: null, since: 0 } }
export function buy(l: Life, t: HomeType, name: string, price: number, how: 'bto' | 'resale' | 'private', q: Quote, plan: Plan, r: Rand, condition = 100): Property {
  const h = newProperty(t.id, name, price, plan, r); Object.assign(h, { loan: q.loan, monthly: q.monthly, rate: q.rate, mop: t.cls === 'hdb' && !sandbox(l) ? R.mopMonths : 0, condition, since: l.month })
  if (q.cpf) l.cpf.oa -= q.cpf; payOut(l, `Down payment and duty, ${t.name.toLowerCase()}`, q.cash); if (q.grant) l.seen.push('grant')
  if (l.downsize) { if (l.month <= l.downsize.until && price <= l.downsize.price * LEGACY.rightSize.maxRatio && l.mode !== 'sandbox') { book(l, 'Right-sizing bonus', LEGACY.rightSize.bonus); l.queue.push({ kind: 'notice', title: 'Smaller home, bigger smile', text: `You moved to a simpler home and receive a $${LEGACY.rightSize.bonus.toLocaleString()} right-sizing bonus. Less to sweep, too.` }) } l.downsize = null }
  l.homes.push(h); say(l, `Bought a ${t.name.toLowerCase()}, ${name}`); l.queue.push({ kind: 'job', title: 'You own a home', text: `${name} is yours. ${q.grant ? `Grants covered $${q.grant.toLocaleString()}. ` : ''}${q.monthly ? `Repayments are $${q.monthly.toLocaleString()} a month, taken from your CPF Ordinary Account first. ` : ''}Set it as your home in the Rumah app when you are ready to move.` }); return h
}
export interface Listing { id: string; type: string; how: 'resale' | 'private'; name: string; price: number; floor: number; condition: number; house: boolean; min: number }
const STREETS = ['Rintis Street 21', 'Keramat Lane', 'Lakeside Avenue 3', 'Hillgrove Road', 'Rintis Ring Road', 'Mangga Walk'], CONDOS = ['The Lalang', 'Tembusu Heights', 'Casa Kelip', 'Ixora Quay'], ROADS = ['Jalan Kenari', 'Lorong Melur', 'Jalan Belimbing', 'Rintis Hill Road']
/** Listings change every three months and are the same each time you look within that period. */
export function listings(l: Life): Listing[] {
  const s = seeded(l.seed + Math.floor(l.month / 3) * 7919), up = (1 + R.growth) ** (l.month / 12), k = factor(l) || 1, out: Listing[] = []
  const add = (t: HomeType, how: Listing['how'], name: string, base: number, house = true) => { const cond = Math.round(range(s, 55, 98)), fl = 2 + Math.floor(s() * 11), price = Math.round(base * up * k * (0.9 + cond / 700 + (t.cls === 'landed' ? 0 : fl / 130)) / 1000) * 1000; out.push({ id: `${t.id}-${out.length}-${Math.floor(l.month / 3)}`, type: t.id, how, name, price, floor: fl, condition: house ? cond : 100, house, min: Math.round(price * range(s, 0.91, 0.985)) }) }
  for (const t of HOME_TYPES.filter(x => x.cls === 'hdb')) add(t, 'resale', `Blk ${100 + Math.floor(s() * 180)} ${pick(s, STREETS)}`, t.price)
  add(homeType('condo'), 'private', pick(s, CONDOS), homeType('condo').price); for (const t of HOME_TYPES.filter(x => x.cls === 'landed')) { add(t, 'private', `${1 + Math.floor(s() * 88)} ${pick(s, ROADS)}`, t.price); add(t, 'private', `Lot ${1 + Math.floor(s() * 88)}, ${pick(s, ROADS)}`, t.land!, false) }
  return out
}
export function launch(l: Life) { const s = seeded(l.seed + Math.floor(l.month / 3) * 31), up = (1 + R.growth * 0.6) ** (l.month / 12), [a, b] = R.bto.waitMonths; return ['Rintis Sails', 'Kampong Vista', 'Lakeside Weave', 'Tembusu Grove'].sort(() => s() - 0.5).slice(0, 2).map(name => ({ name, wait: Math.round(range(s, a, b)), k: range(s, 0.94, 1.1) * up * (factor(l) || 1) })) }
export function applyBto(l: Life, type: string, project: string, price: number, wait: number) { book(l, 'BTO application fee', -R.bto.fee); l.bto = { type, project, price, wait, stage: 'ballot', left: 1, queueNo: 0 }; say(l, `Applied for a new flat at ${project}`) }
export function drawBallot(l: Life, r: Rand) { const b = l.bto!, ok = sandbox(l) || r() < Math.min(0.97, R.bto.ballotChance + l.btoTries * R.bto.retryBonus); b.queueNo = ok ? 1 + Math.floor(r() * 180) : 600 + Math.floor(r() * 900); if (ok) { b.stage = 'choose'; l.btoTries = 0 } else { l.btoTries++; l.bto = null } return { ok, no: b.queueNo } }
export function bookFlat(l: Life, floor: number) { const b = l.bto!; b.price = Math.round(b.price * [0.96, 1, 1.05][floor] / 1000) * 1000; b.stage = 'building'; b.left = sandbox(l) ? 1 : b.wait; payOut(l, 'Flat booking fee', sandbox(l) ? 0 : R.bto.bookingFee); say(l, `Booked a flat at ${b.project}`) }
export function rentHome(l: Life, t: HomeType, name: string, r: Rand) { const h = newProperty(t.id, name, 0, startPlan(t.id), r), rent = Math.round(t.rent * factor(l)); Object.assign(h, { rented: true, rentCost: rent, condition: 85, since: l.month }); payOut(l, 'Rental deposit', rent); l.homes.push(h); l.homeId = h.id; say(l, `Moved into a ${t.name.toLowerCase()}`); return h }
export function endLease(l: Life, id: string) { const h = l.homes.find(x => x.id === id)!; for (const p of h.placed) l.bag[p.item] = (l.bag[p.item] ?? 0) + 1; l.homes = l.homes.filter(x => x !== h); if (l.homeId === id) l.homeId = 'family'; book(l, 'Rental deposit returned', h.rentCost); say(l, 'Ended a lease') }
export function saleOf(l: Life, h: Property) { const price = Math.round(h.value * (0.88 + h.condition / 800)), fee = Math.round(price * R.agentFee); return { price, fee, net: Math.round(price - fee - h.loan), why: h.tenant ? 'End the tenancy first' : h.works ? 'Finish the works first' : h.mop > 0 ? `After ${Math.ceil(h.mop / 12)} more year${h.mop > 12 ? 's' : ''} of occupation` : null } }
export function sell(l: Life, id: string) { const h = l.homes.find(x => x.id === id)!, s = saleOf(l, h); if (s.why) return; for (const p of h.placed) l.bag[p.item] = (l.bag[p.item] ?? 0) + 1; l.homes = l.homes.filter(x => x !== h); if (l.homeId === id) l.homeId = 'family'; book(l, `Sold ${h.name}`, s.net); say(l, `Sold ${h.name} for $${s.price.toLocaleString()}`); if (years(l.me.ageM) >= LEGACY.rightSize.age && !owned(l).length) l.downsize = { price: s.price, until: l.month + LEGACY.rightSize.months } }
export const letPrice = (l: Life, h: Property) => Math.round(homeType(h.type).rent * (factor(l) || 1) * (0.75 + h.condition / 400) * (1 + R.growth) ** (l.month / 24))
export const letBlock = (l: Life, h: Property) => h.rented ? 'You are renting this home' : l.homeId === h.id ? 'You live here' : h.mop > 0 ? 'After the occupation period' : h.works ? 'Finish the works first' : !h.plan.levels[0].items.some(i => i.t === 'bed') ? 'Nothing is built yet' : null
export function worksQuote(l: Life, h: Property, draft: Plan, cid: string) { const landed = homeType(h.type).cls === 'landed', c = CONTRACTORS.find(x => x.id === cid)!, raw = costOf(h.plan, draft, landed), base = raw.total, f = factor(l), permit = landed && base > 0 ? BUILD_COST.permit : 0, cost = Math.round((base * c.price + permit) * f), work = Math.max(1, Math.round(base / (landed ? BUILD_COST.perMonthLanded : BUILD_COST.perMonthFlat) * c.time)); return { raw, cost, permit: Math.round(permit * f), months: f === 0 ? 0 : work + (permit ? BUILD_COST.permitMonths : 0), contractor: c } }
export function startWorks(l: Life, id: string, draft: Plan, cid: string) {
  const h = l.homes.find(x => x.id === id)!, q = worksQuote(l, h, draft, cid)
  if (q.months === 0) { h.value += Math.round(q.raw.total * 0.6); h.plan = draft; h.quality = 100; return }
  payOut(l, `Works at ${h.name}`, q.cost); h.works = { plan: draft, left: q.months, total: q.months, by: cid, cost: q.cost }; say(l, `Hired ${q.contractor.name} for works at ${h.name}`)
}
/** Loan, rent, upkeep and value for one month. Runs inside the monthly settlement. */
export function propertyMonth(l: Life, r: Rand, auto: boolean) {
  const f = factor(l), free = sandbox(l), g = R.growth * phase(l).homes
  for (const h of l.homes) {
    const t = homeType(h.type), here = l.homeId === h.id
    if (h.rented) { if (!free) book(l, 'Rent', -h.rentCost); continue }
    h.value *= (1 + g) ** (1 / 12); if (h.mop > 0 && here) h.mop--
    if (h.loan > 0) { h.loan *= 1 + h.rate / 12; let pay = Math.min(h.loan, h.monthly); h.loan -= pay; const oa = Math.min(l.cpf.oa, pay); l.cpf.oa -= oa; pay -= oa; if (pay > 0.5) book(l, 'Mortgage payment', -pay); if (h.loan < 1) { h.loan = 0; h.monthly = 0; say(l, `Paid off ${h.name}`); l.queue.push({ kind: 'job', title: 'Mortgage free', text: `The last payment on ${h.name} has gone through. It is entirely yours.` }) } }
    if (!free) { book(l, 'Home maintenance', -Math.round(t.upkeep * f)); if (l.month % 12 === 0) book(l, 'Property tax', -Math.round(h.value * (h.tenant ? R.tax.letRate : R.tax.ownRate))) }
    if (h.tenant) { book(l, 'Rental income', h.tenant); l.ytdIncome += h.tenant }
    h.condition = clamp(h.condition - (h.tenant ? 0.45 : 0.3) * (1.5 - h.quality / 200), 20)
    if (h.works) { if (!auto && h.works.by === 'huat' && h.works.left === 2 && r() < 0.3) { h.works.left += 2; l.queue.push({ kind: 'notice', title: 'Works delayed', text: 'The contractor says the tiles are stuck at the port. Expect two more months.' }) } h.works.left--; if (h.works.left <= 0) { const w = h.works, c = CONTRACTORS.find(x => x.id === w.by)!; h.value += Math.round(w.cost * 0.6); h.plan = w.plan; h.quality = c.quality; h.condition = clamp(h.condition + 25); h.works = null; const top = Math.max(0, w.plan.levels.length); h.placed = h.placed.filter(p => (p.lv ?? 0) < top); say(l, `Works finished at ${h.name}`); l.queue.push({ kind: 'job', title: 'Your home is ready', text: `${c.name} hands back the keys to ${h.name}. ${c.quality > 90 ? 'The finish is flawless.' : c.quality > 70 ? 'It looks just like your plan.' : 'A few tiles are crooked, but it is yours.'} Go and walk through it.` }) } }
  }
  const b = l.bto; if (b && --b.left <= 0) { if (b.stage === 'ballot' && !l.queue.some(q => q.kind === 'ballot')) l.queue.push({ kind: 'ballot', title: 'Ballot results are out', text: `Your application for a ${homeType(b.type).name.toLowerCase()} at ${b.project} has been balloted.` }); if (b.stage === 'building') { b.stage = 'keys'; l.queue.push({ kind: 'keys', title: 'Your new flat is ready', text: `${b.project} is complete. Settle the payment and collect your keys.` }) } }
}
export function repair(l: Life, id: string) { const h = l.homes.find(x => x.id === id)!, c = repairCost(l, h); payOut(l, `Repairs at ${h.name}`, c); h.condition = 100 }
export const repairCost = (l: Life, h: Property) => Math.round((100 - h.condition) * (homeType(h.type).cls === 'landed' ? 160 : 45) * factor(l))
/** Daily lift from living somewhere nice. */
export const homeJoy = (l: Life) => { const h = myHome(l); return h && !h.works ? Math.min(12, joyOf(h.plan) * 0.35) * (h.condition / 100) * (h.quality / 100) : 0 }
