/** Where each person should be at a given hour. `null` means indoors and out of sight. */
import type { Life, Person } from '../game/types'
import { itemPos, standBy } from './house'
import type { Plan } from '../game/plan'
import { isWeekend, years } from '../game/sim'
export type Where = { scene: string; x: number; z: number } | null
const town = (x: number, z: number): Where => ({ scene: 'town', x, z }), home = (x: number, z: number): Where => ({ scene: 'home', x, z })
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }
const PLAY: [number, number][] = [[-27, -5], [-25, -10], [-31, -3.6], [-35, -6]], EAT: [number, number][] = [[-1, -12.6], [6, -12.6], [13, -12.6]], PARK: [number, number][] = [[46, 11], [40, 6], [34, 9.4], [-19, -1.4], [-4, 8]]
const seats = new WeakMap<Plan, Record<number, [number, number][]>>()
/** Comfortable places to stand on one floor of a home, worked out once per floor plan. */
function seatsIn(p: Plan, lv: number) { let c = seats.get(p); if (!c) seats.set(p, c = {}); return c[lv] ??= (p.levels[lv]?.items ?? []).filter(i => ['sofa', 'dining', 'kitchen', 'play', 'desk', 'bed'].includes(i.t)).map(i => i.t === 'play' ? itemPos(p, i) : standBy(p, lv, i)) }
function athome(p: Person, l: Life): Where {
  const h = l.minute / 60, y = years(p.ageM), wk = !isWeekend(l), away = wk && ((y >= 7 && y < 19 && h >= 7 && h < 14.5) || (y >= 19 && !!p.job && y < 65 && h >= 9 && h < 18)), n = l.people.filter(q => q.hh && q.alive).indexOf(p), k = hash(p.id)
  if (away) return null; if (y >= 3 && y < 13 && h >= 15.5 && h < 17.5 && !wk) return town(...PLAY[n % 4])
  if (l.homeId === 'family') return y < 1 ? home(3.6, 0.6) : [home(0.8, 1), home(3.4, 2), home(-2.2, 2.2), home(4.2, 1.6), home(-2.6, 4)][n % 5]
  const hm = l.homes.find(x => x.id === l.homeId); if (!hm || l.at !== hm.id || !['own', 'lot'].includes(l.scene) || k % hm.plan.levels.length !== l.level) return null
  const s = seatsIn(hm.plan, l.level); if (!s.length) return null; const c = s[(n + Math.floor(h / 4)) % s.length]; return { scene: l.scene, x: c[0] + (n % 3 - 1) * 0.12, z: c[1] + (n % 2) * 0.12 }
}
export function whereIs(p: Person, l: Life): Where {
  if (l.scene === 'wedding') { if (p.id === l.love.partner) return { scene: 'wedding', x: 0.75, z: -3.1 }; const g = l.people.filter(q => q.alive && q.id !== l.love.partner && q.ageM > 24 && (q.line === 'family' || q.bond > 30)).sort((a, b) => b.bond - a.bond).slice(0, 14).indexOf(p); return g < 0 ? null : { scene: 'wedding', x: (g % 2 ? 1 : -1) * (1.9 + (g >> 1) % 3 * 1.35), z: -1.75 + Math.floor(g / 6) * 1.9 } }
  if (p.hh) return athome(p, l)
  const h = l.minute / 60, y = years(p.ageM), k = hash(p.id), wk = !isWeekend(l), q = Math.floor(h / 2 + k) % 5
  if (l.scene === 'ward') return p.rel === 'mother' ? { scene: 'ward', x: -0.6, z: -1.2 } : p.rel === 'father' ? { scene: 'ward', x: 0.6, z: -1 } : null
  if (p.unit && l.ns.phase === 'serving' || p.unit && l.ns.ict && ['camp', 'bunk'].includes(l.scene)) { const n = l.people.filter(x => x.unit).indexOf(p); if (l.scene === 'bunk') return h < 8 || h > 16.4 ? { scene: 'bunk', x: [-3.2, 3.6, 4, -3.4][n], z: [2.6, 2.9, -1.2, -1.2][n] } : null; return h > 21.8 ? null : { scene: 'camp', ...(h > 16.4 ? { x: [3, 9, -8, 11][n], z: [-6.6, -6.2, -6.6, -6.6][n] } : { x: -4.5 + n * 3, z: 3 }) } }
  if (p.job === 'instructor') return h < 21 && h > 6 ? { scene: 'camp', x: -10.6, z: -2.4 } : null
  if (p.line === 'family') {
    const lives = ['mother', 'father', 'grandmother', 'grandfather'].includes(p.rel) || (['brother', 'sister'].includes(p.rel) && y < 30) || (['son', 'daughter'].includes(p.rel) && y < 28)
    if (!lives) return h > 10 && h < 20 && (l.day + k) % 4 === 0 ? town(...PARK[k % 5]) : null
    if (y < 1) return home(3.6, 0.6)
    const out = wk && h >= 8 && h < (y < 18 ? 14.5 : 18) && y >= 7 && y < 65
    if (out && !(l.me.ageM < 48 && p.rel === 'mother')) return null
    if (h >= 15 && h < 17.5 && y < 13) return town(...PLAY[k % 4])
    if (y >= 60 && h >= 8 && h < 11) return town(...PARK[k % 5])
    if (h >= 22 || h < 7) return null
    if (p.rel === 'mother') return h < 12 || h > 17 ? home(-6.3, -1.2) : home(1.6, 0.4)
    if (p.rel === 'father') return home(-2.6, -2.2)
    if (p.rel === 'grandmother') return home(-6, 2.6)
    if (p.rel === 'grandfather') return home(-2.4, 3.4)
    return [home(3.4, 2), home(0.6, 1.1), home(5, 1.4)][k % 3]
  }
  if (h < 7.5 || h > 21.5) return null
  if (p.rel === 'friend') { if (wk && h < 14.5 && y < 18) return ['classroom', 'preschool'].includes(l.scene) && l.minute < 14 * 60 ? { scene: l.scene, x: [-4.5, 1.5, 4.5, -4.5][k % 4], z: 1.3 + (k % 2) * 2.1 } : null; if (y < 13) return town(...PLAY[k % 4]); return [town(...EAT[k % 3]), town(...PARK[k % 5]), null, town(-10, 8), town(24, 4.4)][q] }
  if (p.job === 'hawker') return h < 20 ? town(...([[-3.2, -18.6], [1.6, -18.6], [6.4, -18.6]] as [number, number][])[['chinese', 'malay', 'indian'].length ? k % 3 : 0]) : null
  if (p.job === 'shopkeeper') return h < 13 ? { scene: 'shop', x: 5.9, z: 1 } : town(27, -5.4)
  if (p.job === 'doctor') return h < 17 ? { scene: 'clinic', x: 0, z: -3 } : town(...PARK[1])
  if (p.job === 'teacher') return h < 15 && wk ? { scene: 'classroom', x: 0, z: -4.4 } : town(...EAT[1])
  if (p.job === 'gardener') return h < 12 ? town(-33.4, 14) : town(...PARK[0])
  return h < 18 && wk ? { scene: 'hub', x: 4, z: -1.2 } : town(...EAT[2])
}
