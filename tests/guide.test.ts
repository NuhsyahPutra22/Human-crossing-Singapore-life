import { describe, expect, it } from 'vitest'
import { GUIDE } from '../src/config/guide'
import { track } from '../src/game/fun'
import { checkGuide, currentTask } from '../src/game/guide'
import { seeded } from '../src/game/rng'
import { upgrade } from '../src/game/service'
import { endDay, newLife } from '../src/game/sim'
import { beamAt, suggest } from '../src/game/spots'
import type { Life } from '../src/game/types'
const born = () => newLife({ mode: 'realistic', background: 'middle', culture: 'malay', diet: 'halal', sex: 'male', given: 'Test', surname: 'Tan' }, seeded(4), 4)
const now = (l: Life) => { checkGuide(l); return currentTask(l)?.step.id }
describe('guided tasks', () => {
  it('leads a newborn from the ward to a first birthday, always with a beam', () => {
    const l = born(); expect(now(l)).toBe('home'); expect(beamAt(l, suggest(l)!.nav!)).toEqual({ pos: [0, 3.2], final: true })
    l.scene = 'home'; expect(now(l)).toBe('milk')
    for (const [k, next] of [['milk', 'blocks'], ['fun', 'bath'], ['shower', 'sleep']]) { expect(beamAt(l, suggest(l)!.nav!)).not.toBeNull(); track(l, k); expect(now(l)).toBe(next) }
    endDay(l, seeded(1)); track(l, 'sleep'); expect(now(l)).toBe('nine')
    endDay(l, seeded(2)); endDay(l, seeded(3)); expect(now(l)).toBe('steps'); l.seen.push('steps'); expect(now(l)).toBe('one')
    endDay(l, seeded(4)); expect(now(l)).toBe('out'); expect(beamAt(l, suggest(l)!.nav!)!.pos).toEqual([0, 4.8]); expect(l.fun.stars).toBeGreaterThanOrEqual(40)
  })
  it('points at the way out from indoors, at the place in town, and at the MRT elsewhere', () => {
    const l = born(); l.me.ageM = 120
    for (const s of GUIDE.flatMap(c => c.steps)) { const nav = typeof s.nav === 'function' ? s.nav(l) : s.nav; if (!nav || nav.startsWith('ward')) continue; for (const scene of ['home', 'town', 'shop', 'classroom', 'city', 'orchard']) { l.scene = scene; expect(beamAt(l, nav), `${s.id} from ${scene}`).not.toBeNull() } }
    l.scene = 'classroom'; expect(beamAt(l, 'school>desk')).toEqual({ pos: [-1.5, 1.6], final: true })
  })
  it('puts pressing needs first and can be switched off', () => {
    const l = born(); l.scene = 'home'; checkGuide(l); l.needs.hunger = 10; expect(suggest(l)!.task).toBeUndefined(); expect(suggest(l)!.nav).toBe('home>stove')
    l.needs.hunger = 80; l.guide.off = true; expect(suggest(l)!.idle).toBe(true)
  })
  it('loads older saves without a shower of stars', () => {
    const l = born() as any; delete l.guide; l.scene = 'home'; l.me.ageM = 30 * 12; l.savings = 500; const n = upgrade(l); expect(n.guide.done).toContain('save'); expect(n.fun.stars).toBe(0); expect(n.fun.news).toEqual([])
  })
  it('has unique ids', () => { const ids = GUIDE.flatMap(c => c.steps.map(s => s.id)); expect(new Set(ids).size).toBe(ids.length) })
})
