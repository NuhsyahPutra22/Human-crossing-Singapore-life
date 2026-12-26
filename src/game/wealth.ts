/** The wider economy, investments, and owning vehicles. Pure functions over Life. */
import { ASSETS, INVEST, PHASES, type PhaseId } from '../config/economy'
import { TRANSPORT as T, vehicleType, type VClass } from '../config/transport'
import type { Econ, Licence, Life, Vehicle } from './types'
import { book, isStudent, say, years } from './sim'
import { payOut } from './property'
import { clamp, pick, range, uid, type Rand } from './rng'
export const newEcon = (): Econ => ({ phase: 'steady', left: 20, news: PHASES.steady.news[0], price: Object.fromEntries(ASSETS.map(a => [a.id, a.start])), hist: Object.fromEntries(ASSETS.map(a => [a.id, [a.start]])), coe: { car: T.coe.car.start, bike: T.coe.bike.start } })
export const newLicence = (): Licence => ({ theory: false, lessons: { car: 0, bike: 0 }, car: false, bike: false })
export const phase = (l: Life) => PHASES[l.econ.phase]
const gauss = (r: Rand) => Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(6.2832 * r())
export function econMonth(l: Life, r: Rand) {
  const E = l.econ; if (--E.left <= 0) { const was = E.phase; E.phase = pick(r, PHASES[was].next) as PhaseId; E.left = Math.round(range(r, ...PHASES[E.phase].months)); E.news = pick(r, PHASES[E.phase].news) }
  const mood = gauss(r)
  for (const a of ASSETS) { const step = a.growth / 12 + PHASES[E.phase].drift * a.beta + a.vol * (mood * Math.min(1, Math.abs(a.beta)) * 0.6 * Math.sign(a.beta || 1) + gauss(r) * 0.75) - a.vol ** 2 / 2; E.price[a.id] = Math.max(a.start * 0.04, E.price[a.id] * Math.exp(step)); const h = E.hist[a.id]; h.push(+E.price[a.id].toFixed(3)); if (h.length > 48) h.shift(); const u = l.invest[a.id]?.units; if (u && a.yield && l.month % 3 === 0) book(l, `Income from ${a.name}`, u * E.price[a.id] * a.yield / 4) }
  for (const k of ['car', 'bike'] as const) { const c = T.coe[k]; E.coe[k] = Math.round(clamp(E.coe[k] * (1 + gauss(r) * c.vol + (c.start - E.coe[k]) / c.start * 0.05 + (E.phase === 'boom' ? 0.012 : E.phase === 'slump' ? -0.02 : 0)), c.lo, c.hi)) }
}
export const holdings = (l: Life) => Object.entries(l.invest).reduce((s, [k, h]) => s + h.units * (l.econ.price[k] ?? 0), 0)
export function invest(l: Life, id: string, amount: number): boolean {
  if (years(l.me.ageM) < INVEST.minAge) return false; const p = l.econ.price[id], a = ASSETS.find(x => x.id === id)!
  if (amount > 0) { if (amount < INVEST.minBuy || amount > l.cash + 0.01) return false; const h = l.invest[id] ??= { units: 0, cost: 0 }; book(l, `Bought ${a.name}`, -amount); h.units += amount * (1 - INVEST.fee) / p; h.cost += amount; return true }
  const h = l.invest[id]; if (!h) return false; const part = Math.min(1, -amount / (h.units * p)); book(l, `Sold ${a.name}`, h.units * part * p * (1 - INVEST.fee)); h.units *= 1 - part; h.cost *= 1 - part; if (h.units * p < 0.5) delete l.invest[id]; return true
}
// ---------- getting around ----------
export const fareKind = (l: Life) => isStudent(l) ? 'student' as const : years(l.me.ageM) >= 60 ? 'senior' as const : 'adult' as const
export const transitCost = (l: Life) => l.pass ? T.monthly.pass[fareKind(l)] : l.vehicles.length ? T.monthly.withVehicle : T.monthly.payg[fareKind(l)]
export const freeRide = (l: Life) => l.pass || years(l.me.ageM) < 7
export const vehicleValue = (l: Life, v: Vehicle) => { const t = vehicleType(v.type); return Math.round(t.price * Math.max(0.12, (1 - T.depreciation) ** (l.month - v.bought)) * (0.6 + v.cond / 250) + (v.paid - t.price) * Math.max(0, v.coeLeft / T.coeMonths) * 0.75) }
export function vehicleCosts(v: Vehicle | { type: string; loan?: number; monthly?: number }) { const t = vehicleType(v.type); return { tax: t.roadTax / 12, insurance: t.insurance / 12, energy: t.energy, parking: T.parking[t.cls], upkeep: t.upkeep, loan: v.loan ? v.monthly ?? 0 : 0 } }
export const runningCost = (v: Parameters<typeof vehicleCosts>[0]) => Math.round(Object.values(vehicleCosts(v)).reduce((a, b) => a + b, 0))
export function vehicleBlock(l: Life, typeId: string): string | null { const t = vehicleType(typeId); if (l.mode === 'sandbox') return null; if (!l.licence[t.cls]) return `Needs a ${t.cls === 'car' ? 'car' : 'motorcycle'} licence`; if (l.vehicles.length >= 3) return 'You already own three vehicles'; return null }
export function vehicleQuote(l: Life, typeId: string, loan: boolean) { const t = vehicleType(typeId), free = l.mode === 'sandbox', coe = l.econ.coe[t.cls], total = free ? 0 : t.price + coe, borrow = loan && !free ? Math.round(total * (1 - T.downPayment)) : 0, i = T.loanRate / 12, monthly = borrow ? Math.ceil(borrow * i / (1 - (1 + i) ** -T.loanMonths)) : 0; return { price: free ? 0 : t.price, coe: free ? 0 : coe, total, borrow, monthly, upfront: total - borrow, ok: l.cash + l.savings >= total - borrow } }
export function buyVehicle(l: Life, typeId: string, loan: boolean, r: Rand): boolean { const q = vehicleQuote(l, typeId, loan), t = vehicleType(typeId); if (!q.ok || vehicleBlock(l, typeId)) return false; payOut(l, t.name, q.upfront); l.vehicles.push({ id: uid(r), type: typeId, coeLeft: T.coeMonths, bought: l.month, paid: t.price + l.econ.coe[t.cls], cond: 100, loan: q.borrow, monthly: q.monthly }); say(l, `Bought a ${t.name}`); return true }
export function sellVehicle(l: Life, id: string) { const v = l.vehicles.find(x => x.id === id)!; book(l, `Sold ${vehicleType(v.type).name}`, l.mode === 'sandbox' ? 0 : vehicleValue(l, v) - v.loan); l.vehicles = l.vehicles.filter(x => x !== v) }
export function renewCoe(l: Life, id: string): boolean { const v = l.vehicles.find(x => x.id === id)!, c = l.econ.coe[vehicleType(v.type).cls]; if (l.cash + l.savings < c) return false; payOut(l, 'COE renewal', c); v.coeLeft += T.coeMonths; v.paid = vehicleType(v.type).price + c; return true }
export const serviceCost = (v: Vehicle) => Math.round((100 - v.cond) * vehicleType(v.type).upkeep * 0.09)
export function vehicleMonth(l: Life, r: Rand) {
  if (l.mode === 'sandbox') return
  for (const v of [...l.vehicles]) { const t = vehicleType(v.type), c = vehicleCosts(v); book(l, `Running costs, ${t.name}`, -Math.round(c.tax + c.insurance + c.energy + c.parking + c.upkeep)); if (v.loan > 0) { v.loan *= 1 + T.loanRate / 12; const p = Math.min(v.loan, v.monthly); v.loan -= p; book(l, 'Vehicle loan', -p); if (v.loan < 1) v.loan = 0 } v.cond = clamp(v.cond - range(r, 0.3, 1.1), 15)
    if (--v.coeLeft <= 0) { const scrap = Math.round(t.price * T.scrap * 0.4); l.vehicles = l.vehicles.filter(x => x !== v); book(l, `Scrapped ${t.name}`, scrap - v.loan); l.queue.push({ kind: 'notice', title: 'COE expired', text: `Ten years are up for your ${t.name}, so it has gone to the scrapyard. You get $${scrap.toLocaleString()} back. Renew earlier next time if you want to keep a vehicle.` }) } else if (v.coeLeft === 6) l.queue.push({ kind: 'notice', title: 'COE ending soon', text: `Your ${t.name} has six months of COE left. Renew it in the Jalan app, or sell it while it still has value.` }) }
}
export const licenceNext = (l: Life, k: VClass): 'theory' | 'lesson' | 'test' | 'done' => l.licence[k] ? 'done' : !l.licence.theory ? 'theory' : l.licence.lessons[k] < T.lessonsNeeded ? 'lesson' : 'test'
