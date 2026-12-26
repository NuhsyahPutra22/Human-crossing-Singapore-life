/** Where furniture can go in whichever home the player is standing in. */
import type { Life, Placed } from '../game/types'
import type { Box2 } from './kit'
import { builtRoom } from './rooms'
import { FLOOR_H, arrival, houseColliders, isLanded } from './house'
export interface Space { w: number; d: number; colliders: Box2[]; placed: Placed[]; clear: [number, number]; y: number; lv: number }
export function homeSpace(l: Life): Space | null {
  if (l.scene === 'home') return { w: 16, d: 11, colliders: builtRoom('home').colliders, placed: l.placed, clear: [0, 4.6], y: 0, lv: 0 }
  const h = l.scene === 'own' || l.scene === 'lot' ? l.homes.find(x => x.id === l.at) : undefined; if (!h) return null
  return { w: h.plan.w, d: h.plan.d, colliders: houseColliders(h.plan, l.level), placed: h.placed.filter(p => (p.lv ?? 0) === l.level), clear: isLanded(h) ? [99, 99] : [arrival(h)[0], h.plan.d / 2 - 0.6], y: l.level * FLOOR_H, lv: l.level }
}
