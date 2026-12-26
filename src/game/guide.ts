/** Works out the player's current guided task. Pure functions over a Life. */
import { GUIDE, GUIDE_STARS, type Chapter, type Step } from '../config/guide'
import { earn } from './fun'
import type { Guide, Life } from './types'
export const newGuide = (): Guide => ({ done: [], off: false })
const inAge = (l: Life, s: Step) => l.me.ageM >= s.from && l.me.ageM <= (s.to ?? Infinity)
const isDone = (l: Life, s: Step) => l.guide.done.includes(s.id)
export interface Task { step: Step; chapter: Chapter; at: number; text: string; how: string; nav?: string; app?: string }
export function currentTask(l: Life): Task | null {
  if (l.guide.off) return null
  for (const chapter of GUIDE) for (const [i, step] of chapter.steps.entries()) if (inAge(l, step) && !isDone(l, step) && (step.ready?.(l) ?? true)) return { step, chapter, at: i + 1, text: step.text, how: typeof step.how === 'function' ? step.how(l) : step.how, nav: typeof step.nav === 'function' ? step.nav(l) : step.nav, app: step.app }
  return null
}
/** Ticks off anything the player has just done. Stays silent when an old save is loaded. */
export function checkGuide(l: Life, quiet = false) {
  for (const c of GUIDE) for (const s of c.steps) if (inAge(l, s) && !isDone(l, s) && s.done(l)) {
    l.guide.done.push(s.id); if (quiet || l.guide.off) continue
    l.fun.news.push(`Task done: ${s.text}. +${GUIDE_STARS} stars`); earn(l, GUIDE_STARS)
  }
}
/** For the task list: done, the one to do now, still to come, or an age that has passed. */
export const stateOf = (l: Life, s: Step): 'done' | 'now' | 'later' | 'passed' => isDone(l, s) ? 'done' : l.me.ageM > (s.to ?? Infinity) ? 'passed' : currentTask(l)?.step.id === s.id ? 'now' : 'later'
