/** Retirement planning, wills, settling an estate, and what a family passes on. */
import { BUCKET, FEATS, HEIRLOOMS, LEGACY as G, RANKS } from '../config/legacy'
import { POLICY } from '../config/policy'
import { FINANCE } from '../config/finance'
import { calYear, monthlyCosts, netWorth, say, years } from './sim'
import { active, bizValue, recentProfit } from './company'
import { holdings } from './wealth'
import { householdCosts } from './household'
import { earn } from './fun'
import { fullName } from './sim'
import { makePerson } from './family'
import type { Rand } from './rng'
import type { Life, Person, Will } from './types'
const alive = (l: Life, ids: Person['rel'][]) => l.people.filter(p => p.alive && ids.includes(p.rel))
export const spouseOf = (l: Life) => l.love.stage === 'married' ? l.people.find(p => p.alive && p.id === l.love.partner) : undefined
export const childrenOf = (l: Life) => alive(l, ['son', 'daughter'])
/** People a will can name. */
export const beneficiaries = (l: Life) => l.people.filter(p => p.alive && p.line === 'family' && p.rel !== 'in-law' && p.rel !== 'relative')
// ---------- retirement ----------
export const payFrom = (l: Life) => l.payFrom
export function retirement(l: Life) {
  const y = years(l.me.ageM), C = POLICY.cpf, from = Math.max(y, l.payFrom), wait = Math.max(0, from - y), pot = l.cpf.ra + (y < C.retirementAccountAge ? l.cpf.sa + Math.min(l.cpf.oa, Math.max(0, C.retirementSum - l.cpf.sa)) : 0)
  const rows: [string, number][] = [['CPF payouts', pot * (1 + C.interest.ra) ** wait / C.payoutMonths * 1.35], ['Savings, drawn slowly', (l.cash + l.savings) * G.drawRate / 12], ['Investments, drawn slowly', holdings(l) * G.drawRate / 12], ['Rental income', l.homes.reduce((s, h) => s + (h.tenant || 0), 0)], ['Business profit', Math.max(0, active(l).reduce((s, b) => s + recentProfit(b), 0))]]
  const income = rows.reduce((s, r) => s + r[1], 0), spend = Math.max(900, monthlyCosts(l) + householdCosts(l) + 500); return { rows, income, spend, ready: Math.min(150, Math.round(income / spend * 100)), from }
}
export function topUp(l: Life, amt: number) { const a = Math.min(Math.max(0, l.cash), amt); if (a < 1) return 0; l.cash -= a; if (years(l.me.ageM) >= POLICY.cpf.retirementAccountAge) l.cpf.ra += a; else l.cpf.sa += a; l.ledger.unshift({ m: l.month, text: 'Retirement top-up', amt: -a }); return a }
export function checkBucket(l: Life) { if (l.me.ageM < G.retireFrom * 12) return; for (const b of BUCKET) if (!l.bucket.includes(b.id) && b.ok(l)) { l.bucket.push(b.id); l.fun.news.push(`Bucket list: ${b.name.toLowerCase()}. +15 stars`); earn(l, 15); say(l, `Bucket list: ${b.name.toLowerCase()}`) } }
// ---------- wills ----------
export const newWill = (l: Life): Will => ({ split: 'equal', shares: {}, charity: 0, homes: {}, biz: {}, heir: '', heirloom: heirloomToLeave(l)?.id ?? '', made: l.month })
export function signWill(l: Life, w: Will): boolean { const fee = l.mode === 'sandbox' ? 0 : G.willFee; if (l.cash < fee) return false; if (fee) { l.cash -= fee; l.ledger.unshift({ m: l.month, text: 'Will and witnesses', amt: -fee }) } const first = !l.will; l.will = { ...structuredClone(w), made: l.month }; if (first) say(l, 'Wrote a will'); return true }
/** Who gets what share of the money, in percent. Without a will this follows a simplified next-of-kin order. */
export function sharesFor(l: Life): { by: Record<string, number>; charity: number } {
  const by: Record<string, number> = {}, sp = spouseOf(l), kids = childrenOf(l), W = l.will, even = (ps: Person[], pct: number) => ps.forEach(p => { by[p.id] = (by[p.id] ?? 0) + pct / ps.length })
  if (W) {
    const rest = 100 - W.charity, named = beneficiaries(l).filter(p => (W.shares[p.id] ?? 0) > 0)
    if (W.split === 'custom' && named.length) { const sum = named.reduce((s, p) => s + W.shares[p.id], 0); named.forEach(p => { by[p.id] = W.shares[p.id] / sum * rest }) }
    else if (W.split === 'partner' && sp) by[sp.id] = rest
    else { const all = [...(sp ? [sp] : []), ...kids]; if (all.length) even(all, rest); else even(nextOfKin(l), rest) }
    return { by, charity: W.charity }
  }
  if (sp && kids.length) { by[sp.id] = 50; even(kids, 50) } else if (sp) { const par = alive(l, ['mother', 'father']); by[sp.id] = par.length ? 50 : 100; if (par.length) even(par, 50) } else even(nextOfKin(l), 100)
  return { by, charity: 0 }
}
function nextOfKin(l: Life): Person[] { for (const g of [['son', 'daughter'], ['grandson', 'granddaughter'], ['mother', 'father'], ['brother', 'sister'], ['niece', 'nephew'], ['grandmother', 'grandfather'], ['aunt', 'uncle', 'cousin']] as Person['rel'][][]) { const a = alive(l, g); if (a.length) return a } return [] }
export interface Estate { rows: [string, number][]; pool: number; fraction: number; money: number; investments: number; homes: string[]; biz: string[]; sold: string[]; gifts: { id: string; value: number; what: string[] }[]; charity: number; forgiven: number; leftOut: string[] }
/** Works out exactly what happens to everything `l.me` owned if `heirId` carries the story on. */
export function settle(l: Life, heirId: string): Estate {
  const W = l.will, S = sharesFor(l), ok = (id?: string) => id === 'sell' || !!l.people.find(p => p.id === id && p.alive), owned = l.homes.filter(h => !h.rented), biz = active(l), soft = l.mode === 'sandbox' ? 0 : l.mode === 'cozy' ? 0.5 : 1
  const cash = l.cash + l.savings, cpf = l.cpf.oa + l.cpf.sa + l.cpf.ma + l.cpf.ra, cover = l.cover.life ? FINANCE.life.payout : 0, debts = l.studyLoan + (l.card?.owed ?? 0) + (l.loan?.owed ?? 0)
  const rows: [string, number][] = [['Cash and savings', cash], ['CPF', cpf]]; if (cover) rows.push(['Life insurance', cover]); if (debts > 0.5) rows.push(['Loans and card repaid', -debts])
  let pool = cash + cpf + cover - debts, inv = holdings(l); const homes: string[] = [], keepBiz: string[] = [], sold: string[] = [], gifts = new Map<string, { id: string; value: number; what: string[] }>(), give = (id: string, value: number, what: string) => { const g = gifts.get(id) ?? { id, value: 0, what: [] }; g.value += value; if (what) g.what.push(what); gifts.set(id, g) }
  const sellHome = (h: Life['homes'][0]) => { const v = Math.round(h.value * (1 - G.homeSaleCost)); pool += v; sold.push(h.name); rows.push([`${h.name}, sold`, v]) }
  for (const h of owned) { const to = W ? ok(W.homes[h.id]) ? W.homes[h.id] : heirId : h.id === l.homeId || owned.length === 1 ? heirId : 'sell'; if (to === 'sell') sellHome(h); else if (to === heirId) homes.push(h.id); else give(to, h.value, h.name) }
  for (const b of biz) { const to = W && ok(W.biz[b.id]) ? W.biz[b.id] : heirId; if (to === 'sell') { const v = Math.max(0, bizValue(b)); pool += v; sold.push(b.name); rows.push([`${b.name}, sold`, v]) } else if (to === heirId) keepBiz.push(b.id); else give(to, Math.max(0, bizValue(b)), b.name) }
  const paper = Math.round(Math.max(0, pool + inv) * (W ? G.adminWithWill : G.adminNoWill) * soft), funeral = Math.round(G.funeral * soft); if (funeral) rows.push(['Funeral', -funeral]); if (paper) rows.push([W ? 'Estate paperwork' : 'Estate paperwork, no will', -paper]); pool -= funeral + paper
  // debts come out of what was owned, and never fall on the family
  if (pool < 0 && inv > 0) { const x = Math.min(inv, -pool); inv -= x; pool += x; rows.push(['Investments sold to pay bills', x]) }
  for (const id of [...keepBiz]) if (pool < 0) { const b = l.biz.find(x => x.id === id)!, v = Math.max(0, bizValue(b)); keepBiz.splice(keepBiz.indexOf(id), 1); pool += v; sold.push(b.name); rows.push([`${b.name}, sold to pay bills`, v]) }
  for (const id of [...homes].sort(a => a === l.homeId ? 1 : -1)) if (pool < 0) { homes.splice(homes.indexOf(id), 1); sellHome(l.homes.find(h => h.id === id)!) }
  const forgiven = pool < 0 ? Math.round(-pool) : 0; if (forgiven) rows.push(['Unpaid debts, written off', forgiven]); pool = Math.max(0, pool)
  const pct = S.by[heirId] ?? 0, charity = Math.round((pool + inv) * S.charity / 100); for (const [id, p] of Object.entries(S.by)) if (id !== heirId && p > 0) give(id, Math.round((pool + inv) * p / 100), '')
  const got = new Set([...gifts.values()].filter(g => g.value > 500).map(g => g.id)), expect = new Set([...(spouseOf(l) ? [spouseOf(l)!.id] : []), ...childrenOf(l).map(p => p.id)]), leftOut = pool + inv > 5000 ? [...expect].filter(id => id !== heirId && !got.has(id)) : []
  return { rows, pool, fraction: pct / 100, money: Math.round(pool * pct / 100), investments: Math.round(inv * pct / 100), homes, biz: keepBiz, sold, gifts: [...gifts.values()], charity, forgiven, leftOut }
}
/** When a relative who inherited earlier dies, their share comes back down the family. */
export function passDown(l: Life, p: Person): number {
  const w = p.wealth ?? 0; if (w < 1) return 0; p.wealth = 0; const sibs = alive(l, ['brother', 'sister']).length, kids = childrenOf(l).length
  const part = ['mother', 'father'].includes(p.rel) ? 1 / (1 + sibs) : ['husband', 'wife'].includes(p.rel) ? (kids ? 0.5 : 1) : ['grandmother', 'grandfather'].includes(p.rel) && !alive(l, ['mother', 'father']).length ? 1 / (1 + sibs) : ['brother', 'sister', 'son', 'daughter'].includes(p.rel) && !l.people.some(k => k.alive && k.parent === p.id) ? 1 / (1 + sibs) : 0
  return Math.round(w * part)
}
export const availableHeirlooms = (l: Life) => HEIRLOOMS.filter(h => !l.heirlooms.some(x => x.id === h.id) && h.ok(l))
export const heirloomToLeave = (l: Life) => { const a = availableHeirlooms(l); return a.find(h => h.id === l.will?.heirloom) ?? a.slice(1).find(Boolean) ?? a[0] }
// ---------- family achievements ----------
const LIST = FEATS({ worth: l => netWorth(l), ready: l => retirement(l).ready })
export const feats = LIST
export function checkFeats(l: Life) { for (const f of LIST) if (!l.feats.some(x => x.id === f.id) && f.ok(l)) { l.feats.push({ id: f.id, by: l.me.given, year: calYear(l) }); l.fun.news.push(`Family achievement: ${f.name}`); earn(l, f.pts) } }
export const legacyPoints = (l: Life) => l.feats.reduce((s, x) => s + (LIST.find(f => f.id === x.id)?.pts ?? 0), 0)
export const legacyRank = (l: Life) => { const p = legacyPoints(l), i = RANKS.reduce((k, r, n) => p >= r[0] ? n : k, 0); return { points: p, name: RANKS[i][1], next: RANKS[i + 1] as [number, string] | undefined, from: RANKS[i][0] } }
/** So a family never has to end: a distant cousin answers the letter. */
export function distantCousin(l: Life, r: Rand): Person { const p = makePerson(r, l.culture, 'cousin', (19 + Math.floor(r() * 8)) * 12, r() < 0.5 ? 'female' : 'male', { line: 'family', bond: 40, job: undefined }); l.people.push(p); return p }
export const epitaph = (l: Life) => { const c = l.fun.count, best = Object.entries({ 'fed half the estate': l.skills.cooking, 'knew everyone’s name': l.skills.social, 'never skipped a workout': l.skills.fitness, 'always had a song ready': l.skills.creativity, 'had read every book in the house': l.skills.knowledge }).sort((a, b) => b[1] - a[1])[0]; return `${fullName(l)} ${(c.orb ?? 0) > 200 ? 'chased every star in town' : l.album.length > 12 ? 'saw a good part of the world' : l.community > 80 ? 'was there whenever a neighbour called' : best[0]}.` }
