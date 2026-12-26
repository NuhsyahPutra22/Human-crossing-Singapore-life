import type { Life } from './types'
import { decayNeeds } from './sim'
export type Ctx = 'active' | 'rest'
/** Moves the in-game clock during an activity, never past 23:50 so a day always ends with sleep. */
export function addClock(l: Life, min: number, ctx: Ctx) { const m = Math.min(min, Math.max(0, 23 * 60 + 50 - l.minute)); l.minute += m; decayNeeds(l, m * (ctx === 'rest' ? 0.35 : 0.8)); }
