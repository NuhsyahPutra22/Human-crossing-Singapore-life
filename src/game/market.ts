/** Making goods, today's prices, and trading at the community market. Pure functions over a Life. */
import { MAKES, MARKET as K, SELLERS, makeOf } from '../config/market'
import { book } from './sim'
import { phase } from './wealth'
import { earn, track } from './fun'
import { clamp, seeded } from './rng'
import type { Life } from './types'
const hash = (s: string) => { let h = 11; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h }
/** What shoppers in this district think a good is worth today. */
export function worth(l: Life, id: string, area: string) { const m = makeOf(id), r = seeded(l.seed + l.day * 57 + hash(id + area))(), taste = m.loves === area ? K.loved : m.cool === area ? K.cool : 1; return Math.max(1, Math.round(m.price * taste * (1 + (r * 2 - 1) * K.swing) * (0.75 + phase(l).demand * 0.25) * 2) / 2) }
export const canMake = (l: Life, id: string): string | null => { const m = makeOf(id); if (l.me.ageM < K.minAge * 12) return `From age ${K.minAge}`; if (l.skills[m.skill] < m.need) return `Needs ${m.skill} ${m.need}`; if (l.minute + m.minutes > 23 * 60) return 'Too late today'; if (l.needs.energy < 12) return 'You are too tired'; if (l.cash < m.cost) return 'Not enough for materials'; return null }
export function make(l: Life, id: string): number { if (canMake(l, id)) return 0; const m = makeOf(id), n = m.batch + (l.skills[m.skill] > m.need + 35 ? 1 : 0); book(l, `Materials: ${m.name.toLowerCase()}`, -m.cost); l.goods[id] = (l.goods[id] ?? 0) + n; l.skills[m.skill] = clamp(l.skills[m.skill] + 1.2); l.needs.energy = clamp(l.needs.energy - m.minutes / 9); track(l, 'make', n); return n }
/** How many a stall sells: price against today's worth, footfall, your name in the market and how well you served. */
export function sell(l: Life, area: string, price: Record<string, number>, score: number) {
  const out: { id: string; n: number; each: number }[] = [], crowd = K.footfall * (0.55 + score * 0.65) * (1 + l.marketRep / 130), kinds = Object.keys(l.goods).filter(id => l.goods[id] > 0)
  for (const id of kinds) { const each = price[id] ?? worth(l, id, area), ratio = each / worth(l, id, area), want = crowd / Math.sqrt(kinds.length) * Math.max(0, 1.75 - ratio) / (1 + makeOf(id).price / 26), n = Math.min(l.goods[id], Math.round(want)); if (n > 0) { l.goods[id] -= n; out.push({ id, n, each }) } }
  const total = out.reduce((s, x) => s + x.n * x.each, 0), n = out.reduce((s, x) => s + x.n, 0); if (total) book(l, 'Market stall sales', total); l.marketDay = l.day; l.marketRep = clamp(l.marketRep + 1.5 + score * 3.5); if (n) { track(l, 'sold', n); l.fun.sold = (l.fun.sold ?? 0) + n; earn(l, 2) } return { out, total, n }
}
export interface Offer { key: string; who: string; id: string; price: number; left: number }
/** Residents who set up stalls today. Buy low in one district and sell where people love it. */
export function residents(l: Life, area: string): Offer[] { const r = seeded(l.seed + l.day * 211 + hash(area)), pool = [...MAKES].sort(() => r() - 0.5).slice(0, K.sellers); return pool.map((m, i) => { const key = `${l.day}:${area}:${i}`; return { key, who: SELLERS[(hash(area) + l.day + i * 3) % SELLERS.length], id: m.id, price: Math.max(1, Math.round(worth(l, m.id, area) * (0.72 + r() * 0.24) * 2) / 2), left: Math.max(0, 2 + Math.floor(r() * 5) - (l.bought[key] ?? 0)) } }) }
export function buyFrom(l: Life, area: string, key: string): boolean { const o = residents(l, area).find(x => x.key === key); if (!o || o.left < 1 || l.cash < o.price) return false; book(l, `Bought from ${o.who}`, -o.price); for (const k of Object.keys(l.bought)) if (!k.startsWith(l.day + ':')) delete l.bought[k]; l.bought[key] = (l.bought[key] ?? 0) + 1; l.goods[o.id] = (l.goods[o.id] ?? 0) + 1; track(l, 'trade'); return true }
/** The best tip a district's regular can give today. */
export function tip(l: Life, area: string): string { const best = MAKES.map(m => ({ m, k: worth(l, m.id, area) / m.price })).sort((a, b) => b.k - a.k)[0]; return `${best.m.name} is hot here today. People will pay about $${worth(l, best.m.id, area).toFixed(2)}` }
