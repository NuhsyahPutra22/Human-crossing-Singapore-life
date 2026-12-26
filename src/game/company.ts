/** Running businesses: opening, trading each month, staff, suppliers, reviews and growth. Pure functions over Life. */
import { BIZ, CAMPAIGNS, COMPANY as C, REVIEWS, SUPPLIERS, bizType, type BizType } from '../config/business'
import type { Business, Life, Staff } from './types'
import { book, say, years } from './sim'
import { randomGiven, randomLook } from './family'
import { payOut } from './property'
import { SITES, site } from '../config/districts'
import { phase } from './wealth'
import { clamp, pick, range, uid, type Rand } from './rng'
const scale = (l: Life) => l.mode === 'sandbox' ? 0 : l.mode === 'cozy' ? 0.6 : 1
export const active = (l: Life) => l.biz.filter(b => !b.closed)
export const startCost = (l: Life, t: BizType) => Math.round((t.setup + t.licence + C.registration + t.rent * 2) * scale(l))
export function openBlock(l: Life, t: BizType): string | null { if (years(l.me.ageM) < C.minAge) return `From age ${C.minAge}`; if (l.ns.phase === 'serving') return 'After your service'; if (active(l).length >= C.maxBusinesses) return `You already run ${C.maxBusinesses} businesses`; if (l.cash + l.savings < startCost(l, t)) return 'Not enough saved yet'; return null }
/** Where each outlet is. Older saves had every outlet in Rintis. */
export const sitesOf = (b: Business): string[] => { const s = b.sites ?? []; return Array.from({ length: b.outlets }, (_, i) => s[i] ?? 'town') }
const kindOf = (b: Business) => bizType(b.type).kind
export const pull = (b: Business) => { const k = kindOf(b); return k === 'home' ? 1 : sitesOf(b).reduce((s, x) => s + site(x)[k], 0) / b.outlets }
export const rentAt = (b: Business) => kindOf(b) === 'home' ? 1 : sitesOf(b).reduce((s, x) => s + site(x).rent, 0) / b.outlets
/** Units left to rent in a district. Each outlet of yours takes one. */
export const unitsFree = (l: Life, id: string) => site(id).units - active(l).filter(b => kindOf(b) !== 'home').reduce((n, b) => n + (sitesOf(b).includes(id) ? 1 : 0), 0)
export function openBiz(l: Life, typeId: string, name: string, extra: number, r: Rand, where = 'town'): Business {
  const t = bizType(typeId), cost = startCost(l, t); payOut(l, `Set up ${name}`, cost); if (extra > 0) payOut(l, `Capital for ${name}`, extra)
  const b: Business = { id: uid(r), type: typeId, name, outlets: 1, cash: extra + (l.mode === 'sandbox' ? 50000 : 0), stock: Math.round(t.customers * 0.4), auto: true, supplier: 'steady', deal: 0, dealAt: -99, price: 1, ads: t.setup < 2000 ? 0 : 1, buzz: 26 + l.skills.social * 0.15, rating: 3.6, reviews: [], staff: [], books: [], opened: l.month, wait: t.kind === 'food' && l.mode !== 'sandbox' ? C.foodWait : 0, boost: 0, worked: false, size: 1, red: 0, year: 0, closed: false, sites: [where] }
  l.biz.push(b); say(l, `Opened ${name}`); return b
}
export const supplier = (b: Business) => SUPPLIERS.find(s => s.id === b.supplier)!
export const goodsCost = (b: Business) => { const t = bizType(b.type); return t.ticket * t.goods * supplier(b).price * (1 - b.deal) }
/** Expected customers next month if you can serve them all. */
export function demand(l: Life, b: Business) { const t = bizType(b.type), season = t.kind === 'shop' || t.kind === 'home' || t.kind === 'food' ? ([0, 1, 2, 10, 11].includes(l.month % 12) ? 1.1 : 0.97) : 1; return Math.round(t.customers * b.outlets * b.size * (0.22 + b.buzz / 100 * 0.95) * (0.35 + b.rating / 5 * 0.85) * Math.max(0.15, 1 - (b.price - 1) * 1.9) * phase(l).demand * season * pull(b)) }
export const capacity = (l: Life, b: Business) => { const t = bizType(b.type), team = b.staff.reduce((s, p) => s + 0.6 + p.skill / 180 + (p.mood - 60) / 400, 0), me = l.job && !l.job.partTime ? 0.35 : 1 / Math.max(1, active(l).length); return Math.round(t.capacity * (team + me * (0.75 + l.skills[t.skill] / 250 + b.boost * 0.35))) }
export const payroll = (b: Business) => b.staff.reduce((s, p) => s + p.wage * (1 + C.employerCpf), 0)
export const bizRent = (l: Life, b: Business) => bizType(b.type).rent * b.outlets * scale(l) * rentAt(b)
export function forecast(l: Life, b: Business) { const t = bizType(b.type), served = Math.min(demand(l, b), capacity(l, b)), sales = served * t.ticket * b.price, goods = served * goodsCost(b), other = sales * C.utilities + CAMPAIGNS[b.ads].cost * b.outlets * (scale(l) || 1); return { served, sales, goods, pay: payroll(b), rent: bizRent(l, b), other, profit: Math.round(sales - goods - payroll(b) - bizRent(l, b) - other) } }
export const recentProfit = (b: Business) => { const x = b.books.slice(0, 6); return x.length ? x.reduce((s, m) => s + m.profit, 0) / x.length : 0 }
export const bizValue = (b: Business) => b.closed ? 0 : Math.round(Math.max(bizType(b.type).setup * 0.2 * b.outlets, recentProfit(b) * C.saleMonths) + b.cash)
export function restock(b: Business, customers: number): boolean { const cost = customers * goodsCost(b); if (b.cash < cost) return false; b.cash -= cost; b.stock += customers; return true }
export function applicants(l: Life, b: Business, r: Rand): Staff[] { const t = bizType(b.type); return Array.from({ length: 3 }, (_, i) => { const sex = r() < 0.5 ? 'female' as const : 'male' as const, skill = Math.round(range(r, 28, 60) + i * 14); return { id: uid(r), given: randomGiven(r, 'mixed', sex), sex, look: randomLook(r, 'mixed', sex), skill, mood: 70, wage: Math.round(t.wage * (0.82 + skill / 210) / 10) * 10 } }) }
export function hireStaff(b: Business, s: Staff) { b.staff.push(s) }
export const expandCost = (l: Life, b: Business) => Math.round((bizType(b.type).setup * C.expansion + bizType(b.type).rent * 2) * scale(l))
export function expandBlock(l: Life, b: Business): string | null { const t = bizType(b.type); if (b.outlets >= C.maxOutlets) return 'You are at the largest size'; if (l.month - b.opened < 6) return 'After your first six months'; if (b.rating < 3.7) return 'Get your rating to 3.7 first'; if (b.cash < expandCost(l, b)) return `Needs $${expandCost(l, b).toLocaleString()} in the business account`; void t; return null }
export function expand(l: Life, b: Business, where = 'town') { b.cash -= expandCost(l, b); b.sites = [...sitesOf(b), where]; b.outlets++; b.buzz = clamp(b.buzz + 6); say(l, `${b.name} opened outlet number ${b.outlets}${kindOf(b) === 'home' ? '' : `, in ${site(where).name}`}`) }
export function dealChance(l: Life, b: Business, ask: number) { return clamp(0.92 - ask * 5.2 + l.skills.social / 260 + Math.min(0.2, b.books.length / 60) + (b.outlets - 1) * 0.05, 0.04, 0.97) }
export function draw(l: Life, b: Business, amt: number) { const a = amt > 0 ? Math.min(amt, Math.max(0, b.cash)) : -Math.min(-amt, Math.max(0, l.cash)); if (!a) return; b.cash -= a; book(l, a > 0 ? `Paid to you by ${b.name}` : `Put into ${b.name}`, a) }
export function sellBiz(l: Life, id: string) { const b = l.biz.find(x => x.id === id)!, v = bizValue(b); b.closed = true; book(l, v >= 0 ? `Sold ${b.name}` : `Closed ${b.name}, debts paid`, v); b.cash = 0; b.staff = []; say(l, v >= 0 ? `Sold ${b.name} for $${v.toLocaleString()}` : `Closed ${b.name}`) }
export function workShift(l: Life, b: Business, score: number) { b.worked = true; b.boost = clamp(b.boost * 0.5 + score * 0.6, 0, 1); b.rating = clamp(b.rating + (score - 0.5) * 0.12, 1, 5); const t = bizType(b.type); l.skills[t.skill] = clamp(l.skills[t.skill] + 1.2); l.needs.energy = clamp(l.needs.energy - 20); l.needs.hunger = clamp(l.needs.hunger - 14); l.needs.stress = clamp(l.needs.stress + 6) }
export function bizMonth(l: Life, r: Rand, auto: boolean) {
  for (const b of active(l)) {
    const t = bizType(b.type); if (b.wait > 0) { b.wait--; b.cash -= bizRent(l, b); if (!b.wait) l.queue.push({ kind: 'notice', title: `${b.name} is open`, text: 'The food licence is approved, the shutters are up and somebody has already asked if you deliver.' }); continue }
    const S = supplier(b), want = demand(l, b), cap = capacity(l, b); let goods = 0
    if (b.auto) { const need = Math.max(0, Math.min(want, cap) * 1.06 - b.stock), late = r() < S.late, get = Math.round(need * (late ? 0.55 : 1)), unit = goodsCost(b), can = Math.max(0, Math.min(get, Math.floor((b.cash + 4000) / Math.max(0.01, unit)))); b.stock += can; goods = can * unit; b.cash -= goods }
    const served = Math.max(0, Math.min(want, cap, Math.floor(b.stock))); b.stock -= served; if (t.spoil) b.stock *= 1 - t.spoil; b.stock = Math.round(b.stock)
    const sales = served * t.ticket * b.price, pay = payroll(b), rent = bizRent(l, b), other = sales * C.utilities + CAMPAIGNS[b.ads].cost * b.outlets * (scale(l) || 1), profit = Math.round(sales - (b.auto ? goods : served * goodsCost(b)) - pay - rent - other); b.cash += sales - pay - rent - other; b.year += profit
    b.books.unshift({ m: l.month, sales, goods: b.auto ? goods : served * goodsCost(b), pay, rent, other, profit, served, lost: want - served }); b.books.length = Math.min(b.books.length, 24)
    const lostStock = served >= Math.floor(b.stock + served) - 1 && served < Math.min(want, cap) * 0.92, slow = cap < want * 0.86, skill = b.staff.length ? b.staff.reduce((s, p) => s + p.skill, 0) / b.staff.length : 40 + l.skills[t.skill] * 0.5
    const aim = 1.7 + S.quality / 100 * 1.6 + skill / 100 * 1.1 + b.boost * 0.7 - Math.max(0, b.price - 1) * 2.4 + Math.max(0, 1 - b.price) * 0.8 - (slow ? 0.5 : 0) - (lostStock ? 0.4 : 0); b.rating = clamp(b.rating + (aim - b.rating) * 0.16 + (r() - 0.5) * 0.1, 1, 5)
    const kind = slow ? 'slow' : lostStock ? 'stock' : b.price > 1.14 ? 'price' : S.quality < 60 && r() < 0.5 ? 'quality' : b.rating > 3.8 ? 'good' : 'mid', stars = Math.round(clamp(b.rating + (r() - 0.4) * 1.3, 1, 5)); b.reviews.unshift({ stars, text: pick(r, REVIEWS[stars >= 4 && !['slow', 'stock'].includes(kind) ? 'good' : kind]) }); b.reviews.length = Math.min(b.reviews.length, 8)
    b.buzz = clamp(b.buzz * 0.965 + CAMPAIGNS[b.ads].buzz * 0.42 + (b.rating - 3) * 2.1 + (served > 0 ? 0.6 : 0), 5, 100); b.boost *= auto ? 0.95 : 0.7; if (t.growth) b.size = Math.min(12, b.size * (1 + t.growth * (b.rating - 2.8)))
    for (const p of [...b.staff]) { const fair = t.wage * (0.82 + p.skill / 210); p.skill = Math.min(100, p.skill + 0.5); p.mood = clamp(p.mood + (p.wage - fair) / fair * 14 + (slow ? -2.2 : 0.7) + (b.boost > 0.4 ? 0.6 : 0)); if (p.mood < 18 && r() < 0.35) { b.staff = b.staff.filter(x => x !== p); l.queue.push({ kind: 'notice', title: `${p.given} resigns`, text: `${p.given} is leaving ${b.name}. “I liked the people, but the hours and pay did not add up.”` }) } }
    if (l.month % 12 === 11) { const tax = Math.max(0, Math.round((b.year - C.taxFree) * C.taxRate)); if (tax && l.mode !== 'sandbox') b.cash -= tax; b.year = 0 }
    if (l.mode === 'sandbox') b.cash = Math.max(b.cash, 50000)
    b.red = b.cash < 0 ? b.red + 1 : 0
    if (b.red === 1 && !auto) l.queue.push({ kind: 'notice', title: `${b.name} is out of cash`, text: 'Bills went out and there was not enough to cover them. Put money in, cut costs or raise prices in the Towkay app within three months.' })
    if (b.red >= C.warnMonths) { const debt = Math.min(-b.cash, l.cash + l.savings); if (auto && debt < (l.cash + l.savings) * 0.25 && recentProfit(b) > -500) { payOut(l, `Rescued ${b.name}`, debt); b.cash += debt; b.red = 0 } else { b.closed = true; b.staff = []; payOut(l, `Closing bills, ${b.name}`, debt); b.cash = 0; l.queue.push({ kind: 'notice', title: `${b.name} closes`, text: 'You take down the sign yourself. Plenty of good towkays closed their first shop. What you learned stays with you.' }); say(l, `Closed ${b.name}`) } }
  }
}
export const staffNeeded = (l: Life, b: Business) => Math.max(0, Math.ceil((demand(l, b) - capacity(l, b)) / (bizType(b.type).capacity * 0.9)))
export { BIZ, SITES }
