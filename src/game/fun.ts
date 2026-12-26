/** Stars, daily missions and dress-up. Pure functions over a Life. */
import { FUN, QUESTS, UNLOCKS } from '../config/fun'
import { seeded } from './rng'
import type { Fun, Life } from './types'
export const newFun = (): Fun => ({ stars: 0, earned: 0, day: -1, quests: [], orbs: [], all: false, own: [], hat: '', pet: '', trail: '', count: {}, news: [] })
export const level = (l: Life) => 1 + Math.floor(l.fun.earned / FUN.perLevel)
export function rollDay(l: Life) {
  if (l.fun.day === l.day && l.fun.quests.length) return
  const r = seeded(l.seed + l.day * 977 + l.generation * 31), y = l.me.ageM / 12, pool = QUESTS.filter(q => y >= (q.from ?? 0) && y < (q.to ?? 999)).map(q => [r(), q] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]), pick: string[] = [], kinds = new Set<string>()
  for (const q of pool) if (pick.length < 3 && !kinds.has(q.kind)) { pick.push(q.id); kinds.add(q.kind) }
  Object.assign(l.fun, { day: l.day, quests: pick.map(id => ({ id, n: 0, done: false })), orbs: [], all: false })
}
export function earn(l: Life, n: number) { const was = level(l); l.fun.stars += n; l.fun.earned += n; if (level(l) > was) l.fun.news.push(`Level ${level(l)}! New things await in the Star Shop`) }
/** Counts one thing the player did, and pays out any mission it finishes. */
export function track(l: Life, kind: string, n = 1) {
  const F = l.fun; F.count[kind] = (F.count[kind] ?? 0) + n
  for (const q of F.quests) { const d = QUESTS.find(x => x.id === q.id)!; if (q.done || d.kind !== kind) continue; q.n = Math.min(d.goal, q.n + n); if (q.n >= d.goal) { q.done = true; F.news.push(`Mission done: ${d.text.toLowerCase()}. +${FUN.questStars} stars`); earn(l, FUN.questStars) } }
  if (!F.all && F.quests.length && F.quests.every(q => q.done)) { F.all = true; F.news.push(`All missions done! +${FUN.allBonus} stars`); earn(l, FUN.allBonus) }
}
export function unlock(l: Life, id: string): boolean { const u = UNLOCKS.find(x => x.id === id)!, F = l.fun; if (!F.own.includes(id)) { if (F.stars < u.cost) return false; F.stars -= u.cost; F.own.push(id); F[u.slot] = id } else F[u.slot] = F[u.slot] === id ? '' : id; return true }
